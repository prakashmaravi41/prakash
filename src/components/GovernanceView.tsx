import { AlertTriangle, BellPlus, CheckCircle2, Plus, ShieldAlert, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api, formatCurrency } from '../api';
import type { AnomalyAlert, CloudProvider, EnrichedBudget } from '../types';
import { ProviderBadge } from './ProviderBadge';

interface GovernanceViewProps {
  providerFilter: CloudProvider | 'ALL';
  onMutate: () => void;
  notify: (msg: string) => void;
}

export function GovernanceView({ providerFilter, onMutate, notify }: GovernanceViewProps) {
  const [anomalies, setAnomalies] = useState<AnomalyAlert[]>([]);
  const [budgets, setBudgets] = useState<EnrichedBudget[]>([]);
  const [showForm, setShowForm] = useState(false);

  const [name, setName] = useState('');
  const [provider, setProvider] = useState<CloudProvider | 'ALL'>('ALL');
  const [team, setTeam] = useState('Platform Core');
  const [monthlyLimitUsd, setMonthlyLimitUsd] = useState('25000');
  const [warningThresholdPct, setWarningThresholdPct] = useState('80');
  const [alertEmail, setAlertEmail] = useState('finops-alerts@cloudpulse.io');

  const load = async () => {
    const [aRes, bRes] = await Promise.all([
      api.getAnomalies({ provider: providerFilter, status: 'ALL' }),
      api.getBudgets(),
    ]);
    setAnomalies(aRes.anomalies);
    setBudgets(bRes.budgets);
  };

  useEffect(() => {
    void load();
  }, [providerFilter]);

  const handleAnomalyAction = async (id: string, status: AnomalyAlert['status']) => {
    try {
      await api.updateAnomalyStatus(id, status);
      notify(`Anomaly marked as ${status}.`);
      await load();
      onMutate();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to update anomaly');
    }
  };

  const handleCreateBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    try {
      await api.createBudget({
        name,
        provider,
        team,
        monthlyLimitUsd: Number(monthlyLimitUsd),
        warningThresholdPct: Number(warningThresholdPct),
        alertEmail,
      });
      notify('Budget guardrail created.');
      setName('');
      setShowForm(false);
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to create budget');
    }
  };

  const handleDeleteBudget = async (id: string) => {
    try {
      await api.deleteBudget(id);
      notify('Budget removed.');
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to delete budget');
    }
  };

  return (
    <div className="space-y-6">
      {/* Budgets Section */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <BellPlus className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                Multi-Cloud Budget Guardrails
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Track trailing 30-day cloud spend against monthly caps and alert thresholds
              </p>
            </div>
          </div>
          <button
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
          >
            <Plus className="h-3.5 w-3.5" />
            New Budget
          </button>
        </div>

        {showForm && (
          <form
            onSubmit={handleCreateBudget}
            className="mb-5 grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 sm:grid-cols-3 dark:border-slate-700 dark:bg-slate-800/60"
          >
            <input
              type="text"
              required
              placeholder="Budget Name (e.g. ML GPU Cap)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
            <select
              value={provider}
              onChange={(e) => setProvider(e.target.value as CloudProvider | 'ALL')}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              <option value="ALL">All Clouds</option>
              <option value="AWS">AWS</option>
              <option value="Azure">Azure</option>
              <option value="GCP">GCP</option>
            </select>
            <input
              type="text"
              placeholder="Owner Team"
              value={team}
              onChange={(e) => setTeam(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
            <input
              type="number"
              required
              min={100}
              placeholder="Monthly Limit (USD)"
              value={monthlyLimitUsd}
              onChange={(e) => setMonthlyLimitUsd(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
            <input
              type="number"
              min={50}
              max={100}
              placeholder="Warning %"
              value={warningThresholdPct}
              onChange={(e) => setWarningThresholdPct(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
            <div className="flex gap-2">
              <input
                type="email"
                value={alertEmail}
                onChange={(e) => setAlertEmail(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
              <button
                type="submit"
                className="shrink-0 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
              >
                Save
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {budgets.map((b) => (
            <div
              key={b.id}
              className="rounded-xl border border-slate-200 p-4 dark:border-slate-800 dark:bg-slate-950/30"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <ProviderBadge provider={b.provider} />
                    <span className="font-semibold text-slate-900 dark:text-slate-100">{b.name}</span>
                  </div>
                  <div className="mt-1 text-xs text-slate-500">
                    {b.team} · Alerts at {b.warningThresholdPct}% ({b.alertEmail})
                  </div>
                </div>
                <button
                  onClick={() => handleDeleteBudget(b.id)}
                  title="Delete budget"
                  className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-3 flex items-baseline justify-between text-sm tabular-nums">
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {formatCurrency(b.currentSpendUsd)}{' '}
                  <span className="text-xs font-normal text-slate-500">
                    / {formatCurrency(b.monthlyLimitUsd)}
                  </span>
                </span>
                <span
                  className={`text-xs font-bold ${
                    b.status === 'exceeded'
                      ? 'text-rose-600 dark:text-rose-400'
                      : b.status === 'warning'
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {b.utilizationPct}% utilized
                </span>
              </div>

              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className={`h-full rounded-full transition-all ${
                    b.status === 'exceeded'
                      ? 'bg-rose-500'
                      : b.status === 'warning'
                        ? 'bg-amber-500'
                        : 'bg-emerald-500'
                  }`}
                  style={{ width: `${Math.min(100, b.utilizationPct)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Anomaly Feed */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex items-center gap-2.5">
          <ShieldAlert className="h-5 w-5 text-rose-600 dark:text-rose-400" />
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Statistical Cost Anomaly Detection (14-Day Rolling Z-Score)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Automatically triggers when daily service spend exceeds 2.25 standard deviations above rolling mean
            </p>
          </div>
        </div>

        <div className="space-y-3">
          {anomalies.map((a) => (
            <div
              key={a.id}
              className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center dark:border-slate-800"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <ProviderBadge provider={a.provider} />
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {a.serviceName}
                  </span>
                  <span className="font-mono text-xs text-slate-500">{a.date}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase ${
                      a.severity === 'critical'
                        ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                        : 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                    }`}
                  >
                    {a.severity} (z={a.zScore})
                  </span>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold capitalize text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {a.status}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400">{a.rootCause}</p>
              </div>

              <div className="flex items-center gap-4">
                <div className="tabular-nums text-right">
                  <div className="text-sm font-bold text-rose-600 dark:text-rose-400">
                    +{formatCurrency(a.deltaUsd)}
                  </div>
                  <div className="text-xs text-slate-500">
                    {formatCurrency(a.actualCostUsd)} vs {formatCurrency(a.expectedCostUsd)}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {a.status === 'open' && (
                    <button
                      onClick={() => handleAnomalyAction(a.id, 'acknowledged')}
                      className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
                    >
                      <AlertTriangle className="h-3.5 w-3.5" />
                      Acknowledge
                    </button>
                  )}
                  {a.status !== 'resolved' && (
                    <button
                      onClick={() => handleAnomalyAction(a.id, 'resolved')}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Resolve
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
