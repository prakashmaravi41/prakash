import { Search, Server, Tag } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api, formatCurrency } from '../api';
import type { CloudProvider, CloudResource } from '../types';
import { ProviderBadge } from './ProviderBadge';

interface ResourcesViewProps {
  providerFilter: CloudProvider | 'ALL';
  envFilter: string;
}

export function ResourcesView({ providerFilter, envFilter }: ResourcesViewProps) {
  const [resources, setResources] = useState<CloudResource[]>([]);
  const [search, setSearch] = useState('');
  const [stateFilter, setStateFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await api.getResources({
          provider: providerFilter,
          env: envFilter,
          state: stateFilter,
          q: search,
        });
        if (active) setResources(res.resources);
      } finally {
        if (active) setLoading(false);
      }
    }, 150);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [providerFilter, envFilter, stateFilter, search]);

  const totalMonthly = resources.reduce((s, r) => s + r.monthlyCostUsd, 0);
  const untaggedCount = resources.filter((r) => !r.tagged).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            Multi-Cloud Resource Inventory
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Unified telemetry across EC2, RDS, S3, Azure VMs/AKS, and GCP Compute/GKE/Vertex AI
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs tabular-nums">
          <div className="rounded-lg bg-slate-100 px-3 py-1.5 font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
            {resources.length} resources · {formatCurrency(totalMonthly)}/mo
          </div>
          <div className="rounded-lg bg-amber-50 px-3 py-1.5 font-semibold text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
            {untaggedCount} untagged
          </div>
        </div>
      </div>

      {/* Search & State Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search resource name, SKU, team, or region..."
            className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
        <select
          value={stateFilter}
          onChange={(e) => setStateFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          <option value="ALL">All States</option>
          <option value="running">Running</option>
          <option value="idle">Idle</option>
          <option value="unattached">Unattached</option>
          <option value="stopped">Stopped</option>
        </select>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3 font-semibold">Resource</th>
                <th className="px-4 py-3 font-semibold">Cloud & Region</th>
                <th className="px-4 py-3 font-semibold">SKU / Tier</th>
                <th className="px-4 py-3 font-semibold">Env / Team</th>
                <th className="px-4 py-3 font-semibold">P95 Utilization</th>
                <th className="px-4 py-3 font-semibold">State</th>
                <th className="px-4 py-3 text-right font-semibold">Monthly Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    Loading inventory...
                  </td>
                </tr>
              ) : resources.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    No resources match your search criteria.
                  </td>
                </tr>
              ) : (
                resources.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <Server className="h-4 w-4 shrink-0 text-slate-400" />
                        <div>
                          <div className="font-medium text-slate-900 dark:text-slate-100">{r.name}</div>
                          <div className="text-xs text-slate-500">{r.resourceType}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col gap-1">
                        <ProviderBadge provider={r.provider} />
                        <span className="font-mono text-[11px] text-slate-500">{r.region}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-700 dark:text-slate-300">
                      {r.sku}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold uppercase text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          {r.environment}
                        </span>
                        <span className="text-xs text-slate-600 dark:text-slate-400">{r.team}</span>
                        {!r.tagged && (
                          <span title="Missing FinOps cost-allocation tags">
                            <Tag className="h-3.5 w-3.5 text-amber-500" />
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {r.category === 'Storage' ? (
                        <span className="text-xs text-slate-400">Storage I/O N/A</span>
                      ) : (
                        <div className="w-32 space-y-1">
                          <div className="flex justify-between text-[11px] tabular-nums text-slate-600 dark:text-slate-400">
                            <span>CPU {r.cpuP95Pct}%</span>
                            <span>Mem {r.memP95Pct}%</span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                            <div
                              className={`h-full rounded-full ${
                                r.cpuP95Pct < 20
                                  ? 'bg-amber-500'
                                  : r.cpuP95Pct > 75
                                    ? 'bg-indigo-600'
                                    : 'bg-emerald-500'
                              }`}
                              style={{ width: `${Math.min(100, Math.max(4, r.cpuP95Pct))}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize ${
                          r.state === 'running'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                        }`}
                      >
                        {r.state}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                      {formatCurrency(r.monthlyCostUsd)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
