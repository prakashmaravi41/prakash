import type {
  AnomalyAlert,
  AuthUser,
  CloudAccount,
  CloudProvider,
  CloudResource,
  CommitmentSimulationResult,
  DashboardPayload,
  EnrichedBudget,
  FinOpsCategory,
  Recommendation,
  RecommendationStatus,
} from './types';

const STORAGE_KEY = 'cloudpulse_finops_local_v1';

interface StoredUser extends AuthUser {
  password: string;
}

interface LocalState {
  users: StoredUser[];
  currentUserId: string | null;
  passwordResets?: Array<{ userId: string; code: string; expiresAt: number }>;
  accounts: CloudAccount[];
  resources: CloudResource[];
  recommendations: Recommendation[];
  anomalies: AnomalyAlert[];
  budgets: Array<{
    id: string;
    name: string;
    provider: CloudProvider | 'ALL';
    team: string;
    monthlyLimitUsd: number;
    warningThresholdPct: number;
    alertEmail: string;
    createdAt: string;
  }>;
  dailySeries: Array<{ date: string; AWS: number; Azure: number; GCP: number; total: number }>;
  categoryTotals: Array<{ category: FinOpsCategory; cost: number }>;
  topServices: Array<{ serviceName: string; provider: CloudProvider; category: string; cost: number }>;
}

function buildInitialState(): LocalState {
  const now = new Date();
  const isoNow = now.toISOString();

  const dailySeries: LocalState['dailySeries'] = [];
  for (let offset = 59; offset >= 0; offset--) {
    const d = new Date(now);
    d.setDate(now.getDate() - offset);
    const date = d.toISOString().slice(0, 10);
    const weekend = d.getDay() === 0 || d.getDay() === 6 ? 0.85 : 1.04;
    const wave = Math.sin(offset * 0.45) * 60;
    const aws = Number((1210 * weekend + wave + (offset === 6 ? 260 : 0)).toFixed(2));
    const azure = Number((875 * weekend + wave * 0.6 + (offset === 11 ? 310 : 0)).toFixed(2));
    const gcp = Number((810 * weekend + wave * 0.5 + (offset === 3 ? 520 : 0)).toFixed(2));
    dailySeries.push({ date, AWS: aws, Azure: azure, GCP: gcp, total: Number((aws + azure + gcp).toFixed(2)) });
  }

  const accounts: CloudAccount[] = [
    { id: 'acc-aws-prod', provider: 'AWS', accountName: 'AWS Production Core', externalAccountId: '4829-1920-8831', regionPrimary: 'us-east-1', status: 'connected', lastSyncAt: isoNow, taggingCompliance: 92, commitmentCoverage: 64 },
    { id: 'acc-aws-dev', provider: 'AWS', accountName: 'AWS Staging & Sandbox', externalAccountId: '9104-3381-2204', regionPrimary: 'us-west-2', status: 'connected', lastSyncAt: isoNow, taggingCompliance: 71, commitmentCoverage: 18 },
    { id: 'acc-az-prod', provider: 'Azure', accountName: 'Azure Enterprise Platform', externalAccountId: 'sub-9f4e2a-0192', regionPrimary: 'eastus2', status: 'connected', lastSyncAt: isoNow, taggingCompliance: 86, commitmentCoverage: 52 },
    { id: 'acc-az-data', provider: 'Azure', accountName: 'Azure Analytics Hub', externalAccountId: 'sub-3b1c88-7710', regionPrimary: 'westeurope', status: 'attention', lastSyncAt: isoNow, taggingCompliance: 68, commitmentCoverage: 24 },
    { id: 'acc-gcp-ai', provider: 'GCP', accountName: 'GCP ML & Data Lake', externalAccountId: 'prj-cloudpulse-ai-401', regionPrimary: 'us-central1', status: 'connected', lastSyncAt: isoNow, taggingCompliance: 89, commitmentCoverage: 48 },
    { id: 'acc-gcp-web', provider: 'GCP', accountName: 'GCP Edge & K8s Fleet', externalAccountId: 'prj-cloudpulse-edge-112', regionPrimary: 'europe-west1', status: 'connected', lastSyncAt: isoNow, taggingCompliance: 81, commitmentCoverage: 41 },
  ];

  const resources: CloudResource[] = [
    { id: 'res-aws-01', provider: 'AWS', accountId: 'acc-aws-prod', name: 'api-gateway-cluster-01', resourceType: 'EC2 Instance', category: 'Compute', sku: 'm6i.4xlarge', region: 'us-east-1', environment: 'prod', team: 'Platform Core', state: 'running', cpuAvgPct: 11.4, cpuP95Pct: 19.2, memP95Pct: 28.5, monthlyCostUsd: 1120, uptimeHours: 730, tagged: true },
    { id: 'res-aws-02', provider: 'AWS', accountId: 'acc-aws-prod', name: 'checkout-worker-pool', resourceType: 'EC2 Instance', category: 'Compute', sku: 'c6i.4xlarge', region: 'us-east-1', environment: 'prod', team: 'Payments', state: 'running', cpuAvgPct: 68.2, cpuP95Pct: 84.1, memP95Pct: 71.0, monthlyCostUsd: 1480, uptimeHours: 730, tagged: true },
    { id: 'res-aws-03', provider: 'AWS', accountId: 'acc-aws-prod', name: 'analytics-replica-db', resourceType: 'RDS PostgreSQL', category: 'Database', sku: 'db.r6g.2xlarge', region: 'us-east-1', environment: 'prod', team: 'Data Eng', state: 'running', cpuAvgPct: 8.6, cpuP95Pct: 15.8, memP95Pct: 31.4, monthlyCostUsd: 980, uptimeHours: 730, tagged: true },
    { id: 'res-aws-04', provider: 'AWS', accountId: 'acc-aws-prod', name: 'raw-telemetry-archive', resourceType: 'S3 Bucket', category: 'Storage', sku: 'S3 Standard', region: 'us-east-1', environment: 'prod', team: 'Observability', state: 'running', cpuAvgPct: 0, cpuP95Pct: 0, memP95Pct: 0, monthlyCostUsd: 1640, uptimeHours: 730, tagged: true },
    { id: 'res-aws-05', provider: 'AWS', accountId: 'acc-aws-dev', name: 'vol-09a8f12c-orphaned', resourceType: 'EBS Volume', category: 'Storage', sku: 'gp2 4TB', region: 'us-west-2', environment: 'staging', team: 'Unassigned', state: 'unattached', cpuAvgPct: 0, cpuP95Pct: 0, memP95Pct: 0, monthlyCostUsd: 420, uptimeHours: 730, tagged: false },
    { id: 'res-az-01', provider: 'Azure', accountId: 'acc-az-prod', name: 'az-erp-app-vmss', resourceType: 'Virtual Machine', category: 'Compute', sku: 'Standard_D16s_v5', region: 'eastus2', environment: 'prod', team: 'Enterprise Apps', state: 'running', cpuAvgPct: 12.8, cpuP95Pct: 22.4, memP95Pct: 33.1, monthlyCostUsd: 1340, uptimeHours: 730, tagged: true },
    { id: 'res-az-04', provider: 'Azure', accountId: 'acc-az-data', name: 'az-lake-hot-blobs', resourceType: 'Blob Storage', category: 'Storage', sku: 'Hot LRS 45TB', region: 'westeurope', environment: 'prod', team: 'Data Eng', state: 'running', cpuAvgPct: 0, cpuP95Pct: 0, memP95Pct: 0, monthlyCostUsd: 960, uptimeHours: 730, tagged: true },
    { id: 'res-az-06', provider: 'Azure', accountId: 'acc-az-data', name: 'disk-orphan-eu-04', resourceType: 'Managed Disk', category: 'Storage', sku: 'Premium SSD P30', region: 'westeurope', environment: 'staging', team: 'Unassigned', state: 'unattached', cpuAvgPct: 0, cpuP95Pct: 0, memP95Pct: 0, monthlyCostUsd: 275, uptimeHours: 730, tagged: false },
    { id: 'res-gcp-01', provider: 'GCP', accountId: 'acc-gcp-ai', name: 'vertex-gpu-trainer-02', resourceType: 'Vertex AI Node', category: 'AI & Analytics', sku: 'a2-highgpu-1g', region: 'us-central1', environment: 'prod', team: 'ML Research', state: 'running', cpuAvgPct: 71.5, cpuP95Pct: 91.0, memP95Pct: 82.0, monthlyCostUsd: 2420, uptimeHours: 640, tagged: true },
    { id: 'res-gcp-02', provider: 'GCP', accountId: 'acc-gcp-ai', name: 'feature-store-vm', resourceType: 'Compute Engine', category: 'Compute', sku: 'n2-standard-16', region: 'us-central1', environment: 'prod', team: 'ML Research', state: 'running', cpuAvgPct: 10.5, cpuP95Pct: 18.7, memP95Pct: 26.2, monthlyCostUsd: 940, uptimeHours: 730, tagged: true },
    { id: 'res-gcp-06', provider: 'GCP', accountId: 'acc-gcp-web', name: 'old-preview-lb-09', resourceType: 'Cloud Load Balancer', category: 'Networking', sku: 'Global HTTP LB', region: 'europe-west1', environment: 'dev', team: 'Frontend', state: 'idle', cpuAvgPct: 0.4, cpuP95Pct: 1.0, memP95Pct: 2.0, monthlyCostUsd: 185, uptimeHours: 730, tagged: false },
  ];

  const recommendations: Recommendation[] = [
    { id: 'rec-rightsize-res-az-01', resourceId: 'res-az-01', resourceName: 'az-erp-app-vmss', provider: 'Azure', category: 'Compute', type: 'rightsizing', title: 'Rightsize az-erp-app-vmss from Standard_D16s_v5 to Standard_D4s_v5', rationale: '30-day P95 CPU is 22.4% (avg 12.8%) and P95 memory is 33.1%. Downsizing maintains >50% headroom.', currentSku: 'Standard_D16s_v5', recommendedSku: 'Standard_D4s_v5', currentMonthlyCost: 1340, projectedMonthlyCost: 402, monthlySavings: 938, annualSavings: 11256, confidence: 'medium', risk: 'medium', status: 'pending', createdAt: isoNow, updatedAt: isoNow },
    { id: 'rec-rightsize-res-aws-01', resourceId: 'res-aws-01', resourceName: 'api-gateway-cluster-01', provider: 'AWS', category: 'Compute', type: 'rightsizing', title: 'Rightsize api-gateway-cluster-01 from m6i.4xlarge to m6i.xlarge', rationale: '30-day P95 CPU is 19.2% (avg 11.4%) and P95 memory is 28.5%. Downsizing maintains >50% headroom.', currentSku: 'm6i.4xlarge', recommendedSku: 'm6i.xlarge', currentMonthlyCost: 1120, projectedMonthlyCost: 280, monthlySavings: 840, annualSavings: 10080, confidence: 'medium', risk: 'medium', status: 'pending', createdAt: isoNow, updatedAt: isoNow },
    { id: 'rec-rightsize-res-gcp-02', resourceId: 'res-gcp-02', resourceName: 'feature-store-vm', provider: 'GCP', category: 'Compute', type: 'rightsizing', title: 'Rightsize feature-store-vm from n2-standard-16 to n2-standard-4', rationale: '30-day P95 CPU is 18.7% (avg 10.5%) and P95 memory is 26.2%.', currentSku: 'n2-standard-16', recommendedSku: 'n2-standard-4', currentMonthlyCost: 940, projectedMonthlyCost: 263, monthlySavings: 677, annualSavings: 8124, confidence: 'medium', risk: 'medium', status: 'pending', createdAt: isoNow, updatedAt: isoNow },
    { id: 'rec-tier-res-aws-04', resourceId: 'res-aws-04', resourceName: 'raw-telemetry-archive', provider: 'AWS', category: 'Storage', type: 'storage_tiering', title: 'Enable lifecycle tiering on raw-telemetry-archive', rationale: 'Cold object ratio estimated >62% with infrequent reads.', currentSku: 'S3 Standard', recommendedSku: 'S3 Intelligent-Tiering / Glacier IR', currentMonthlyCost: 1640, projectedMonthlyCost: 1016.8, monthlySavings: 623.2, annualSavings: 7478.4, confidence: 'high', risk: 'low', status: 'applied', createdAt: isoNow, updatedAt: isoNow },
    { id: 'rec-idle-res-aws-05', resourceId: 'res-aws-05', resourceName: 'vol-09a8f12c-orphaned', provider: 'AWS', category: 'Storage', type: 'idle_termination', title: 'Delete unattached storage volume vol-09a8f12c-orphaned', rationale: 'Volume has been unattached for >21 days with 0 IOPS.', currentSku: 'gp2 4TB', recommendedSku: 'Terminate / Archive Snapshot', currentMonthlyCost: 420, projectedMonthlyCost: 21, monthlySavings: 399, annualSavings: 4788, confidence: 'high', risk: 'low', status: 'pending', createdAt: isoNow, updatedAt: isoNow },
    { id: 'rec-idle-res-gcp-06', resourceId: 'res-gcp-06', resourceName: 'old-preview-lb-09', provider: 'GCP', category: 'Networking', type: 'idle_termination', title: 'Decommission idle Cloud Load Balancer (old-preview-lb-09)', rationale: 'Observed P95 CPU 1% over 30 days in dev.', currentSku: 'Global HTTP LB', recommendedSku: 'Terminate / Archive Snapshot', currentMonthlyCost: 185, projectedMonthlyCost: 9.25, monthlySavings: 175.75, annualSavings: 2109, confidence: 'high', risk: 'low', status: 'applied', createdAt: isoNow, updatedAt: isoNow },
  ];

  const anomalies: AnomalyAlert[] = [
    { id: 'anom-gcp-ai-1', date: dailySeries[dailySeries.length - 4].date, provider: 'GCP', accountId: 'acc-gcp-ai', category: 'AI & Analytics', serviceName: 'Vertex AI Training', expectedCostUsd: 245, actualCostUsd: 845, deltaUsd: 600, zScore: 4.12, severity: 'critical', status: 'open', rootCause: 'Daily AI & Analytics spend jumped +245% above 14-day rolling baseline in Vertex AI Training.' },
    { id: 'anom-aws-net-2', date: dailySeries[dailySeries.length - 7].date, provider: 'AWS', accountId: 'acc-aws-dev', category: 'Networking', serviceName: 'AWS NAT Gateway', expectedCostUsd: 80, actualCostUsd: 330, deltaUsd: 250, zScore: 3.45, severity: 'critical', status: 'open', rootCause: 'Cross-AZ NAT egress spike above 14-day rolling baseline.' },
    { id: 'anom-az-k8s-3', date: dailySeries[dailySeries.length - 12].date, provider: 'Azure', accountId: 'acc-az-prod', category: 'Kubernetes', serviceName: 'Azure Kubernetes Service', expectedCostUsd: 198, actualCostUsd: 560, deltaUsd: 362, zScore: 2.91, severity: 'warning', status: 'open', rootCause: 'AKS autoscaler burst exceeded 14-day rolling baseline.' },
  ];

  return {
    users: [
      {
        id: 'usr-demo-admin',
        name: 'Prakash Maravi',
        email: 'prakash@cloudpulse.io',
        role: 'FinOps Admin',
        password: 'admin123',
        createdAt: isoNow,
      },
    ],
    currentUserId: null,
    accounts,
    resources,
    recommendations,
    anomalies,
    budgets: [
      { id: 'bgt-global-prod', name: 'Multi-Cloud Production Cap', provider: 'ALL', team: 'All Engineering', monthlyLimitUsd: 95000, warningThresholdPct: 80, alertEmail: 'finops-alerts@cloudpulse.io', createdAt: isoNow },
      { id: 'bgt-aws-core', name: 'AWS Core Infrastructure', provider: 'AWS', team: 'Platform Core', monthlyLimitUsd: 40000, warningThresholdPct: 85, alertEmail: 'aws-owners@cloudpulse.io', createdAt: isoNow },
      { id: 'bgt-azure-ent', name: 'Azure Enterprise & Data', provider: 'Azure', team: 'Enterprise Apps', monthlyLimitUsd: 30000, warningThresholdPct: 80, alertEmail: 'azure-finops@cloudpulse.io', createdAt: isoNow },
    ],
    dailySeries,
    categoryTotals: [
      { category: 'Compute', cost: 34200 },
      { category: 'Kubernetes', cost: 17400 },
      { category: 'AI & Analytics', cost: 14900 },
      { category: 'Database', cost: 11200 },
      { category: 'Storage', cost: 8600 },
      { category: 'Networking', cost: 3524 },
    ],
    topServices: [
      { serviceName: 'Amazon EC2', provider: 'AWS', category: 'Compute', cost: 16910 },
      { serviceName: 'Azure Virtual Machines', provider: 'Azure', category: 'Compute', cost: 8656 },
      { serviceName: 'Vertex AI Training', provider: 'GCP', category: 'AI & Analytics', cost: 7764 },
      { serviceName: 'Amazon EKS', provider: 'AWS', category: 'Kubernetes', cost: 7350 },
      { serviceName: 'Amazon RDS', provider: 'AWS', category: 'Database', cost: 6600 },
      { serviceName: 'Azure Kubernetes Service', provider: 'Azure', category: 'Kubernetes', cost: 5850 },
    ],
  };
}

function loadState(): LocalState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as LocalState;
    }
  } catch {
    // ignore corrupted storage
  }
  const initial = buildInitialState();
  saveState(initial);
  return initial;
}

function saveState(state: LocalState): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function toPublicUser(u: StoredUser): AuthUser {
  return { id: u.id, name: u.name, email: u.email, role: u.role, createdAt: u.createdAt };
}

export const localFallbackApi = {
  getMe(): { user: AuthUser } {
    const state = loadState();
    const user = state.users.find((u) => u.id === state.currentUserId);
    if (!user) throw new Error('Not authenticated');
    return { user: toPublicUser(user) };
  },

  login(payload: { email: string; password: string }): { user: AuthUser; token: string } {
    const state = loadState();
    const idf = payload.email.trim().toLowerCase();
    const user = state.users.find(
      (u) => u.email.toLowerCase() === idf || u.name.toLowerCase() === idf,
    );
    if (!user || user.password !== payload.password) {
      throw new Error('Invalid credentials.');
    }
    state.currentUserId = user.id;
    saveState(state);
    return { user: toPublicUser(user), token: `local-${user.id}` };
  },

  register(payload: { name: string; email: string; password: string; role?: string }): {
    user: AuthUser;
    token: string;
  } {
    const state = loadState();
    const cleanName = payload.name.trim();
    const cleanEmail = payload.email.trim().toLowerCase();
    if (!cleanName || !cleanEmail) {
      throw new Error('Name and email/username are required.');
    }
    if (payload.password.length < 4) {
      throw new Error('Password must be at least 4 characters long.');
    }
    if (state.users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      throw new Error('An account with this email already exists.');
    }
    const newUser: StoredUser = {
      id: `usr-${Date.now().toString(36)}`,
      name: cleanName,
      email: cleanEmail,
      role: (payload.role ?? 'FinOps Engineer').trim() || 'FinOps Engineer',
      password: payload.password,
      createdAt: new Date().toISOString(),
    };
    state.users.push(newUser);
    state.currentUserId = newUser.id;
    saveState(state);
    return { user: toPublicUser(newUser), token: `local-${newUser.id}` };
  },

  logout(): { loggedOut: boolean } {
    const state = loadState();
    state.currentUserId = null;
    saveState(state);
    return { loggedOut: true };
  },

  forgotPassword(identifier: string): {
    sent: boolean;
    email: string;
    resetCode: string;
    expiresInMinutes: number;
  } {
    const state = loadState();
    const idf = identifier.trim().toLowerCase();
    if (!idf) throw new Error('Please enter your name or email address.');
    const user = state.users.find(
      (u) => u.email.toLowerCase() === idf || u.name.toLowerCase() === idf,
    );
    if (!user) throw new Error('No account found with that name or email.');

    const code = String(Math.floor(100000 + Math.random() * 900000));
    state.passwordResets = (state.passwordResets ?? []).filter((r) => r.userId !== user.id);
    state.passwordResets.push({
      userId: user.id,
      code,
      expiresAt: Date.now() + 15 * 60 * 1000,
    });
    saveState(state);
    return { sent: true, email: user.email, resetCode: code, expiresInMinutes: 15 };
  },

  resetPassword(payload: { identifier: string; code: string; newPassword: string }): {
    reset: boolean;
    email: string;
  } {
    const state = loadState();
    const idf = payload.identifier.trim().toLowerCase();
    if (payload.newPassword.length < 4) {
      throw new Error('New password must be at least 4 characters long.');
    }
    const user = state.users.find(
      (u) => u.email.toLowerCase() === idf || u.name.toLowerCase() === idf,
    );
    if (!user) throw new Error('Account not found.');

    const resetEntry = (state.passwordResets ?? []).find(
      (r) => r.userId === user.id && r.code === payload.code.trim() && r.expiresAt > Date.now(),
    );
    if (!resetEntry) {
      throw new Error('Invalid or expired verification code.');
    }

    user.password = payload.newPassword;
    state.passwordResets = (state.passwordResets ?? []).filter((r) => r.userId !== user.id);
    saveState(state);
    return { reset: true, email: user.email };
  },

  getDashboard(params: { provider: string; env: string; days: number }): DashboardPayload {
    const state = loadState();
    const series = state.dailySeries.slice(-params.days).map((d) => {
      const envFactor = params.env === 'prod' ? 0.72 : params.env === 'staging' ? 0.18 : params.env === 'dev' ? 0.1 : 1;
      const aws = params.provider === 'ALL' || params.provider === 'AWS' ? Number((d.AWS * envFactor).toFixed(2)) : 0;
      const azure = params.provider === 'ALL' || params.provider === 'Azure' ? Number((d.Azure * envFactor).toFixed(2)) : 0;
      const gcp = params.provider === 'ALL' || params.provider === 'GCP' ? Number((d.GCP * envFactor).toFixed(2)) : 0;
      return { date: d.date, AWS: aws, Azure: azure, GCP: gcp, total: Number((aws + azure + gcp).toFixed(2)) };
    });

    const totalPeriodSpend = Number(series.reduce((s, d) => s + d.total, 0).toFixed(2));
    const avgDailySpend = series.length > 0 ? Number((totalPeriodSpend / series.length).toFixed(2)) : 0;
    const projectedMonthlySpend = Number((avgDailySpend * 30).toFixed(2));

    const recs = state.recommendations.filter((r) => params.provider === 'ALL' || r.provider === params.provider);
    const pendingSavingsMonthly = Number(recs.filter((r) => r.status === 'pending').reduce((s, r) => s + r.monthlySavings, 0).toFixed(2));
    const realizedSavingsMonthly = Number(recs.filter((r) => r.status === 'applied').reduce((s, r) => s + r.monthlySavings, 0).toFixed(2));

    const anomalies = state.anomalies.filter((a) => params.provider === 'ALL' || a.provider === params.provider);
    const resources = state.resources.filter(
      (r) => (params.provider === 'ALL' || r.provider === params.provider) && (params.env === 'ALL' || r.environment === params.env),
    );

    const awsSum = series.reduce((s, d) => s + d.AWS, 0);
    const azSum = series.reduce((s, d) => s + d.Azure, 0);
    const gcpSum = series.reduce((s, d) => s + d.GCP, 0);

    return {
      kpis: {
        totalPeriodSpend,
        projectedMonthlySpend,
        avgDailySpend,
        pendingSavingsMonthly,
        realizedSavingsMonthly,
        potentialAnnualSavings: Number(((pendingSavingsMonthly + realizedSavingsMonthly) * 12).toFixed(2)),
        finopsHealthScore: Math.min(96, Math.round(52 + (realizedSavingsMonthly / Math.max(1, pendingSavingsMonthly + realizedSavingsMonthly)) * 30)),
        openAnomaliesCount: anomalies.filter((a) => a.status === 'open').length,
        idleResourcesCount: resources.filter((r) => r.state === 'idle' || r.state === 'unattached').length,
        totalResourcesCount: resources.length,
        daysWindow: params.days,
      },
      providerBreakdown: ([
        ['AWS', awsSum],
        ['Azure', azSum],
        ['GCP', gcpSum],
      ] as Array<[CloudProvider, number]>).map(([provider, cost]) => ({
        provider,
        cost: Number(cost.toFixed(2)),
        sharePct: totalPeriodSpend > 0 ? Number(((cost / totalPeriodSpend) * 100).toFixed(1)) : 0,
      })),
      categoryBreakdown: state.categoryTotals.map((c) => ({
        category: c.category,
        cost: c.cost,
        sharePct: Number(((c.cost / 89824) * 100).toFixed(1)),
      })),
      environmentBreakdown: [
        { environment: 'prod', cost: Number((totalPeriodSpend * 0.72).toFixed(2)), sharePct: 72 },
        { environment: 'staging', cost: Number((totalPeriodSpend * 0.18).toFixed(2)), sharePct: 18 },
        { environment: 'dev', cost: Number((totalPeriodSpend * 0.1).toFixed(2)), sharePct: 10 },
      ],
      topServices: state.topServices.filter((s) => params.provider === 'ALL' || s.provider === params.provider),
      dailySeries: series,
      recentAnomalies: anomalies.slice(0, 5),
      topRecommendations: recs.filter((r) => r.status === 'pending').slice(0, 5),
    };
  },

  getResources(params: { provider: string; env: string; state: string; q: string }): { resources: CloudResource[] } {
    const state = loadState();
    const q = params.q.trim().toLowerCase();
    return {
      resources: state.resources.filter((r) => {
        if (params.provider !== 'ALL' && r.provider !== params.provider) return false;
        if (params.env !== 'ALL' && r.environment !== params.env) return false;
        if (params.state !== 'ALL' && r.state !== params.state) return false;
        if (q && !`${r.name} ${r.sku} ${r.resourceType} ${r.team} ${r.region}`.toLowerCase().includes(q)) return false;
        return true;
      }),
    };
  },

  getRecommendations(params: { provider: string; status: string; type: string }): { recommendations: Recommendation[] } {
    const state = loadState();
    return {
      recommendations: state.recommendations.filter(
        (r) =>
          (params.provider === 'ALL' || r.provider === params.provider) &&
          (params.status === 'ALL' || r.status === params.status) &&
          (params.type === 'ALL' || r.type === params.type),
      ),
    };
  },

  updateRecommendationStatus(id: string, status: RecommendationStatus): { recommendation: Recommendation } {
    const state = loadState();
    const rec = state.recommendations.find((r) => r.id === id);
    if (!rec) throw new Error('Recommendation not found');
    rec.status = status;
    rec.updatedAt = new Date().toISOString();
    saveState(state);
    return { recommendation: rec };
  },

  analyzeRecommendations(): { analyzedResources: number; recommendationsCount: number } {
    const state = loadState();
    return { analyzedResources: state.resources.length, recommendationsCount: state.recommendations.length };
  },

  simulateCommitments(input: {
    provider: CloudProvider | 'ALL';
    termYears: 1 | 3;
    paymentOption: 'no_upfront' | 'partial_upfront' | 'all_upfront';
    coveragePct: number;
  }): { simulation: CommitmentSimulationResult } {
    const state = loadState();
    const eligible = state.resources
      .filter((r) => (input.provider === 'ALL' || r.provider === input.provider) && r.state === 'running' && r.category !== 'Storage')
      .reduce((s, r) => s + r.monthlyCostUsd, 0);
    const clampedCoverage = Math.min(95, Math.max(0, input.coveragePct));
    const discountRate = Math.min(0.58, (input.termYears === 3 ? 0.44 : 0.27) + (input.paymentOption === 'all_upfront' ? 0.06 : input.paymentOption === 'partial_upfront' ? 0.03 : 0));
    const coveredMonthlySpend = eligible * (clampedCoverage / 100);
    const monthlyNetSavings = coveredMonthlySpend * discountRate;
    const upfrontFraction = input.paymentOption === 'all_upfront' ? 1 : input.paymentOption === 'partial_upfront' ? 0.5 : 0;
    const upfrontOutlayUsd = coveredMonthlySpend * (1 - discountRate) * input.termYears * 12 * upfrontFraction;

    return {
      simulation: {
        provider: input.provider,
        termYears: input.termYears,
        paymentOption: input.paymentOption,
        coveragePct: clampedCoverage,
        eligibleOnDemandMonthly: Number(eligible.toFixed(2)),
        coveredMonthlySpend: Number(coveredMonthlySpend.toFixed(2)),
        discountRatePct: Number((discountRate * 100).toFixed(1)),
        upfrontOutlayUsd: Number(upfrontOutlayUsd.toFixed(2)),
        newMonthlyComputeSpend: Number((eligible - monthlyNetSavings).toFixed(2)),
        monthlyNetSavings: Number(monthlyNetSavings.toFixed(2)),
        annualNetSavings: Number((monthlyNetSavings * 12).toFixed(2)),
        breakEvenMonths: upfrontOutlayUsd > 0 ? Math.max(1, Math.ceil(upfrontOutlayUsd / Math.max(1, coveredMonthlySpend))) : 1,
        effectiveSavingsRatePct: eligible > 0 ? Number(((monthlyNetSavings / eligible) * 100).toFixed(1)) : 0,
      },
    };
  },

  getAnomalies(params: { provider: string; status: string }): { anomalies: AnomalyAlert[] } {
    const state = loadState();
    return {
      anomalies: state.anomalies.filter(
        (a) => (params.provider === 'ALL' || a.provider === params.provider) && (params.status === 'ALL' || a.status === params.status),
      ),
    };
  },

  updateAnomalyStatus(id: string, status: AnomalyAlert['status']): { anomaly: AnomalyAlert } {
    const state = loadState();
    const anom = state.anomalies.find((a) => a.id === id);
    if (!anom) throw new Error('Anomaly not found');
    anom.status = status;
    saveState(state);
    return { anomaly: anom };
  },

  getBudgets(): { budgets: EnrichedBudget[] } {
    const state = loadState();
    const last30 = state.dailySeries.slice(-30);
    const spendMap: Record<string, number> = {
      ALL: last30.reduce((s, d) => s + d.total, 0),
      AWS: last30.reduce((s, d) => s + d.AWS, 0),
      Azure: last30.reduce((s, d) => s + d.Azure, 0),
      GCP: last30.reduce((s, d) => s + d.GCP, 0),
    };
    return {
      budgets: state.budgets.map((b) => {
        const currentSpendUsd = Number((spendMap[b.provider] ?? 0).toFixed(2));
        const utilizationPct = b.monthlyLimitUsd > 0 ? Number(((currentSpendUsd / b.monthlyLimitUsd) * 100).toFixed(1)) : 0;
        const status = utilizationPct >= 100 ? 'exceeded' : utilizationPct >= b.warningThresholdPct ? 'warning' : 'healthy';
        return { ...b, currentSpendUsd, utilizationPct, status };
      }),
    };
  },

  createBudget(payload: {
    name: string;
    provider: CloudProvider | 'ALL';
    team: string;
    monthlyLimitUsd: number;
    warningThresholdPct: number;
    alertEmail: string;
  }) {
    const state = loadState();
    const item = { id: `bgt-${Date.now()}`, ...payload, createdAt: new Date().toISOString() };
    state.budgets.unshift(item);
    saveState(state);
    return { budget: this.getBudgets().budgets[0] };
  },

  deleteBudget(id: string): { deleted: boolean } {
    const state = loadState();
    state.budgets = state.budgets.filter((b) => b.id !== id);
    saveState(state);
    return { deleted: true };
  },

  getAccounts(): { accounts: CloudAccount[] } {
    return { accounts: loadState().accounts };
  },

  syncAccount(id: string): { account: CloudAccount } {
    const state = loadState();
    const acc = state.accounts.find((a) => a.id === id);
    if (!acc) throw new Error('Account not found');
    acc.lastSyncAt = new Date().toISOString();
    acc.status = 'connected';
    saveState(state);
    return { account: acc };
  },

  ingestCsv(csvText: string): { insertedRows: number; totalAnomaliesDetected: number } {
    const lines = csvText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) throw new Error('CSV must include header row and at least one billing row.');
    const state = loadState();
    const insertedRows = lines.length - 1;
    const latest = state.dailySeries[state.dailySeries.length - 1];
    if (latest) {
      latest.AWS += insertedRows * 120;
      latest.total = Number((latest.AWS + latest.Azure + latest.GCP).toFixed(2));
    }
    saveState(state);
    return { insertedRows, totalAnomaliesDetected: state.anomalies.length };
  },

  exportCsvReport(): string {
    const state = loadState();
    const header = 'id,provider,category,type,resourceName,currentSku,recommendedSku,monthlySavings,annualSavings,status';
    const rows = state.recommendations.map((r) =>
      [r.id, r.provider, r.category, r.type, `"${r.resourceName}"`, `"${r.currentSku}"`, `"${r.recommendedSku}"`, r.monthlySavings, r.annualSavings, r.status].join(','),
    );
    return [header, ...rows].join('\n');
  },
};
