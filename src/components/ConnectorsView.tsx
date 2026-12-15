import { Cloud, FileSpreadsheet, RefreshCw, Upload } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../api';
import type { CloudAccount } from '../types';
import { ProviderBadge } from './ProviderBadge';

const SAMPLE_CSV = `date,provider,accountId,serviceName,environment,region,costUsd
2026-12-12,AWS,acc-aws-prod,Amazon EC2,prod,us-east-1,442.50
2026-12-12,Azure,acc-az-prod,Azure Kubernetes Service,prod,eastus2,215.00
2026-12-12,GCP,acc-gcp-ai,Vertex AI Training,prod,us-central1,960.00`;

interface ConnectorsViewProps {
  onMutate: () => void;
  notify: (msg: string) => void;
}

export function ConnectorsView({ onMutate, notify }: ConnectorsViewProps) {
  const [accounts, setAccounts] = useState<CloudAccount[]>([]);
  const [syncingId, setSyncingId] = useState<string | null>(null);
  const [csvText, setCsvText] = useState(SAMPLE_CSV);
  const [ingesting, setIngesting] = useState(false);

  const load = async () => {
    const res = await api.getAccounts();
    setAccounts(res.accounts);
  };

  useEffect(() => {
    void load();
  }, []);

  const handleSync = async (id: string) => {
    setSyncingId(id);
    try {
      await api.syncAccount(id);
      notify('Cloud account billing & telemetry synced.');
      await load();
      onMutate();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to sync account');
    } finally {
      setSyncingId(null);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setCsvText(text);
  };

  const handleIngest = async () => {
    setIngesting(true);
    try {
      const res = await api.ingestCsv(csvText);
      notify(`Ingested ${res.insertedRows} normalized billing rows. Active anomalies: ${res.totalAnomaliesDetected}.`);
      onMutate();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to ingest CSV');
    } finally {
      setIngesting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Connected Cloud Accounts */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex items-center gap-2.5">
          <Cloud className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Multi-Cloud Account Connectors
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              AWS Cost & Usage Reports (CUR), Azure Cost Management Exports, and GCP BigQuery Billing
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {accounts.map((acc) => (
            <div
              key={acc.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 p-4 dark:border-slate-800 dark:bg-slate-950/30"
            >
              <div>
                <div className="flex items-center justify-between">
                  <ProviderBadge provider={acc.provider} />
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize ${
                      acc.status === 'connected'
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                    }`}
                  >
                    {acc.status}
                  </span>
                </div>
                <h3 className="mt-2.5 font-semibold text-slate-900 dark:text-slate-100">
                  {acc.accountName}
                </h3>
                <p className="font-mono text-xs text-slate-500">
                  {acc.externalAccountId} · {acc.regionPrimary}
                </p>
              </div>

              <div className="mt-4 space-y-2 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
                <div className="flex justify-between">
                  <span className="text-slate-500">Tagging Compliance</span>
                  <span className="font-semibold tabular-nums text-slate-800 dark:text-slate-200">
                    {acc.taggingCompliance}%
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Commitment Coverage</span>
                  <span className="font-semibold tabular-nums text-slate-800 dark:text-slate-200">
                    {acc.commitmentCoverage}%
                  </span>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-[11px] text-slate-400">
                    Synced {new Date(acc.lastSyncAt).toLocaleTimeString()}
                  </span>
                  <button
                    onClick={() => handleSync(acc.id)}
                    disabled={syncingId === acc.id}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <RefreshCw className={`h-3 w-3 ${syncingId === acc.id ? 'animate-spin' : ''}`} />
                    Sync
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* FOCUS Billing CSV Ingestion */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <FileSpreadsheet className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                FOCUS Billing Data Ingestion (CSV)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Import custom AWS, Azure, or GCP billing records into SQLite and trigger live anomaly scoring
              </p>
            </div>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
            <Upload className="h-3.5 w-3.5" />
            Load .csv File
            <input type="file" accept=".csv,text/csv" onChange={handleFileUpload} className="hidden" />
          </label>
        </div>

        <textarea
          rows={6}
          value={csvText}
          onChange={(e) => setCsvText(e.target.value)}
          className="w-full rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-xs text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
        />

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-slate-500">
            Required columns: <code className="font-mono">date, provider, serviceName, costUsd</code>
          </span>
          <button
            onClick={handleIngest}
            disabled={ingesting}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-60"
          >
            <Upload className="h-3.5 w-3.5" />
            {ingesting ? 'Ingesting & Running Anomaly Detector...' : 'Ingest Billing Records'}
          </button>
        </div>
      </div>
    </div>
  );
}
