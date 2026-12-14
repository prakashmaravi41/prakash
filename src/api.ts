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

export function setUnauthorizedHandler(fn: (() => void) | null) {
  unauthorizedHandler = fn;
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    ...init,
  });
  if (!res.ok) {
    if (res.status === 401 && !url.startsWith('/api/auth/')) {
      unauthorizedHandler?.();
    }
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? `Request failed (${res.status})`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  getMe() {
    return request<{ user: AuthUser }>('/api/auth/me');
  },

  login(payload: { email: string; password: string }) {
    return request<{ user: AuthUser; token: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  register(payload: { name: string; email: string; password: string; role?: string }) {
    return request<{ user: AuthUser; token: string }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  logout() {
    return request<{ loggedOut: boolean }>('/api/auth/logout', { method: 'POST' });
  },
  getDashboard(params: { provider: string; env: string; days: number }) {
    const qs = new URLSearchParams({
      provider: params.provider,
      env: params.env,
      days: String(params.days),
    });
    return request<DashboardPayload>(`/api/dashboard?${qs.toString()}`);
  },

  getResources(params: { provider: string; env: string; state: string; q: string }) {
    const qs = new URLSearchParams(params);
    return request<{ resources: CloudResource[] }>(`/api/resources?${qs.toString()}`);
  },

  getRecommendations(params: { provider: string; status: string; type: string }) {
    const qs = new URLSearchParams(params);
    return request<{ recommendations: Recommendation[] }>(`/api/recommendations?${qs.toString()}`);
  },

  updateRecommendationStatus(id: string, status: RecommendationStatus) {
    return request<{ recommendation: Recommendation }>(`/api/recommendations/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  analyzeRecommendations() {
    return request<{ analyzedResources: number; recommendationsCount: number }>(
      '/api/recommendations/analyze',
      { method: 'POST' },
    );
  },

  simulateCommitments(input: {
    provider: CloudProvider | 'ALL';
    termYears: 1 | 3;
    paymentOption: 'no_upfront' | 'partial_upfront' | 'all_upfront';
    coveragePct: number;
  }) {
    return request<{ simulation: CommitmentSimulationResult }>('/api/simulator/commitments', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  getAnomalies(params: { provider: string; status: string }) {
    const qs = new URLSearchParams(params);
    return request<{ anomalies: AnomalyAlert[] }>(`/api/anomalies?${qs.toString()}`);
  },

  updateAnomalyStatus(id: string, status: AnomalyAlert['status']) {
    return request<{ anomaly: AnomalyAlert }>(`/api/anomalies/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  getBudgets() {
    return request<{ budgets: EnrichedBudget[] }>('/api/budgets');
  },

  createBudget(payload: {
    name: string;
    provider: CloudProvider | 'ALL';
    team: string;
    monthlyLimitUsd: number;
    warningThresholdPct: number;
    alertEmail: string;
  }) {
    return request<{ budget: EnrichedBudget }>('/api/budgets', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  deleteBudget(id: string) {
    return request<{ deleted: boolean }>(`/api/budgets/${id}`, { method: 'DELETE' });
  },

  getAccounts() {
    return request<{ accounts: CloudAccount[] }>('/api/accounts');
  },

  syncAccount(id: string) {
    return request<{ account: CloudAccount }>(`/api/accounts/${id}/sync`, { method: 'POST' });
  },

  ingestCsv(csvText: string) {
    return request<{ insertedRows: number; totalAnomaliesDetected: number }>('/api/ingest/csv', {
      method: 'POST',
      body: JSON.stringify({ csvText }),
    });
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
