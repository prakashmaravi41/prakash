export type CloudProvider = 'AWS' | 'Azure' | 'GCP';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: string;
  createdAt: string;
}

export type FinOpsCategory =
  | 'Compute'
  | 'Storage'
  | 'Database'
  | 'Networking'
  | 'Kubernetes'
  | 'AI & Analytics';

export type EnvironmentTag = 'prod' | 'staging' | 'dev';

export interface CloudAccount {
  id: string;
  provider: CloudProvider;
  accountName: string;
  externalAccountId: string;
  regionPrimary: string;
  status: 'connected' | 'syncing' | 'attention';
  lastSyncAt: string;
  taggingCompliance: number;
  commitmentCoverage: number;
}

export interface CloudResource {
  id: string;
  provider: CloudProvider;
  accountId: string;
  name: string;
  resourceType: string;
  category: FinOpsCategory;
  sku: string;
  region: string;
  environment: EnvironmentTag;
  team: string;
  state: 'running' | 'idle' | 'stopped' | 'unattached';
  cpuAvgPct: number;
  cpuP95Pct: number;
  memP95Pct: number;
  monthlyCostUsd: number;
  uptimeHours: number;
  tagged: boolean;
}

export type RecommendationType =
  | 'rightsizing'
  | 'idle_termination'
  | 'storage_tiering'
  | 'commitment_purchase'
  | 'serverless_migration';

export type RecommendationStatus = 'pending' | 'applied' | 'dismissed';

export interface Recommendation {
  id: string;
  resourceId: string;
  resourceName: string;
  provider: CloudProvider;
  category: FinOpsCategory;
  type: RecommendationType;
  title: string;
  rationale: string;
  currentSku: string;
  recommendedSku: string;
  currentMonthlyCost: number;
  projectedMonthlyCost: number;
  monthlySavings: number;
  annualSavings: number;
  confidence: 'high' | 'medium' | 'low';
  risk: 'low' | 'medium' | 'high';
  status: RecommendationStatus;
  createdAt: string;
  updatedAt: string;
}

export interface AnomalyAlert {
  id: string;
  date: string;
  provider: CloudProvider;
  accountId: string;
  category: FinOpsCategory;
  serviceName: string;
  expectedCostUsd: number;
  actualCostUsd: number;
  deltaUsd: number;
  zScore: number;
  severity: 'critical' | 'warning';
  status: 'open' | 'acknowledged' | 'resolved';
  rootCause: string;
}

export interface EnrichedBudget {
  id: string;
  name: string;
  provider: CloudProvider | 'ALL';
  team: string;
  monthlyLimitUsd: number;
  warningThresholdPct: number;
  alertEmail: string;
  createdAt: string;
  currentSpendUsd: number;
  utilizationPct: number;
  status: 'healthy' | 'warning' | 'exceeded';
}

export interface DashboardPayload {
  kpis: {
    totalPeriodSpend: number;
    projectedMonthlySpend: number;
    avgDailySpend: number;
    pendingSavingsMonthly: number;
    realizedSavingsMonthly: number;
    potentialAnnualSavings: number;
    finopsHealthScore: number;
    openAnomaliesCount: number;
    idleResourcesCount: number;
    totalResourcesCount: number;
    daysWindow: number;
  };
  providerBreakdown: Array<{ provider: CloudProvider; cost: number; sharePct: number }>;
  categoryBreakdown: Array<{ category: FinOpsCategory; cost: number; sharePct: number }>;
  environmentBreakdown: Array<{ environment: string; cost: number; sharePct: number }>;
  topServices: Array<{ serviceName: string; provider: CloudProvider; category: string; cost: number }>;
  dailySeries: Array<{ date: string; AWS: number; Azure: number; GCP: number; total: number; forecast?: number }>;
  recentAnomalies: AnomalyAlert[];
  topRecommendations: Recommendation[];
}

export interface CommitmentSimulationResult {
  provider: CloudProvider | 'ALL';
  termYears: 1 | 3;
  paymentOption: 'no_upfront' | 'partial_upfront' | 'all_upfront';
  coveragePct: number;
  eligibleOnDemandMonthly: number;
  coveredMonthlySpend: number;
  discountRatePct: number;
  upfrontOutlayUsd: number;
  newMonthlyComputeSpend: number;
  monthlyNetSavings: number;
  annualNetSavings: number;
  breakEvenMonths: number;
  effectiveSavingsRatePct: number;
}
