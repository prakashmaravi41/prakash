import { Check, Download, RefreshCw, RotateCcw, Sparkles, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api, formatCurrency } from '../api';
import type { CloudProvider, Recommendation, RecommendationStatus } from '../types';
import { ProviderBadge } from './ProviderBadge';

interface RecommendationsViewProps {
  providerFilter: CloudProvider | 'ALL';
  onMutate: () => void;
  notify: (msg: string) => void;
}

const TYPE_LABELS: Record<Recommendation['type'], string> = {
  rightsizing: 'Rightsizing',
  idle_termination: 'Idle / Unattached',
  storage_tiering: 'Storage Tiering',
  commitment_purchase: 'Commitment',
  serverless_migration: 'Auto-Schedule',
};

export function RecommendationsView({ providerFilter, onMutate, notify }: RecommendationsViewProps) {
  const [items, setItems] = useState<Recommendation[]>([]);
  const [statusFilter, setStatusFilter] = useState<'ALL' | RecommendationStatus>('ALL');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.getRecommendations({
        provider: providerFilter,
        status: statusFilter,
        type: typeFilter,
      });
      setItems(res.recommendations);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [providerFilter, statusFilter, typeFilter]);

  const handleStatus = async (id: string, status: RecommendationStatus) => {
    try {
      await api.updateRecommendationStatus(id, status);
      notify(
        status === 'applied'
          ? 'Optimization applied and savings realized!'
          : status === 'dismissed'
            ? 'Recommendation dismissed.'
            : 'Recommendation reopened.',
      );
      await load();
      onMutate();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to update recommendation');
    }
  };

  const handleReanalyze = async () => {
    setAnalyzing(true);
    try {
      const res = await api.analyzeRecommendations();
      notify(`Analyzed ${res.analyzedResources} resources (${res.recommendationsCount} recommendations).`);
      await load();
      onMutate();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to run analyzer');
    } finally {
      setAnalyzing(false);
    }
  };

  const pendingMonthly = items
    .filter((i) => i.status === 'pending')
    .reduce((s, i) => s + i.monthlySavings, 0);
  const appliedMonthly = items
    .filter((i) => i.status === 'applied')
    .reduce((s, i) => s + i.monthlySavings, 0);

  return (
    <div className="space-y-5">
      {/* Header & Summary */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            Automated Cost Optimization Engine
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Telemetry-driven rightsizing, zombie volume cleanup, storage tiering, and dev/staging schedules
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void api.exportReportCsv()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
          <button
            onClick={handleReanalyze}
            disabled={analyzing}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${analyzing ? 'animate-spin' : ''}`} />
            {analyzing ? 'Analyzing Telemetry...' : 'Re-run Analyzer'}
          </button>
        </div>
      </div>

      {/* Filter bar + totals */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(['ALL', 'pending', 'applied', 'dismissed'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${
                statusFilter === st
                  ? 'bg-slate-900 text-white dark:bg-indigo-600'
                  : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-800'
              }`}
            >
              {st === 'ALL' ? 'All Statuses' : st}
            </button>
          ))}

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <option value="ALL">All Optimization Types</option>
            <option value="rightsizing">Rightsizing</option>
            <option value="idle_termination">Idle / Unattached</option>
            <option value="storage_tiering">Storage Tiering</option>
            <option value="serverless_migration">Auto-Schedule</option>
          </select>
        </div>

        <div className="flex items-center gap-4 text-xs tabular-nums">
          <span className="rounded-lg bg-emerald-50 px-3 py-1.5 font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
            Pending: {formatCurrency(pendingMonthly)}/mo
          </span>
          <span className="rounded-lg bg-indigo-50 px-3 py-1.5 font-semibold text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300">
            Realized: {formatCurrency(appliedMonthly)}/mo
          </span>
        </div>
      </div>

      {/* List */}
      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
          Loading recommendations...
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
          No recommendations match the current filter.
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((rec) => (
            <div
              key={rec.id}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700"
            >
              <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <ProviderBadge provider={rec.provider} />
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      {TYPE_LABELS[rec.type]}
                    </span>
                    <span className="text-xs font-medium text-slate-500">{rec.category}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize ${
                        rec.status === 'applied'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : rec.status === 'dismissed'
                            ? 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                      }`}
                    >
                      {rec.status}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    {rec.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400">{rec.rationale}</p>
                  <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
                    <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      {rec.currentSku} ({formatCurrency(rec.currentMonthlyCost)}/mo)
                    </span>
                    <span className="text-slate-400">→</span>
                    <span className="rounded bg-emerald-50 px-2 py-0.5 font-mono text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                      {rec.recommendedSku} ({formatCurrency(rec.projectedMonthlyCost)}/mo)
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-3 lg:border-t-0 lg:pt-0 dark:border-slate-800">
                  <div className="tabular-nums text-left lg:text-right">
                    <div className="flex items-center gap-1 text-lg font-bold text-emerald-600 dark:text-emerald-400">
                      <Sparkles className="h-4 w-4" />
                      {formatCurrency(rec.monthlySavings)}/mo
                    </div>
                    <div className="text-xs text-slate-500">
                      {formatCurrency(rec.annualSavings)}/yr · {rec.risk} risk
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {rec.status === 'pending' ? (
                      <>
                        <button
                          onClick={() => handleStatus(rec.id, 'applied')}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Apply
                        </button>
                        <button
                          onClick={() => handleStatus(rec.id, 'dismissed')}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                          <X className="h-3.5 w-3.5" />
                          Dismiss
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => handleStatus(rec.id, 'pending')}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Reopen
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
