import {
  Activity,
  Calculator,
  Cloud,
  CloudCog,
  LayoutDashboard,
  LogOut,
  Moon,
  RefreshCw,
  Server,
  ShieldAlert,
  Sparkles,
  Sun,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { api, setUnauthorizedHandler } from './api';
import { ConnectorsView } from './components/ConnectorsView';
import { GovernanceView } from './components/GovernanceView';
import { LoginView } from './components/LoginView';
import { OverviewView } from './components/OverviewView';
import { RecommendationsView } from './components/RecommendationsView';
import { ResourcesView } from './components/ResourcesView';
import { SimulatorView } from './components/SimulatorView';
import type { AuthUser, CloudProvider, DashboardPayload } from './types';

type NavTab = 'overview' | 'recommendations' | 'resources' | 'simulator' | 'governance' | 'connectors';

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'recommendations', label: 'Optimizations', icon: Sparkles },
  { id: 'resources', label: 'Resources', icon: Server },
  { id: 'simulator', label: 'Commitments', icon: Calculator },
  { id: 'governance', label: 'Anomalies & Budgets', icon: ShieldAlert },
  { id: 'connectors', label: 'Connectors & CSV', icon: CloudCog },
];

export function App() {
  const initialTab = (() => {
    const t = new URLSearchParams(window.location.search).get('tab');
    const valid: NavTab[] = ['overview', 'recommendations', 'resources', 'simulator', 'governance', 'connectors'];
    return valid.includes(t as NavTab) ? (t as NavTab) : 'overview';
  })();
  const [activeTab, setActiveTab] = useState<NavTab>(initialTab);
  const [providerFilter, setProviderFilter] = useState<CloudProvider | 'ALL'>('ALL');
  const [envFilter, setEnvFilter] = useState<string>('ALL');
  const [daysWindow, setDaysWindow] = useState<number>(30);
  const [darkMode, setDarkMode] = useState<boolean>(false);

  const [user, setUser] = useState<AuthUser | null>(null);
  const [authChecking, setAuthChecking] = useState<boolean>(true);

  const [dashboard, setDashboard] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setUser(null);
      setDashboard(null);
    });
    api
      .getMe()
      .then((res) => setUser(res.user))
      .catch(() => setUser(null))
      .finally(() => setAuthChecking(false));
    return () => setUnauthorizedHandler(null);
  }, []);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3500);
  }, []);

  const loadDashboard = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const payload = await api.getDashboard({
        provider: providerFilter,
        env: envFilter,
        days: daysWindow,
      });
      setDashboard(payload);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to connect to FinOps API');
    } finally {
      setLoading(false);
    }
  }, [user, providerFilter, envFilter, daysWindow]);

  useEffect(() => {
    if (user) {
      void loadDashboard();
    }
  }, [user, loadDashboard]);

  const handleLogout = async () => {
    await api.logout().catch(() => undefined);
    setUser(null);
    setDashboard(null);
  };

  if (authChecking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500 dark:bg-slate-950 dark:text-slate-400">
        Verifying session...
      </div>
    );
  }

  if (!user) {
    return (
      <LoginView
        onSuccess={(loggedInUser) => setUser(loggedInUser)}
        darkMode={darkMode}
        onToggleDark={() => setDarkMode((d) => !d)}
      />
    );
  }

  const handleQuickApply = async (id: string) => {
    try {
      await api.updateRecommendationStatus(id, 'applied');
      notify('Optimization applied! Realized savings updated.');
      await loadDashboard();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to apply optimization');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      <div className="flex min-h-screen">
        {/* Sidebar */}
        <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white p-4 lg:flex dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-6 flex items-center gap-2.5 px-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
              <Cloud className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-bold tracking-tight">CloudPulse FinOps</div>
              <div className="text-[11px] font-medium text-slate-500">Multi-Cloud Cost Engine</div>
            </div>
          </div>

          <nav className="flex-1 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </span>
                  {item.id === 'governance' && dashboard && dashboard.kpis.openAnomaliesCount > 0 && (
                    <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                      {dashboard.kpis.openAnomaliesCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-800/40">
            <div className="mb-1 flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
              <Activity className="h-3.5 w-3.5 text-emerald-500" />
              FOCUS Schema v1.0
            </div>
            <p className="text-slate-500 dark:text-slate-400">
              Unified cost normalization active across AWS CUR, Azure Exports & GCP BigQuery.
            </p>
          </div>

          <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-slate-950/40">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
                {user.name
                  .split(' ')
                  .map((p) => p[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase()}
              </div>
              <div className="min-w-0">
                <div className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {user.name}
                </div>
                <div className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                  {user.role}
                </div>
              </div>
            </div>
            <button
              onClick={handleLogout}
              title="Sign out"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top Bar */}
          <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur-md sm:px-6 dark:border-slate-800 dark:bg-slate-900/90">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Mobile Nav */}
              <div className="flex items-center gap-2 lg:hidden">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
                  <Cloud className="h-4 w-4" />
                </div>
                <select
                  value={activeTab}
                  onChange={(e) => setActiveTab(e.target.value as NavTab)}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm font-semibold dark:border-slate-700 dark:bg-slate-800"
                >
                  {NAV_ITEMS.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="hidden lg:block">
                <h1 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  {NAV_ITEMS.find((i) => i.id === activeTab)?.label}
                </h1>
              </div>

              {/* Global Filters */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-800">
                  {(['ALL', 'AWS', 'Azure', 'GCP'] as const).map((p) => (
                    <button
                      key={p}
                      onClick={() => setProviderFilter(p)}
                      className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                        providerFilter === p
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-white'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                      }`}
                    >
                      {p === 'ALL' ? 'All Clouds' : p}
                    </button>
                  ))}
                </div>

                <select
                  value={envFilter}
                  onChange={(e) => setEnvFilter(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <option value="ALL">All Envs</option>
                  <option value="prod">Production</option>
                  <option value="staging">Staging</option>
                  <option value="dev">Development</option>
                </select>

                <select
                  value={daysWindow}
                  onChange={(e) => setDaysWindow(Number(e.target.value))}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <option value={14}>Last 14 days</option>
                  <option value={30}>Last 30 days</option>
                  <option value={60}>Last 60 days</option>
                </select>

                <button
                  onClick={() => void loadDashboard()}
                  title="Refresh data"
                  className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                >
                  <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                </button>

                <button
                  onClick={() => setDarkMode((d) => !d)}
                  title="Toggle color theme"
                  className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                >
                  {darkMode ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
                </button>

                <button
                  onClick={handleLogout}
                  title="Sign out"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-rose-50 hover:text-rose-600 lg:hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </button>
              </div>
            </div>
          </header>

          {/* Body */}
          <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
            {error && (
              <div className="mb-4 rounded-xl border border-rose-300 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200">
                {error}
              </div>
            )}

            {activeTab === 'overview' && dashboard && (
              <OverviewView
                data={dashboard}
                onApplyRecommendation={handleQuickApply}
                onNavigate={(tab) => setActiveTab(tab as NavTab)}
              />
            )}

            {activeTab === 'overview' && !dashboard && loading && (
              <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
                Loading multi-cloud telemetry...
              </div>
            )}

            {activeTab === 'recommendations' && (
              <RecommendationsView
                providerFilter={providerFilter}
                onMutate={() => void loadDashboard()}
                notify={notify}
              />
            )}

            {activeTab === 'resources' && (
              <ResourcesView providerFilter={providerFilter} envFilter={envFilter} />
            )}

            {activeTab === 'simulator' && <SimulatorView initialProvider={providerFilter} />}

            {activeTab === 'governance' && (
              <GovernanceView
                providerFilter={providerFilter}
                onMutate={() => void loadDashboard()}
                notify={notify}
              />
            )}

            {activeTab === 'connectors' && (
              <ConnectorsView onMutate={() => void loadDashboard()} notify={notify} />
            )}
          </main>
        </div>
      </div>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-lg dark:bg-indigo-600">
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
