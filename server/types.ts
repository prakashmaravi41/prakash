export type CloudProvider = 'AWS' | 'Azure' | 'GCP';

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
  taggingCompliance: number; // 0-100
  commitmentCoverage: number; // 0-100
}

export interface DailyCostRecord {
  id?: number;
  date: string; // YYYY-MM-DD
  provider: CloudProvider;
  accountId: string;
  serviceName: string;
  category: FinOpsCategory;
  environment: EnvironmentTag;
  region: string;
  costUsd: number;
  usageQuantity: number;
  usageUnit: string;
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

export interface Budget {
  id: string;
  name: string;
  provider: CloudProvider | 'ALL';
  team: string;
  monthlyLimitUsd: number;
  warningThresholdPct: number;
  alertEmail: string;
  createdAt: string;
}

export interface CommitmentSimulationInput {
  provider: CloudProvider | 'ALL';
  termYears: 1 | 3;
  paymentOption: 'no_upfront' | 'partial_upfront' | 'all_upfront';
  coveragePct: number; // 0-95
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
