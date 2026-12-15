import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { hashPassword } from './auth.ts';
import {
  analyzeResourcesForRecommendations,
  detectCostAnomalies,
} from './finopsEngine.ts';
import type {
  AnomalyAlert,
  Budget,
  CloudAccount,
  CloudResource,
  DailyCostRecord,
  Recommendation,
} from './types.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = process.env.DB_PATH
  ? path.resolve(process.env.DB_PATH)
  : path.join(DATA_DIR, 'finops.db');

let dbInstance: DatabaseSync | null = null;

export function getDb(customPath?: string): DatabaseSync {
  if (dbInstance && !customPath) return dbInstance;

  const targetPath = customPath ?? DB_PATH;
  if (targetPath !== ':memory:') {
    fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  }

  const db = new DatabaseSync(targetPath);
  db.exec('PRAGMA journal_mode = WAL;');
  initSchema(db);
  seedIfEmpty(db);
  seedDefaultUserIfEmpty(db);

  if (!customPath) {
    dbInstance = db;
  }
  return db;
}

function initSchema(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS accounts (
      id TEXT PRIMARY KEY,
      provider TEXT NOT NULL,
      accountName TEXT NOT NULL,
      externalAccountId TEXT NOT NULL,
      regionPrimary TEXT NOT NULL,
      status TEXT NOT NULL,
      lastSyncAt TEXT NOT NULL,
      taggingCompliance REAL NOT NULL,
      commitmentCoverage REAL NOT NULL
    );

    CREATE TABLE IF NOT EXISTS daily_costs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      provider TEXT NOT NULL,
      accountId TEXT NOT NULL,
      serviceName TEXT NOT NULL,
      category TEXT NOT NULL,
      environment TEXT NOT NULL,
      region TEXT NOT NULL,
      costUsd REAL NOT NULL,
      usageQuantity REAL NOT NULL,
      usageUnit TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_daily_costs_date_provider
      ON daily_costs(date, provider);

    CREATE TABLE IF NOT EXISTS resources (
      id TEXT PRIMARY KEY,
      provider TEXT NOT NULL,
      accountId TEXT NOT NULL,
      name TEXT NOT NULL,
      resourceType TEXT NOT NULL,
      category TEXT NOT NULL,
      sku TEXT NOT NULL,
      region TEXT NOT NULL,
      environment TEXT NOT NULL,
      team TEXT NOT NULL,
      state TEXT NOT NULL,
      cpuAvgPct REAL NOT NULL,
      cpuP95Pct REAL NOT NULL,
      memP95Pct REAL NOT NULL,
      monthlyCostUsd REAL NOT NULL,
      uptimeHours REAL NOT NULL,
      tagged INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS recommendations (
      id TEXT PRIMARY KEY,
      resourceId TEXT NOT NULL,
      resourceName TEXT NOT NULL,
      provider TEXT NOT NULL,
      category TEXT NOT NULL,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      rationale TEXT NOT NULL,
      currentSku TEXT NOT NULL,
      recommendedSku TEXT NOT NULL,
      currentMonthlyCost REAL NOT NULL,
      projectedMonthlyCost REAL NOT NULL,
      monthlySavings REAL NOT NULL,
      annualSavings REAL NOT NULL,
      confidence TEXT NOT NULL,
      risk TEXT NOT NULL,
      status TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS anomalies (
      id TEXT PRIMARY KEY,
      date TEXT NOT NULL,
      provider TEXT NOT NULL,
      accountId TEXT NOT NULL,
      category TEXT NOT NULL,
      serviceName TEXT NOT NULL,
      expectedCostUsd REAL NOT NULL,
      actualCostUsd REAL NOT NULL,
      deltaUsd REAL NOT NULL,
      zScore REAL NOT NULL,
      severity TEXT NOT NULL,
      status TEXT NOT NULL,
      rootCause TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS budgets (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      provider TEXT NOT NULL,
      team TEXT NOT NULL,
      monthlyLimitUsd REAL NOT NULL,
      warningThresholdPct REAL NOT NULL,
      alertEmail TEXT NOT NULL,
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      role TEXT NOT NULL,
      passwordHash TEXT NOT NULL,
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      userId TEXT NOT NULL,
      expiresAt TEXT NOT NULL,
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS password_resets (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL,
      code TEXT NOT NULL,
      expiresAt TEXT NOT NULL,
      used INTEGER NOT NULL DEFAULT 0,
      createdAt TEXT NOT NULL
    );
  `);
}

function seedDefaultUserIfEmpty(db: DatabaseSync): void {
  const countRow = db.prepare('SELECT COUNT(*) as cnt FROM users').get() as { cnt: number };
  if (countRow.cnt > 0) return;

  db.prepare(
    `INSERT INTO users (id, name, email, role, passwordHash, createdAt)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).run(
    'usr-demo-admin',
    'Prakash Maravi',
    'prakash@cloudpulse.io',
    'FinOps Admin',
    hashPassword('admin123'),
    new Date().toISOString(),
  );
}

function seedIfEmpty(db: DatabaseSync): void {
  const countRow = db.prepare('SELECT COUNT(*) as cnt FROM accounts').get() as { cnt: number };
  if (countRow.cnt > 0) return;

  const now = new Date();
  const isoNow = now.toISOString();

  const accounts: CloudAccount[] = [
    {
      id: 'acc-aws-prod',
      provider: 'AWS',
      accountName: 'AWS Production Core',
      externalAccountId: '4829-1920-8831',
      regionPrimary: 'us-east-1',
      status: 'connected',
      lastSyncAt: isoNow,
      taggingCompliance: 92,
      commitmentCoverage: 64,
    },
    {
      id: 'acc-aws-dev',
      provider: 'AWS',
      accountName: 'AWS Staging & Sandbox',
      externalAccountId: '9104-3381-2204',
      regionPrimary: 'us-west-2',
      status: 'connected',
      lastSyncAt: isoNow,
      taggingCompliance: 71,
      commitmentCoverage: 18,
    },
    {
      id: 'acc-az-prod',
      provider: 'Azure',
      accountName: 'Azure Enterprise Platform',
      externalAccountId: 'sub-9f4e2a-0192',
      regionPrimary: 'eastus2',
      status: 'connected',
      lastSyncAt: isoNow,
      taggingCompliance: 86,
      commitmentCoverage: 52,
    },
    {
      id: 'acc-az-data',
      provider: 'Azure',
      accountName: 'Azure Analytics Hub',
      externalAccountId: 'sub-3b1c88-7710',
      regionPrimary: 'westeurope',
      status: 'attention',
      lastSyncAt: isoNow,
      taggingCompliance: 68,
      commitmentCoverage: 24,
    },
    {
      id: 'acc-gcp-ai',
      provider: 'GCP',
      accountName: 'GCP ML & Data Lake',
      externalAccountId: 'prj-cloudpulse-ai-401',
      regionPrimary: 'us-central1',
      status: 'connected',
      lastSyncAt: isoNow,
      taggingCompliance: 89,
      commitmentCoverage: 48,
    },
    {
      id: 'acc-gcp-web',
      provider: 'GCP',
      accountName: 'GCP Edge & K8s Fleet',
      externalAccountId: 'prj-cloudpulse-edge-112',
      regionPrimary: 'europe-west1',
      status: 'connected',
      lastSyncAt: isoNow,
      taggingCompliance: 81,
      commitmentCoverage: 41,
    },
  ];

  const insertAccount = db.prepare(`
    INSERT INTO accounts (id, provider, accountName, externalAccountId, regionPrimary, status, lastSyncAt, taggingCompliance, commitmentCoverage)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const a of accounts) {
    insertAccount.run(
      a.id,
      a.provider,
      a.accountName,
      a.externalAccountId,
      a.regionPrimary,
      a.status,
      a.lastSyncAt,
      a.taggingCompliance,
      a.commitmentCoverage,
    );
  }

  // Generate 60 days of deterministic realistic billing data
  const serviceCatalog: Array<{
    provider: CloudAccount['provider'];
    accountId: string;
    serviceName: string;
    category: DailyCostRecord['category'];
    environment: DailyCostRecord['environment'];
    region: string;
    baseDaily: number;
    usageUnit: string;
  }> = [
    { provider: 'AWS', accountId: 'acc-aws-prod', serviceName: 'Amazon EC2', category: 'Compute', environment: 'prod', region: 'us-east-1', baseDaily: 410, usageUnit: 'vCPU-hours' },
    { provider: 'AWS', accountId: 'acc-aws-prod', serviceName: 'Amazon EKS', category: 'Kubernetes', environment: 'prod', region: 'us-east-1', baseDaily: 245, usageUnit: 'Cluster-hours' },
    { provider: 'AWS', accountId: 'acc-aws-prod', serviceName: 'Amazon RDS', category: 'Database', environment: 'prod', region: 'us-east-1', baseDaily: 220, usageUnit: 'DB-hours' },
    { provider: 'AWS', accountId: 'acc-aws-prod', serviceName: 'Amazon S3', category: 'Storage', environment: 'prod', region: 'us-east-1', baseDaily: 115, usageUnit: 'GB-month' },
    { provider: 'AWS', accountId: 'acc-aws-dev', serviceName: 'AWS NAT Gateway', category: 'Networking', environment: 'staging', region: 'us-west-2', baseDaily: 78, usageUnit: 'GB-processed' },
    { provider: 'AWS', accountId: 'acc-aws-dev', serviceName: 'Amazon EC2', category: 'Compute', environment: 'dev', region: 'us-west-2', baseDaily: 148, usageUnit: 'vCPU-hours' },

    { provider: 'Azure', accountId: 'acc-az-prod', serviceName: 'Azure Virtual Machines', category: 'Compute', environment: 'prod', region: 'eastus2', baseDaily: 285, usageUnit: 'vCPU-hours' },
    { provider: 'Azure', accountId: 'acc-az-prod', serviceName: 'Azure Kubernetes Service', category: 'Kubernetes', environment: 'prod', region: 'eastus2', baseDaily: 195, usageUnit: 'Node-hours' },
    { provider: 'Azure', accountId: 'acc-az-prod', serviceName: 'Azure SQL Database', category: 'Database', environment: 'prod', region: 'eastus2', baseDaily: 165, usageUnit: 'vCore-hours' },
    { provider: 'Azure', accountId: 'acc-az-data', serviceName: 'Azure Blob Storage', category: 'Storage', environment: 'prod', region: 'westeurope', baseDaily: 98, usageUnit: 'TB-month' },
    { provider: 'Azure', accountId: 'acc-az-data', serviceName: 'Azure Synapse Analytics', category: 'AI & Analytics', environment: 'staging', region: 'westeurope', baseDaily: 130, usageUnit: 'DWU-hours' },

    { provider: 'GCP', accountId: 'acc-gcp-ai', serviceName: 'Vertex AI Training', category: 'AI & Analytics', environment: 'prod', region: 'us-central1', baseDaily: 235, usageUnit: 'GPU-hours' },
    { provider: 'GCP', accountId: 'acc-gcp-ai', serviceName: 'BigQuery', category: 'AI & Analytics', environment: 'prod', region: 'us-central1', baseDaily: 120, usageUnit: 'TB-scanned' },
    { provider: 'GCP', accountId: 'acc-gcp-web', serviceName: 'Compute Engine', category: 'Compute', environment: 'prod', region: 'europe-west1', baseDaily: 175, usageUnit: 'vCPU-hours' },
    { provider: 'GCP', accountId: 'acc-gcp-web', serviceName: 'Google Kubernetes Engine', category: 'Kubernetes', environment: 'staging', region: 'europe-west1', baseDaily: 140, usageUnit: 'Node-hours' },
    { provider: 'GCP', accountId: 'acc-gcp-ai', serviceName: 'Cloud Storage', category: 'Storage', environment: 'prod', region: 'us-central1', baseDaily: 82, usageUnit: 'GB-month' },
    { provider: 'GCP', accountId: 'acc-gcp-web', serviceName: 'Cloud CDN & Egress', category: 'Networking', environment: 'prod', region: 'europe-west1', baseDaily: 68, usageUnit: 'GB-egress' },
  ];

  const insertCost = db.prepare(`
    INSERT INTO daily_costs (date, provider, accountId, serviceName, category, environment, region, costUsd, usageQuantity, usageUnit)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const totalDays = 60;
  const dailyCosts: DailyCostRecord[] = [];

  for (let offset = totalDays - 1; offset >= 0; offset--) {
    const d = new Date(now);
    d.setDate(now.getDate() - offset);
    const dateStr = d.toISOString().slice(0, 10);
    const dayOfWeek = d.getDay(); // 0 Sun .. 6 Sat
    const weekendFactor = dayOfWeek === 0 || dayOfWeek === 6 ? 0.84 : 1.04;

    serviceCatalog.forEach((item, idx) => {
      // Deterministic pseudo-noise based on day offset & catalog index
      const wave = Math.sin((offset + idx * 3) * 0.45) * 0.06 + Math.cos((offset * 2 + idx) * 0.3) * 0.03;
      const gentleGrowth = 1 + ((totalDays - offset) / totalDays) * 0.05;
      let cost = item.baseDaily * weekendFactor * (1 + wave) * gentleGrowth;

      // Inject 4 realistic FinOps anomalies in the recent 20 days
      if (offset === 3 && item.provider === 'GCP' && item.serviceName === 'Vertex AI Training') {
        cost *= 3.45; // Runaway GPU training cluster
      }
      if (offset === 6 && item.provider === 'AWS' && item.serviceName === 'AWS NAT Gateway') {
        cost *= 4.1; // Cross-AZ NAT egress misconfiguration
      }
      if (offset === 11 && item.provider === 'Azure' && item.serviceName === 'Azure Kubernetes Service') {
        cost *= 2.85; // AKS autoscaler spike
      }
      if (offset === 16 && item.provider === 'AWS' && item.serviceName === 'Amazon RDS') {
        cost *= 2.45; // Uncleaned load-test snapshot/replica
      }

      const costRounded = Number(cost.toFixed(2));
      const usageQty = Number((costRounded * (idx % 2 === 0 ? 4.2 : 1.9)).toFixed(1));

      dailyCosts.push({
        date: dateStr,
        provider: item.provider,
        accountId: item.accountId,
        serviceName: item.serviceName,
        category: item.category,
        environment: item.environment,
        region: item.region,
        costUsd: costRounded,
        usageQuantity: usageQty,
        usageUnit: item.usageUnit,
      });
    });
  }

  db.exec('BEGIN TRANSACTION;');
  try {
    for (const r of dailyCosts) {
      insertCost.run(
        r.date,
        r.provider,
        r.accountId,
        r.serviceName,
        r.category,
        r.environment,
        r.region,
        r.costUsd,
        r.usageQuantity,
        r.usageUnit,
      );
    }
    db.exec('COMMIT;');
  } catch (err) {
    db.exec('ROLLBACK;');
    throw err;
  }

  // Seed 20 realistic multi-cloud resources
  const resources: CloudResource[] = [
    { id: 'res-aws-01', provider: 'AWS', accountId: 'acc-aws-prod', name: 'api-gateway-cluster-01', resourceType: 'EC2 Instance', category: 'Compute', sku: 'm6i.4xlarge', region: 'us-east-1', environment: 'prod', team: 'Platform Core', state: 'running', cpuAvgPct: 11.4, cpuP95Pct: 19.2, memP95Pct: 28.5, monthlyCostUsd: 1120, uptimeHours: 730, tagged: true },
    { id: 'res-aws-02', provider: 'AWS', accountId: 'acc-aws-prod', name: 'checkout-worker-pool', resourceType: 'EC2 Instance', category: 'Compute', sku: 'c6i.4xlarge', region: 'us-east-1', environment: 'prod', team: 'Payments', state: 'running', cpuAvgPct: 68.2, cpuP95Pct: 84.1, memP95Pct: 71.0, monthlyCostUsd: 1480, uptimeHours: 730, tagged: true },
    { id: 'res-aws-03', provider: 'AWS', accountId: 'acc-aws-prod', name: 'analytics-replica-db', resourceType: 'RDS PostgreSQL', category: 'Database', sku: 'db.r6g.2xlarge', region: 'us-east-1', environment: 'prod', team: 'Data Eng', state: 'running', cpuAvgPct: 8.6, cpuP95Pct: 15.8, memP95Pct: 31.4, monthlyCostUsd: 980, uptimeHours: 730, tagged: true },
    { id: 'res-aws-04', provider: 'AWS', accountId: 'acc-aws-prod', name: 'raw-telemetry-archive', resourceType: 'S3 Bucket', category: 'Storage', sku: 'S3 Standard', region: 'us-east-1', environment: 'prod', team: 'Observability', state: 'running', cpuAvgPct: 0, cpuP95Pct: 0, memP95Pct: 0, monthlyCostUsd: 1640, uptimeHours: 730, tagged: true },
    { id: 'res-aws-05', provider: 'AWS', accountId: 'acc-aws-dev', name: 'vol-09a8f12c-orphaned', resourceType: 'EBS Volume', category: 'Storage', sku: 'gp2 4TB', region: 'us-west-2', environment: 'staging', team: 'Unassigned', state: 'unattached', cpuAvgPct: 0, cpuP95Pct: 0, memP95Pct: 0, monthlyCostUsd: 420, uptimeHours: 730, tagged: false },
    { id: 'res-aws-06', provider: 'AWS', accountId: 'acc-aws-dev', name: 'qa-loadgen-fleet', resourceType: 'EC2 Instance', category: 'Compute', sku: 'm6i.2xlarge', region: 'us-west-2', environment: 'dev', team: 'QA Automation', state: 'running', cpuAvgPct: 9.2, cpuP95Pct: 16.0, memP95Pct: 22.0, monthlyCostUsd: 590, uptimeHours: 724, tagged: true },
    { id: 'res-aws-07', provider: 'AWS', accountId: 'acc-aws-dev', name: 'legacy-nat-gw-west', resourceType: 'NAT Gateway', category: 'Networking', sku: 'NAT Gateway', region: 'us-west-2', environment: 'staging', team: 'Infra', state: 'idle', cpuAvgPct: 1.1, cpuP95Pct: 2.3, memP95Pct: 4.0, monthlyCostUsd: 310, uptimeHours: 730, tagged: false },

    { id: 'res-az-01', provider: 'Azure', accountId: 'acc-az-prod', name: 'az-erp-app-vmss', resourceType: 'Virtual Machine', category: 'Compute', sku: 'Standard_D16s_v5', region: 'eastus2', environment: 'prod', team: 'Enterprise Apps', state: 'running', cpuAvgPct: 12.8, cpuP95Pct: 22.4, memP95Pct: 33.1, monthlyCostUsd: 1340, uptimeHours: 730, tagged: true },
    { id: 'res-az-02', provider: 'Azure', accountId: 'acc-az-prod', name: 'aks-ingress-nodepool', resourceType: 'AKS Node Pool', category: 'Kubernetes', sku: 'Standard_D8s_v5', region: 'eastus2', environment: 'prod', team: 'Platform Core', state: 'running', cpuAvgPct: 54.0, cpuP95Pct: 72.5, memP95Pct: 68.0, monthlyCostUsd: 1190, uptimeHours: 730, tagged: true },
    { id: 'res-az-03', provider: 'Azure', accountId: 'acc-az-prod', name: 'billing-ledger-sql', resourceType: 'Azure SQL', category: 'Database', sku: 'Standard_E8s_v5', region: 'eastus2', environment: 'prod', team: 'FinTech', state: 'running', cpuAvgPct: 14.2, cpuP95Pct: 24.5, memP95Pct: 37.8, monthlyCostUsd: 890, uptimeHours: 730, tagged: true },
    { id: 'res-az-04', provider: 'Azure', accountId: 'acc-az-data', name: 'az-lake-hot-blobs', resourceType: 'Blob Storage', category: 'Storage', sku: 'Hot LRS 45TB', region: 'westeurope', environment: 'prod', team: 'Data Eng', state: 'running', cpuAvgPct: 0, cpuP95Pct: 0, memP95Pct: 0, monthlyCostUsd: 960, uptimeHours: 730, tagged: true },
    { id: 'res-az-05', provider: 'Azure', accountId: 'acc-az-data', name: 'synapse-dev-sandbox', resourceType: 'Virtual Machine', category: 'Compute', sku: 'Standard_D8s_v5', region: 'westeurope', environment: 'dev', team: 'BI Team', state: 'running', cpuAvgPct: 6.4, cpuP95Pct: 12.1, memP95Pct: 18.5, monthlyCostUsd: 640, uptimeHours: 728, tagged: false },
    { id: 'res-az-06', provider: 'Azure', accountId: 'acc-az-data', name: 'disk-orphan-eu-04', resourceType: 'Managed Disk', category: 'Storage', sku: 'Premium SSD P30', region: 'westeurope', environment: 'staging', team: 'Unassigned', state: 'unattached', cpuAvgPct: 0, cpuP95Pct: 0, memP95Pct: 0, monthlyCostUsd: 275, uptimeHours: 730, tagged: false },

    { id: 'res-gcp-01', provider: 'GCP', accountId: 'acc-gcp-ai', name: 'vertex-gpu-trainer-02', resourceType: 'Vertex AI Node', category: 'AI & Analytics', sku: 'a2-highgpu-1g', region: 'us-central1', environment: 'prod', team: 'ML Research', state: 'running', cpuAvgPct: 71.5, cpuP95Pct: 91.0, memP95Pct: 82.0, monthlyCostUsd: 2420, uptimeHours: 640, tagged: true },
    { id: 'res-gcp-02', provider: 'GCP', accountId: 'acc-gcp-ai', name: 'feature-store-vm', resourceType: 'Compute Engine', category: 'Compute', sku: 'n2-standard-16', region: 'us-central1', environment: 'prod', team: 'ML Research', state: 'running', cpuAvgPct: 10.5, cpuP95Pct: 18.7, memP95Pct: 26.2, monthlyCostUsd: 940, uptimeHours: 730, tagged: true },
    { id: 'res-gcp-03', provider: 'GCP', accountId: 'acc-gcp-ai', name: 'ml-checkpoints-gcs', resourceType: 'Cloud Storage', category: 'Storage', sku: 'Standard Multi-Region', region: 'us-central1', environment: 'prod', team: 'ML Research', state: 'running', cpuAvgPct: 0, cpuP95Pct: 0, memP95Pct: 0, monthlyCostUsd: 780, uptimeHours: 730, tagged: true },
    { id: 'res-gcp-04', provider: 'GCP', accountId: 'acc-gcp-web', name: 'gke-staging-pool-a', resourceType: 'GKE Node Pool', category: 'Kubernetes', sku: 'n2-standard-8', region: 'europe-west1', environment: 'staging', team: 'Edge Delivery', state: 'running', cpuAvgPct: 11.9, cpuP95Pct: 21.3, memP95Pct: 29.0, monthlyCostUsd: 710, uptimeHours: 730, tagged: true },
    { id: 'res-gcp-05', provider: 'GCP', accountId: 'acc-gcp-web', name: 'edge-cache-redis-vm', resourceType: 'Compute Engine', category: 'Compute', sku: 'n2-highmem-8', region: 'europe-west1', environment: 'staging', team: 'Edge Delivery', state: 'running', cpuAvgPct: 7.4, cpuP95Pct: 14.0, memP95Pct: 24.5, monthlyCostUsd: 620, uptimeHours: 720, tagged: true },
    { id: 'res-gcp-06', provider: 'GCP', accountId: 'acc-gcp-web', name: 'old-preview-lb-09', resourceType: 'Cloud Load Balancer', category: 'Networking', sku: 'Global HTTP LB', region: 'europe-west1', environment: 'dev', team: 'Frontend', state: 'idle', cpuAvgPct: 0.4, cpuP95Pct: 1.0, memP95Pct: 2.0, monthlyCostUsd: 185, uptimeHours: 730, tagged: false },
  ];

  const insertResource = db.prepare(`
    INSERT INTO resources (id, provider, accountId, name, resourceType, category, sku, region, environment, team, state, cpuAvgPct, cpuP95Pct, memP95Pct, monthlyCostUsd, uptimeHours, tagged)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const r of resources) {
    insertResource.run(
      r.id,
      r.provider,
      r.accountId,
      r.name,
      r.resourceType,
      r.category,
      r.sku,
      r.region,
      r.environment,
      r.team,
      r.state,
      r.cpuAvgPct,
      r.cpuP95Pct,
      r.memP95Pct,
      r.monthlyCostUsd,
      r.uptimeHours,
      r.tagged ? 1 : 0,
    );
  }

  // Generate recommendations from engine (mark 2 as already applied to showcase realized savings)
  const preApplied = new Map<string, Recommendation['status']>([
    ['rec-tier-res-aws-04', 'applied'],
    ['rec-idle-res-gcp-06', 'applied'],
  ]);
  const recommendations = analyzeResourcesForRecommendations(resources, preApplied);
  saveRecommendations(db, recommendations);

  // Detect anomalies from seeded daily costs
  const anomalies = detectCostAnomalies(dailyCosts);
  saveAnomalies(db, anomalies);

  // Seed default budgets
  const budgets: Budget[] = [
    {
      id: 'bgt-global-prod',
      name: 'Multi-Cloud Production Cap',
      provider: 'ALL',
      team: 'All Engineering',
      monthlyLimitUsd: 78000,
      warningThresholdPct: 80,
      alertEmail: 'finops-alerts@cloudpulse.io',
      createdAt: isoNow,
    },
    {
      id: 'bgt-aws-core',
      name: 'AWS Core Infrastructure',
      provider: 'AWS',
      team: 'Platform Core',
      monthlyLimitUsd: 36000,
      warningThresholdPct: 85,
      alertEmail: 'aws-owners@cloudpulse.io',
      createdAt: isoNow,
    },
    {
      id: 'bgt-azure-ent',
      name: 'Azure Enterprise & Data',
      provider: 'Azure',
      team: 'Enterprise Apps',
      monthlyLimitUsd: 26000,
      warningThresholdPct: 80,
      alertEmail: 'azure-finops@cloudpulse.io',
      createdAt: isoNow,
    },
    {
      id: 'bgt-gcp-ai',
      name: 'GCP AI & Edge Fleet',
      provider: 'GCP',
      team: 'ML Research',
      monthlyLimitUsd: 21000,
      warningThresholdPct: 75,
      alertEmail: 'ml-infra@cloudpulse.io',
      createdAt: isoNow,
    },
  ];

  const insertBudget = db.prepare(`
    INSERT INTO budgets (id, name, provider, team, monthlyLimitUsd, warningThresholdPct, alertEmail, createdAt)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const b of budgets) {
    insertBudget.run(
      b.id,
      b.name,
      b.provider,
      b.team,
      b.monthlyLimitUsd,
      b.warningThresholdPct,
      b.alertEmail,
      b.createdAt,
    );
  }
}

export function saveRecommendations(db: DatabaseSync, items: Recommendation[]): void {
  const upsert = db.prepare(`
    INSERT INTO recommendations (
      id, resourceId, resourceName, provider, category, type, title, rationale,
      currentSku, recommendedSku, currentMonthlyCost, projectedMonthlyCost,
      monthlySavings, annualSavings, confidence, risk, status, createdAt, updatedAt
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      title = excluded.title,
      rationale = excluded.rationale,
      currentMonthlyCost = excluded.currentMonthlyCost,
      projectedMonthlyCost = excluded.projectedMonthlyCost,
      monthlySavings = excluded.monthlySavings,
      annualSavings = excluded.annualSavings,
      updatedAt = excluded.updatedAt
  `);

  db.exec('BEGIN TRANSACTION;');
  try {
    for (const r of items) {
      upsert.run(
        r.id,
        r.resourceId,
        r.resourceName,
        r.provider,
        r.category,
        r.type,
        r.title,
        r.rationale,
        r.currentSku,
        r.recommendedSku,
        r.currentMonthlyCost,
        r.projectedMonthlyCost,
        r.monthlySavings,
        r.annualSavings,
        r.confidence,
        r.risk,
        r.status,
        r.createdAt,
        r.updatedAt,
      );
    }
    db.exec('COMMIT;');
  } catch (err) {
    db.exec('ROLLBACK;');
    throw err;
  }
}

export function saveAnomalies(db: DatabaseSync, items: AnomalyAlert[]): void {
  const upsert = db.prepare(`
    INSERT INTO anomalies (
      id, date, provider, accountId, category, serviceName, expectedCostUsd,
      actualCostUsd, deltaUsd, zScore, severity, status, rootCause
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      expectedCostUsd = excluded.expectedCostUsd,
      actualCostUsd = excluded.actualCostUsd,
      deltaUsd = excluded.deltaUsd,
      zScore = excluded.zScore,
      severity = excluded.severity,
      rootCause = excluded.rootCause
  `);

  db.exec('BEGIN TRANSACTION;');
  try {
    for (const a of items) {
      upsert.run(
        a.id,
        a.date,
        a.provider,
        a.accountId,
        a.category,
        a.serviceName,
        a.expectedCostUsd,
        a.actualCostUsd,
        a.deltaUsd,
        a.zScore,
        a.severity,
        a.status,
        a.rootCause,
      );
    }
    db.exec('COMMIT;');
  } catch (err) {
    db.exec('ROLLBACK;');
    throw err;
  }
}

export function listResources(db: DatabaseSync): CloudResource[] {
  const rows = db.prepare('SELECT * FROM resources ORDER BY monthlyCostUsd DESC').all() as Array<
    Omit<CloudResource, 'tagged'> & { tagged: number }
  >;
  return rows.map((r) => ({ ...r, tagged: Boolean(r.tagged) }));
}
