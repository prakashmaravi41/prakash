import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Cpu,
  DollarSign,
  Gauge,
  Sparkles,
  TrendingDown,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatCurrency } from '../api';
import type { DashboardPayload } from '../types';
import { PROVIDER_COLORS, ProviderBadge } from './ProviderBadge';

interface OverviewViewProps {
  data: DashboardPayload;
  onApplyRecommendation: (id: string) => Promise<void>;
  onNavigate: (tab: string) => void;
}

const CATEGORY_COLORS = ['#6366f1', '#0ea5e9', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6'];

export function OverviewView({ data, onApplyRecommendation, onNavigate }: OverviewViewProps) {
  const { kpis, providerBreakdown, categoryBreakdown, dailySeries, topServices, topRecommendations, recentAnomalies } = data;

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <KpiCard
          title={`Spend (${kpis.daysWindow}d Window)`}
          value={formatCurrency(kpis.totalPeriodSpend)}
          subtitle={`Avg ${formatCurrency(kpis.avgDailySpend)} / day`}
          icon={<DollarSign className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />}
          accent="bg-indigo-50 dark:bg-indigo-950/50"
        />
        <KpiCard
          title="Projected 30d Run-Rate"
          value={formatCurrency(kpis.projectedMonthlySpend)}
          subtitle={`${kpis.totalResourcesCount} monitored resources`}
          icon={<ArrowUpRight className="h-5 w-5 text-sky-600 dark:text-sky-400" />}
          accent="bg-sky-50 dark:bg-sky-950/50"
        />
        <KpiCard
          title="Identified Savings"
          value={`${formatCurrency(kpis.pendingSavingsMonthly)}/mo`}
          subtitle={`${formatCurrency(kpis.pendingSavingsMonthly * 12)} annualized`}
          icon={<Sparkles className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />}
          accent="bg-emerald-50 dark:bg-emerald-950/50"
          highlight="text-emerald-600 dark:text-emerald-400"
        />
        <KpiCard
          title="Realized Savings"
          value={`${formatCurrency(kpis.realizedSavingsMonthly)}/mo`}
          subtitle={`${kpis.idleResourcesCount} idle/unattached flagged`}
          icon={<TrendingDown className="h-5 w-5 text-teal-600 dark:text-teal-400" />}
          accent="bg-teal-50 dark:bg-teal-950/50"
        />
        <KpiCard
          title="FinOps Health Score"
          value={`${kpis.finopsHealthScore}/100`}
          subtitle={`${kpis.openAnomaliesCount} open cost anomalies`}
          icon={<Gauge className="h-5 w-5 text-amber-600 dark:text-amber-400" />}
          accent="bg-amber-50 dark:bg-amber-950/50"
          highlight={
            kpis.finopsHealthScore >= 75
              ? 'text-emerald-600 dark:text-emerald-400'
              : 'text-amber-600 dark:text-amber-400'
          }
        />
      </div>

      {/* Main Trend + Provider Split */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-2 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Multi-Cloud Daily Spend Trend
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Normalized daily cost across AWS, Azure, and GCP with trailing 14-day baseline
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs font-medium text-slate-600 dark:text-slate-300">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-amber-500" /> AWS
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-sky-600" /> Azure
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-blue-600" /> GCP
              </span>
            </div>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailySeries} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="gradAws" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="gradAzure" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0284c7" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#0284c7" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="gradGcp" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                <XAxis
                  dataKey="date"
                  tickFormatter={(d: string) => d.slice(5)}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={(v: number) => `$${v}`}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                  width={56}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: '1px solid #1e293b',
                    borderRadius: '0.5rem',
                    color: '#f8fafc',
                    fontSize: '12px',
                  }}
                  formatter={(value: number, name: string) => [formatCurrency(value), name]}
                />
                <Area isAnimationActive={false} type="monotone" dataKey="AWS" stackId="1" stroke="#f59e0b" strokeWidth={2} fill="url(#gradAws)" />
                <Area isAnimationActive={false} type="monotone" dataKey="Azure" stackId="1" stroke="#0284c7" strokeWidth={2} fill="url(#gradAzure)" />
                <Area isAnimationActive={false} type="monotone" dataKey="GCP" stackId="1" stroke="#2563eb" strokeWidth={2} fill="url(#gradGcp)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Provider Share */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Spend by Cloud Provider
          </h2>
          <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">
            Share across AWS, Microsoft Azure, and Google Cloud
          </p>
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  isAnimationActive={false}
                  data={providerBreakdown}
                  dataKey="cost"
                  nameKey="provider"
                  innerRadius={52}
                  outerRadius={76}
                  paddingAngle={4}
                >
                  {providerBreakdown.map((entry) => (
                    <Cell key={entry.provider} fill={PROVIDER_COLORS[entry.provider]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: '1px solid #1e293b',
                    borderRadius: '0.5rem',
                    color: '#f8fafc',
                    fontSize: '12px',
                  }}
                  formatter={(value: number) => [formatCurrency(value), 'Spend']}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 space-y-2.5">
            {providerBreakdown.map((item) => (
              <div key={item.provider} className="flex items-center justify-between text-sm">
                <ProviderBadge provider={item.provider} />
                <div className="tabular-nums text-right">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {formatCurrency(item.cost)}
                  </span>
                  <span className="ml-2 text-xs text-slate-500 dark:text-slate-400">
                    ({item.sharePct}%)
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Category Breakdown + Top Services */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            FOCUS Normalized Spend by Category
          </h2>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Unified FinOps taxonomy across cloud services
          </p>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryBreakdown} layout="vertical" margin={{ left: 16, right: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.18} horizontal={false} />
                <XAxis
                  type="number"
                  tickFormatter={(v: number) => formatCurrency(v, true)}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="category"
                  tick={{ fontSize: 12, fill: '#64748b' }}
                  width={105}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: '1px solid #1e293b',
                    borderRadius: '0.5rem',
                    color: '#f8fafc',
                    fontSize: '12px',
                  }}
                  formatter={(value: number) => [formatCurrency(value), 'Spend']}
                />
                <Bar isAnimationActive={false} dataKey="cost" radius={[0, 6, 6, 0]}>
                  {categoryBreakdown.map((c, idx) => (
                    <Cell key={c.category} fill={CATEGORY_COLORS[idx % CATEGORY_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Cost Drivers */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Top Cloud Service Drivers
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Highest billing services in selected window
              </p>
            </div>
            <button
              onClick={() => onNavigate('resources')}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
            >
              Inspect resources →
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {topServices.map((svc) => (
              <div key={`${svc.provider}-${svc.serviceName}`} className="flex items-center justify-between py-2.5 text-sm">
                <div className="flex items-center gap-3">
                  <ProviderBadge provider={svc.provider} />
                  <div>
                    <div className="font-medium text-slate-900 dark:text-slate-100">{svc.serviceName}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">{svc.category}</div>
                  </div>
                </div>
                <div className="tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                  {formatCurrency(svc.cost)}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Actionable Recommendations + Recent Anomalies */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Cpu className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Top Optimization Opportunities
              </h2>
            </div>
            <button
              onClick={() => onNavigate('recommendations')}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
            >
              View all →
            </button>
          </div>
          <div className="space-y-3">
            {topRecommendations.length === 0 ? (
              <div className="flex items-center gap-2 rounded-lg bg-emerald-50 p-4 text-sm text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
                All pending recommendations in this view have been resolved!
              </div>
            ) : (
              topRecommendations.map((rec) => (
                <div
                  key={rec.id}
                  className="flex flex-col justify-between gap-3 rounded-lg border border-slate-100 bg-slate-50/70 p-3.5 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-800/40"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <ProviderBadge provider={rec.provider} />
                      <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        {rec.title}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono">{rec.currentSku}</span> →{' '}
                      <span className="font-mono text-emerald-600 dark:text-emerald-400">
                        {rec.recommendedSku}
                      </span>
                    </p>
                  </div>
                  <div className="flex items-center gap-3 self-end sm:self-center">
                    <div className="tabular-nums text-right">
                      <div className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                        -{formatCurrency(rec.monthlySavings)}/mo
                      </div>
                      <div className="text-[11px] text-slate-500">{rec.confidence} conf.</div>
                    </div>
                    <button
                      onClick={() => onApplyRecommendation(rec.id)}
                      className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-500"
                    >
                      Apply
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-rose-600 dark:text-rose-400" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Recent Z-Score Cost Anomalies
              </h2>
            </div>
            <button
              onClick={() => onNavigate('governance')}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
            >
              Manage alerts →
            </button>
          </div>
          <div className="space-y-3">
            {recentAnomalies.map((anom) => (
              <div
                key={anom.id}
                className="rounded-lg border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40"
              >
                <div className="mb-1 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ProviderBadge provider={anom.provider} />
                    <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {anom.serviceName}
                    </span>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase ${
                      anom.severity === 'critical'
                        ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                        : 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                    }`}
                  >
                    {anom.severity} · z={anom.zScore}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400">{anom.rootCause}</p>
                <div className="mt-2 flex items-center justify-between text-xs tabular-nums">
                  <span className="text-slate-500">{anom.date}</span>
                  <span className="font-semibold text-rose-600 dark:text-rose-400">
                    +{formatCurrency(anom.deltaUsd)} spike ({formatCurrency(anom.actualCostUsd)} vs{' '}
                    {formatCurrency(anom.expectedCostUsd)} baseline)
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function KpiCard({
  title,
  value,
  subtitle,
  icon,
  accent,
  highlight,
}: {
  title: string;
  value: string;
  subtitle: string;
  icon: React.ReactNode;
  accent: string;
  highlight?: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-start justify-between">
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{title}</span>
        <div className={`rounded-lg p-2 ${accent}`}>{icon}</div>
      </div>
      <div
        className={`mt-2 text-2xl font-bold tracking-tight tabular-nums ${
          highlight ?? 'text-slate-900 dark:text-slate-100'
        }`}
      >
        {value}
      </div>
      <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">{subtitle}</div>
    </div>
  );
}
