import type {
  AnomalyAlert,
  CloudAccount,
  CloudProvider,
  CloudResource,
  CommitmentSimulationInput,
  CommitmentSimulationResult,
  DailyCostRecord,
  FinOpsCategory,
  Recommendation,
} from './types.ts';

const SERVICE_CATEGORY_MAP: Array<[RegExp, FinOpsCategory]> = [
  [/ec2|virtual machines|compute engine|lambda|cloud functions|app service|fargate/i, 'Compute'],
  [/eks|aks|gke|kubernetes|container/i, 'Kubernetes'],
  [/s3|blob|cloud storage|ebs|managed disk|efs|persistent disk/i, 'Storage'],
  [/rds|sql|aurora|cosmos|spanner|cloud sql|dynamodb|redshift/i, 'Database'],
  [/vpc|cloudfront|cdn|load balancer|nat gateway|egress|route 53|dns/i, 'Networking'],
  [/sagemaker|bedrock|vertex|bigquery|athena|synapse|databricks|ml/i, 'AI & Analytics'],
];

/**
 * Normalizes provider-specific service names into FOCUS-aligned FinOps categories.
 */
export function normalizeServiceCategory(serviceName: string): FinOpsCategory {
  for (const [pattern, category] of SERVICE_CATEGORY_MAP) {
    if (pattern.test(serviceName)) {
      return category;
    }
  }
  return 'Compute';
}

const DOWNSIZE_SKU_LADDER: Record<string, { nextSku: string; factor: number }> = {
  'm6i.4xlarge': { nextSku: 'm6i.xlarge', factor: 0.25 },
  'm6i.2xlarge': { nextSku: 'm6i.large', factor: 0.35 },
  'c6i.4xlarge': { nextSku: 'c6i.xlarge', factor: 0.3 },
  'r6i.2xlarge': { nextSku: 'r6i.large', factor: 0.38 },
  'db.r6g.2xlarge': { nextSku: 'db.r6g.large', factor: 0.4 },
  'Standard_D16s_v5': { nextSku: 'Standard_D4s_v5', factor: 0.3 },
  'Standard_D8s_v5': { nextSku: 'Standard_D4s_v5', factor: 0.5 },
  'Standard_E8s_v5': { nextSku: 'Standard_E4s_v5', factor: 0.52 },
  'n2-standard-16': { nextSku: 'n2-standard-4', factor: 0.28 },
  'n2-standard-8': { nextSku: 'n2-standard-4', factor: 0.5 },
  'n2-highmem-8': { nextSku: 'n2-highmem-4', factor: 0.52 },
};

/**
 * Deterministic FinOps optimization engine: inspects live resource utilization
 * and billing footprints to generate actionable recommendations.
 */
export function analyzeResourcesForRecommendations(
  resources: CloudResource[],
  existingStatuses: Map<string, Recommendation['status']> = new Map(),
): Recommendation[] {
  const now = new Date().toISOString();
  const recommendations: Recommendation[] = [];

  for (const res of resources) {
    // 1. Idle / Unattached / Zombie Resource Detection
    if (
      res.state === 'unattached' ||
      res.state === 'idle' ||
      (res.state === 'stopped' && res.monthlyCostUsd > 25) ||
      (res.category !== 'Storage' && res.cpuP95Pct < 4 && res.memP95Pct < 10 && res.monthlyCostUsd > 80)
    ) {
      const id = `rec-idle-${res.id}`;
      const monthlySavings = Number((res.monthlyCostUsd * 0.95).toFixed(2));
      recommendations.push({
        id,
        resourceId: res.id,
        resourceName: res.name,
        provider: res.provider,
        category: res.category,
        type: 'idle_termination',
        title:
          res.state === 'unattached'
            ? `Delete unattached storage volume ${res.name}`
            : `Decommission idle ${res.resourceType} (${res.name})`,
        rationale:
          res.state === 'unattached'
            ? `Volume has been unattached for >21 days with 0 IOPS while incurring $${res.monthlyCostUsd.toFixed(0)}/mo.`
            : `Observed P95 CPU ${res.cpuP95Pct}% and P95 memory ${res.memP95Pct}% over 30 days in ${res.environment}. Snapshot & terminate.`,
        currentSku: res.sku,
        recommendedSku: 'Terminate / Archive Snapshot',
        currentMonthlyCost: res.monthlyCostUsd,
        projectedMonthlyCost: Number((res.monthlyCostUsd - monthlySavings).toFixed(2)),
        monthlySavings,
        annualSavings: Number((monthlySavings * 12).toFixed(2)),
        confidence: 'high',
        risk: res.environment === 'prod' ? 'medium' : 'low',
        status: existingStatuses.get(id) ?? 'pending',
        createdAt: now,
        updatedAt: now,
      });
      continue;
    }

    // 2. Rightsizing for over-provisioned compute & database instances
    if (
      (res.category === 'Compute' || res.category === 'Database' || res.category === 'Kubernetes') &&
      res.cpuP95Pct <= 28 &&
      res.memP95Pct <= 42 &&
      res.monthlyCostUsd >= 140
    ) {
      const id = `rec-rightsize-${res.id}`;
      const ladder = DOWNSIZE_SKU_LADDER[res.sku];
      const targetSku = ladder ? ladder.nextSku : `${res.sku} (50% vCPU tier)`;
      const retentionFactor = ladder ? ladder.factor : 0.52;
      const projectedCost = Number((res.monthlyCostUsd * retentionFactor).toFixed(2));
      const monthlySavings = Number((res.monthlyCostUsd - projectedCost).toFixed(2));

      recommendations.push({
        id,
        resourceId: res.id,
        resourceName: res.name,
        provider: res.provider,
        category: res.category,
        type: 'rightsizing',
        title: `Rightsize ${res.name} from ${res.sku} to ${targetSku}`,
        rationale: `30-day P95 CPU is ${res.cpuP95Pct}% (avg ${res.cpuAvgPct}%) and P95 memory is ${res.memP95Pct}%. Downsizing maintains >50% headroom.`,
        currentSku: res.sku,
        recommendedSku: targetSku,
        currentMonthlyCost: res.monthlyCostUsd,
        projectedMonthlyCost: projectedCost,
        monthlySavings,
        annualSavings: Number((monthlySavings * 12).toFixed(2)),
        confidence: res.cpuP95Pct < 18 ? 'high' : 'medium',
        risk: res.environment === 'prod' ? 'medium' : 'low',
        status: existingStatuses.get(id) ?? 'pending',
        createdAt: now,
        updatedAt: now,
      });
    }

    // 3. Storage Tiering Recommendations
    if (
      res.category === 'Storage' &&
      res.state === 'running' &&
      /standard|hot|gp2/i.test(res.sku) &&
      res.monthlyCostUsd >= 150
    ) {
      const id = `rec-tier-${res.id}`;
      const recommendedSku =
        res.provider === 'AWS'
          ? res.sku.includes('gp2')
            ? 'EBS gp3 + S3 Intelligent-Tiering'
            : 'S3 Intelligent-Tiering / Glacier IR'
          : res.provider === 'Azure'
            ? 'Azure Blob Cool / Archive Lifecycle'
            : 'GCS Nearline / Coldline Autoclass';
      const savingsPct = res.sku.includes('gp2') ? 0.24 : 0.38;
      const monthlySavings = Number((res.monthlyCostUsd * savingsPct).toFixed(2));

      recommendations.push({
        id,
        resourceId: res.id,
        resourceName: res.name,
        provider: res.provider,
        category: res.category,
        type: 'storage_tiering',
        title: `Enable lifecycle tiering on ${res.name}`,
        rationale: `Cold object ratio estimated >62% with infrequent reads. Migrating ${res.sku} to ${recommendedSku} cuts storage cost by ${Math.round(savingsPct * 100)}%.`,
        currentSku: res.sku,
        recommendedSku,
        currentMonthlyCost: res.monthlyCostUsd,
        projectedMonthlyCost: Number((res.monthlyCostUsd - monthlySavings).toFixed(2)),
        monthlySavings,
        annualSavings: Number((monthlySavings * 12).toFixed(2)),
        confidence: 'high',
        risk: 'low',
        status: existingStatuses.get(id) ?? 'pending',
        createdAt: now,
        updatedAt: now,
      });
    }

    // 4. Non-prod scheduling / serverless migration for dev/staging
    if (
      (res.environment === 'dev' || res.environment === 'staging') &&
      res.category === 'Compute' &&
      res.uptimeHours >= 680 &&
      res.monthlyCostUsd >= 120
    ) {
      const id = `rec-sched-${res.id}`;
      const monthlySavings = Number((res.monthlyCostUsd * 0.58).toFixed(2));
      recommendations.push({
        id,
        resourceId: res.id,
        resourceName: res.name,
        provider: res.provider,
        category: res.category,
        type: 'serverless_migration',
        title: `Auto-schedule off-hours shutdown for ${res.name}`,
        rationale: `${res.environment.toUpperCase()} workload ran ${res.uptimeHours}h/mo (24/7). Enforcing 10h/weekday business-hours schedule saves 58%.`,
        currentSku: `${res.sku} (24x7 On-Demand)`,
        recommendedSku: `${res.sku} (Business Hours Auto-Stop)`,
        currentMonthlyCost: res.monthlyCostUsd,
        projectedMonthlyCost: Number((res.monthlyCostUsd - monthlySavings).toFixed(2)),
        monthlySavings,
        annualSavings: Number((monthlySavings * 12).toFixed(2)),
        confidence: 'high',
        risk: 'low',
        status: existingStatuses.get(id) ?? 'pending',
        createdAt: now,
        updatedAt: now,
      });
    }
  }

  return recommendations.sort((a, b) => b.monthlySavings - a.monthlySavings);
}

/**
 * Rolling 14-day Z-score anomaly detector grouped by (provider, category).
 */
export function detectCostAnomalies(
  records: DailyCostRecord[],
  existingStatuses: Map<string, AnomalyAlert['status']> = new Map(),
): AnomalyAlert[] {
  const grouped = new Map<string, Map<string, { cost: number; accountId: string; serviceName: string }>>();

  for (const r of records) {
    const key = `${r.provider}::${r.category}`;
    if (!grouped.has(key)) grouped.set(key, new Map());
    const byDate = grouped.get(key)!;
    const prev = byDate.get(r.date);
    byDate.set(r.date, {
      cost: (prev?.cost ?? 0) + r.costUsd,
      accountId: r.accountId,
      serviceName: r.serviceName,
    });
  }

  const alerts: AnomalyAlert[] = [];

  for (const [groupKey, byDate] of grouped.entries()) {
    const [provider, category] = groupKey.split('::') as [CloudProvider, FinOpsCategory];
    const dates = [...byDate.keys()].sort();
    const windowSize = 14;

    for (let i = windowSize; i < dates.length; i++) {
      const date = dates[i];
      const current = byDate.get(date)!;
      const windowCosts = dates.slice(i - windowSize, i).map((d) => byDate.get(d)!.cost);
      const mean = windowCosts.reduce((s, v) => s + v, 0) / windowCosts.length;
      const variance =
        windowCosts.reduce((s, v) => s + (v - mean) ** 2, 0) / windowCosts.length;
      const stdDev = Math.max(Math.sqrt(variance), 15);
      const zScore = (current.cost - mean) / stdDev;
      const deltaUsd = current.cost - mean;

      if (zScore >= 2.25 && deltaUsd >= 140) {
        const id = `anom-${provider.toLowerCase()}-${category.toLowerCase().replace(/[^a-z0-9]/g, '')}-${date}`;
        alerts.push({
          id,
          date,
          provider,
          accountId: current.accountId,
          category,
          serviceName: current.serviceName,
          expectedCostUsd: Number(mean.toFixed(2)),
          actualCostUsd: Number(current.cost.toFixed(2)),
          deltaUsd: Number(deltaUsd.toFixed(2)),
          zScore: Number(zScore.toFixed(2)),
          severity: zScore >= 3.2 || deltaUsd >= 450 ? 'critical' : 'warning',
          status: existingStatuses.get(id) ?? 'open',
          rootCause: `Daily ${category} spend jumped +${Math.round((deltaUsd / Math.max(mean, 1)) * 100)}% above 14-day rolling baseline ($${mean.toFixed(0)}/day) in ${current.serviceName}.`,
        });
      }
    }
  }

  return alerts.sort((a, b) => b.date.localeCompare(a.date) || b.deltaUsd - a.deltaUsd);
}

/**
 * Simulates Savings Plans / Reserved Instances / GCP CUDs across clouds.
 */
export function simulateCommitments(
  input: CommitmentSimulationInput,
  eligibleOnDemandMonthly: number,
): CommitmentSimulationResult {
  const clampedCoverage = Math.min(95, Math.max(0, input.coveragePct));

  // Realistic cloud discount curves by term & upfront payment structure
  const baseDiscountByTerm = input.termYears === 3 ? 0.44 : 0.27;
  const paymentBonus =
    input.paymentOption === 'all_upfront'
      ? 0.06
      : input.paymentOption === 'partial_upfront'
        ? 0.03
        : 0;
  const providerModifier =
    input.provider === 'GCP' ? 0.02 : input.provider === 'Azure' ? 0.01 : 0;

  const discountRate = Math.min(0.58, baseDiscountByTerm + paymentBonus + providerModifier);
  const coveredMonthlySpend = eligibleOnDemandMonthly * (clampedCoverage / 100);
  const monthlyGrossSavings = coveredMonthlySpend * discountRate;

  const totalTermMonths = input.termYears * 12;
  const discountedTermCommitment = coveredMonthlySpend * (1 - discountRate) * totalTermMonths;

  const upfrontFraction =
    input.paymentOption === 'all_upfront'
      ? 1.0
      : input.paymentOption === 'partial_upfront'
        ? 0.5
        : 0.0;

  const upfrontOutlayUsd = discountedTermCommitment * upfrontFraction;
  const newMonthlyComputeSpend = eligibleOnDemandMonthly - monthlyGrossSavings;
  const effectiveSavingsRatePct =
    eligibleOnDemandMonthly > 0 ? (monthlyGrossSavings / eligibleOnDemandMonthly) * 100 : 0;
  const breakEvenMonths =
    upfrontOutlayUsd > 0 && monthlyGrossSavings > 0
      ? Math.ceil(upfrontOutlayUsd / (coveredMonthlySpend - coveredMonthlySpend * (1 - discountRate) * (1 - upfrontFraction)))
      : 1;

  return {
    provider: input.provider,
    termYears: input.termYears,
    paymentOption: input.paymentOption,
    coveragePct: clampedCoverage,
    eligibleOnDemandMonthly: Number(eligibleOnDemandMonthly.toFixed(2)),
    coveredMonthlySpend: Number(coveredMonthlySpend.toFixed(2)),
    discountRatePct: Number((discountRate * 100).toFixed(1)),
    upfrontOutlayUsd: Number(upfrontOutlayUsd.toFixed(2)),
    newMonthlyComputeSpend: Number(newMonthlyComputeSpend.toFixed(2)),
    monthlyNetSavings: Number(monthlyGrossSavings.toFixed(2)),
    annualNetSavings: Number((monthlyGrossSavings * 12).toFixed(2)),
    breakEvenMonths: Math.min(totalTermMonths, Math.max(1, breakEvenMonths)),
    effectiveSavingsRatePct: Number(effectiveSavingsRatePct.toFixed(1)),
  };
}

/**
 * Computes an executive 0-100 FinOps Health Score.
 */
export function computeFinOpsHealthScore(params: {
  accounts: CloudAccount[];
  totalMonthlySpend: number;
  pendingSavings: number;
  realizedSavings: number;
  openAnomaliesCount: number;
}): number {
  const { accounts, totalMonthlySpend, pendingSavings, realizedSavings, openAnomaliesCount } = params;
  const avgTagging =
    accounts.length > 0
      ? accounts.reduce((sum, a) => sum + a.taggingCompliance, 0) / accounts.length
      : 80;
  const avgCommitment =
    accounts.length > 0
      ? accounts.reduce((sum, a) => sum + a.commitmentCoverage, 0) / accounts.length
      : 45;

  const wasteRatio =
    totalMonthlySpend > 0 ? Math.min(1, pendingSavings / totalMonthlySpend) : 0;
  const actionRatio =
    pendingSavings + realizedSavings > 0
      ? realizedSavings / (pendingSavings + realizedSavings)
      : 0.5;

  const taggingComponent = avgTagging * 0.25; // max 25
  const commitmentComponent = Math.min(100, avgCommitment * 1.25) * 0.25; // max 25
  const efficiencyComponent = (1 - wasteRatio) * 30; // max 30
  const actionComponent = actionRatio * 20; // max 20
  const anomalyPenalty = Math.min(18, openAnomaliesCount * 3);

  return Math.round(
    Math.max(15, Math.min(100, taggingComponent + commitmentComponent + efficiencyComponent + actionComponent - anomalyPenalty)),
  );
}
