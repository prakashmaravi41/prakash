import type { CloudProvider } from '../types';

export const PROVIDER_COLORS: Record<CloudProvider, string> = {
  AWS: '#f59e0b',
  Azure: '#0284c7',
  GCP: '#2563eb',
};

export function ProviderBadge({ provider }: { provider: CloudProvider | 'ALL' }) {
  if (provider === 'ALL') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
        <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
        Multi-Cloud
      </span>
    );
  }

  const styles: Record<CloudProvider, string> = {
    AWS: 'bg-amber-50 text-amber-800 ring-1 ring-amber-600/20 dark:bg-amber-950/40 dark:text-amber-300 dark:ring-amber-500/30',
    Azure:
      'bg-sky-50 text-sky-800 ring-1 ring-sky-600/20 dark:bg-sky-950/40 dark:text-sky-300 dark:ring-sky-500/30',
    GCP: 'bg-blue-50 text-blue-800 ring-1 ring-blue-600/20 dark:bg-blue-950/40 dark:text-blue-300 dark:ring-blue-500/30',
  };

  const dots: Record<CloudProvider, string> = {
    AWS: 'bg-amber-500',
    Azure: 'bg-sky-500',
    GCP: 'bg-blue-500',
  };

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${styles[provider]}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${dots[provider]}`} />
      {provider}
    </span>
  );
}
