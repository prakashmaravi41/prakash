import { localFallbackApi } from './localFallback';
import type {
  AnomalyAlert,
  AuthUser,
  CloudAccount,
  CloudProvider,
  CloudResource,
  CommitmentSimulationResult,
  DashboardPayload,
  EnrichedBudget,
  Recommendation,
  RecommendationStatus,
} from './types';

let unauthorizedHandler: (() => void) | null = null;
let staticFallbackMode = false;

export function setUnauthorizedHandler(fn: (() => void) | null) {
  unauthorizedHandler = fn;
}

async function requestWithFallback<T>(
  url: string,
  init: RequestInit | undefined,
  fallback: () => T,
): Promise<T> {
  if (staticFallbackMode) {
    return fallback();
  }

  let res: Response;
  try {
    res = await fetch(url, {
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
      ...init,
    });
  } catch {
    staticFallbackMode = true;
    return fallback();
  }

  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null;

    // Static hosts (GitHub Pages, Netlify static, Vercel static) return non-JSON 404/405 for /api/* routes
    if ((res.status === 404 || res.status === 405) && (!body || typeof body.error !== 'string')) {
      staticFallbackMode = true;
      return fallback();
    }

    if (res.status === 401 && !url.startsWith('/api/auth/')) {
      unauthorizedHandler?.();
    }
    throw new Error(body?.error ?? `Request failed (${res.status})`);
  }

  return res.json() as Promise<T>;
}

export const api = {
  getMe() {
    return requestWithFallback<{ user: AuthUser }>('/api/auth/me', undefined, () =>
      localFallbackApi.getMe(),
    );
  },

  login(payload: { email: string; password: string }) {
    return requestWithFallback<{ user: AuthUser; token: string }>(
      '/api/auth/login',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      () => localFallbackApi.login(payload),
    );
  },

  register(payload: { name: string; email: string; password: string; role?: string }) {
    return requestWithFallback<{ user: AuthUser; token: string }>(
      '/api/auth/register',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      () => localFallbackApi.register(payload),
    );
  },

  logout() {
    return requestWithFallback<{ loggedOut: boolean }>(
      '/api/auth/logout',
      { method: 'POST' },
      () => localFallbackApi.logout(),
    );
  },

  forgotPassword(identifier: string) {
    return requestWithFallback<{
      sent: boolean;
      email: string;
      resetCode: string;
      expiresInMinutes: number;
    }>(
      '/api/auth/forgot-password',
      {
        method: 'POST',
        body: JSON.stringify({ identifier }),
      },
      () => localFallbackApi.forgotPassword(identifier),
    );
  },

  resetPassword(payload: { identifier: string; code: string; newPassword: string }) {
    return requestWithFallback<{ reset: boolean; email: string }>(
      '/api/auth/reset-password',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      () => localFallbackApi.resetPassword(payload),
    );
  },

  getDashboard(params: { provider: string; env: string; days: number }) {
    const qs = new URLSearchParams({
      provider: params.provider,
      env: params.env,
      days: String(params.days),
    });
    return requestWithFallback<DashboardPayload>(`/api/dashboard?${qs.toString()}`, undefined, () =>
      localFallbackApi.getDashboard(params),
    );
  },

  getResources(params: { provider: string; env: string; state: string; q: string }) {
    const qs = new URLSearchParams(params);
    return requestWithFallback<{ resources: CloudResource[] }>(
      `/api/resources?${qs.toString()}`,
      undefined,
      () => localFallbackApi.getResources(params),
    );
  },

  getRecommendations(params: { provider: string; status: string; type: string }) {
    const qs = new URLSearchParams(params);
    return requestWithFallback<{ recommendations: Recommendation[] }>(
      `/api/recommendations?${qs.toString()}`,
      undefined,
      () => localFallbackApi.getRecommendations(params),
    );
  },

  updateRecommendationStatus(id: string, status: RecommendationStatus) {
    return requestWithFallback<{ recommendation: Recommendation }>(
      `/api/recommendations/${id}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      },
      () => localFallbackApi.updateRecommendationStatus(id, status),
    );
  },

  analyzeRecommendations() {
    return requestWithFallback<{ analyzedResources: number; recommendationsCount: number }>(
      '/api/recommendations/analyze',
      { method: 'POST' },
      () => localFallbackApi.analyzeRecommendations(),
    );
  },

  simulateCommitments(input: {
    provider: CloudProvider | 'ALL';
    termYears: 1 | 3;
    paymentOption: 'no_upfront' | 'partial_upfront' | 'all_upfront';
    coveragePct: number;
  }) {
    return requestWithFallback<{ simulation: CommitmentSimulationResult }>(
      '/api/simulator/commitments',
      {
        method: 'POST',
        body: JSON.stringify(input),
      },
      () => localFallbackApi.simulateCommitments(input),
    );
  },

  getAnomalies(params: { provider: string; status: string }) {
    const qs = new URLSearchParams(params);
    return requestWithFallback<{ anomalies: AnomalyAlert[] }>(
      `/api/anomalies?${qs.toString()}`,
      undefined,
      () => localFallbackApi.getAnomalies(params),
    );
  },

  updateAnomalyStatus(id: string, status: AnomalyAlert['status']) {
    return requestWithFallback<{ anomaly: AnomalyAlert }>(
      `/api/anomalies/${id}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      },
      () => localFallbackApi.updateAnomalyStatus(id, status),
    );
  },

  getBudgets() {
    return requestWithFallback<{ budgets: EnrichedBudget[] }>('/api/budgets', undefined, () =>
      localFallbackApi.getBudgets(),
    );
  },

  createBudget(payload: {
    name: string;
    provider: CloudProvider | 'ALL';
    team: string;
    monthlyLimitUsd: number;
    warningThresholdPct: number;
    alertEmail: string;
  }) {
    return requestWithFallback<{ budget: EnrichedBudget }>(
      '/api/budgets',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      () => localFallbackApi.createBudget(payload),
    );
  },

  deleteBudget(id: string) {
    return requestWithFallback<{ deleted: boolean }>(
      `/api/budgets/${id}`,
      { method: 'DELETE' },
      () => localFallbackApi.deleteBudget(id),
    );
  },

  getAccounts() {
    return requestWithFallback<{ accounts: CloudAccount[] }>('/api/accounts', undefined, () =>
      localFallbackApi.getAccounts(),
    );
  },

  syncAccount(id: string) {
    return requestWithFallback<{ account: CloudAccount }>(
      `/api/accounts/${id}/sync`,
      { method: 'POST' },
      () => localFallbackApi.syncAccount(id),
    );
  },

  ingestCsv(csvText: string) {
    return requestWithFallback<{ insertedRows: number; totalAnomaliesDetected: number }>(
      '/api/ingest/csv',
      {
        method: 'POST',
        body: JSON.stringify({ csvText }),
      },
      () => localFallbackApi.ingestCsv(csvText),
    );
  },

  async exportReportCsv(): Promise<void> {
    let csvText: string;
    if (staticFallbackMode) {
      csvText = localFallbackApi.exportCsvReport();
    } else {
      try {
        const res = await fetch('/api/export/report?format=csv', { credentials: 'include' });
        if (!res.ok) throw new Error('fallback');
        csvText = await res.text();
      } catch {
        csvText = localFallbackApi.exportCsvReport();
      }
    }
    const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'cloudpulse-finops-report.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },
};

export function formatCurrency(value: number, compact = false): string {
  if (compact && Math.abs(value) >= 1000) {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      notation: 'compact',
      maximumFractionDigits: 1,
    }).format(value);
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(value);
}
