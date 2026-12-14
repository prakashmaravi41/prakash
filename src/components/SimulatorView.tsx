import { Calculator, Layers, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api, formatCurrency } from '../api';
import type { CloudProvider, CommitmentSimulationResult } from '../types';

export function SimulatorView({ initialProvider }: { initialProvider: CloudProvider | 'ALL' }) {
  const [provider, setProvider] = useState<CloudProvider | 'ALL'>(initialProvider);
  const [termYears, setTermYears] = useState<1 | 3>(3);
  const [paymentOption, setPaymentOption] = useState<'no_upfront' | 'partial_upfront' | 'all_upfront'>('partial_upfront');
  const [coveragePct, setCoveragePct] = useState(65);
  const [result, setResult] = useState<CommitmentSimulationResult | null>(null);

  useEffect(() => {
    setProvider(initialProvider);
  }, [initialProvider]);

  useEffect(() => {
    let active = true;
    api
      .simulateCommitments({ provider, termYears, paymentOption, coveragePct })
      .then((res) => {
        if (active) setResult(res.simulation);
      });
    return () => {
      active = false;
    };
  }, [provider, termYears, paymentOption, coveragePct]);

  const comparisonData = result
    ? [
        { name: 'Current On-Demand', amount: result.eligibleOnDemandMonthly, fill: '#64748b' },
        { name: 'Simulated Committed', amount: result.newMonthlyComputeSpend, fill: '#4f46e5' },
        { name: 'Monthly Net Savings', amount: result.monthlyNetSavings, fill: '#10b981' },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2.5">
          <Calculator className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Commitment & Pricing What-If Simulator
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Model AWS Savings Plans, Azure Reservations, and GCP Committed Use Discounts (CUDs)
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Controls */}
        <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">
              Target Cloud Scope
            </label>
            <div className="grid grid-cols-4 gap-1.5">
              {(['ALL', 'AWS', 'Azure', 'GCP'] as const).map((p) => (
                <button
                  key={p}
                  onClick={() => setProvider(p)}
                  className={`rounded-lg py-2 text-xs font-semibold transition ${
                    provider === p
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {p === 'ALL' ? 'All' : p}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">
              Commitment Term
            </label>
            <div className="grid grid-cols-2 gap-2">
              {([1, 3] as const).map((yr) => (
                <button
                  key={yr}
                  onClick={() => setTermYears(yr)}
                  className={`rounded-lg py-2 text-xs font-semibold transition ${
                    termYears === yr
                      ? 'bg-slate-900 text-white dark:bg-indigo-600'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {yr}-Year Term
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">
              Payment Option
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  ['no_upfront', 'No Upfront'],
                  ['partial_upfront', 'Partial'],
                  ['all_upfront', 'All Upfront'],
                ] as const
              ).map(([opt, label]) => (
                <button
                  key={opt}
                  onClick={() => setPaymentOption(opt)}
                  className={`rounded-lg py-2 text-xs font-semibold transition ${
                    paymentOption === opt
                      ? 'bg-slate-900 text-white dark:bg-indigo-600'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Target Compute Coverage
              </label>
              <span className="font-mono text-sm font-bold text-indigo-600 dark:text-indigo-400">
                {coveragePct}%
              </span>
            </div>
            <input
              type="range"
              min={10}
              max={95}
              step={5}
              value={coveragePct}
              onChange={(e) => setCoveragePct(Number(e.target.value))}
              className="w-full accent-indigo-600"
            />
            <div className="mt-1 flex justify-between text-[11px] text-slate-400">
              <span>10% (Conservative)</span>
              <span>70% (FinOps Optimal)</span>
              <span>95%</span>
            </div>
          </div>

          <div className="rounded-lg bg-indigo-50 p-3.5 text-xs text-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-200">
            <div className="mb-1 flex items-center gap-1.5 font-semibold">
              <ShieldCheck className="h-4 w-4" /> FinOps Recommendation
            </div>
            Cover 65–75% of steady-state production compute with 3-Year Commitments, leaving 25–35% on-demand/spot for elasticity.
          </div>
        </div>

        {/* Simulation Outputs */}
        <div className="space-y-5 lg:col-span-2">
          {result && (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                  <div className="text-xs font-medium text-slate-500">Annual Net Savings</div>
                  <div className="mt-1 text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                    {formatCurrency(result.annualNetSavings)}/yr
                  </div>
                  <div className="mt-1 text-xs text-slate-500">
                    {formatCurrency(result.monthlyNetSavings)}/month net reduction
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                  <div className="text-xs font-medium text-slate-500">Effective Savings Rate</div>
                  <div className="mt-1 text-2xl font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
                    {result.effectiveSavingsRatePct}%
                  </div>
                  <div className="mt-1 text-xs text-slate-500">
                    {result.discountRatePct}% unit discount on covered spend
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                  <div className="text-xs font-medium text-slate-500">Upfront Outlay & Payback</div>
                  <div className="mt-1 text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
                    {formatCurrency(result.upfrontOutlayUsd)}
                  </div>
                  <div className="mt-1 text-xs text-slate-500">
                    Break-even in {result.breakEvenMonths} month{result.breakEvenMonths === 1 ? '' : 's'}
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <div className="mb-3 flex items-center gap-2">
                  <Layers className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    Monthly Eligible Compute Impact
                  </h3>
                </div>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={comparisonData} margin={{ top: 10, right: 16, left: 8, bottom: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                      <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                      <YAxis
                        tickFormatter={(v: number) => formatCurrency(v, true)}
                        tick={{ fontSize: 11, fill: '#64748b' }}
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
                        formatter={(value: number) => [formatCurrency(value), 'Monthly USD']}
                      />
                      <Bar isAnimationActive={false} dataKey="amount" radius={[8, 8, 0, 0]}>
                        {comparisonData.map((d) => (
                          <Cell key={d.name} fill={d.fill} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
