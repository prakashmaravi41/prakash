import assert from 'node:assert/strict';
import test from 'node:test';
import { getDb } from '../db.ts';
import {
  analyzeResourcesForRecommendations,
  detectCostAnomalies,
  normalizeServiceCategory,
  simulateCommitments,
} from '../finopsEngine.ts';
import type { CloudResource, DailyCostRecord } from '../types.ts';

test('normalizeServiceCategory maps AWS, Azure, and GCP services to canonical FinOps categories', () => {
  assert.equal(normalizeServiceCategory('Amazon EC2'), 'Compute');
  assert.equal(normalizeServiceCategory('Azure Kubernetes Service'), 'Kubernetes');
  assert.equal(normalizeServiceCategory('Cloud Storage'), 'Storage');
  assert.equal(normalizeServiceCategory('Azure SQL Database'), 'Database');
  assert.equal(normalizeServiceCategory('AWS NAT Gateway'), 'Networking');
  assert.equal(normalizeServiceCategory('Vertex AI Training'), 'AI & Analytics');
});

test('analyzeResourcesForRecommendations flags idle, over-provisioned, and unattached resources', () => {
  const sampleResources: CloudResource[] = [
    {
      id: 'r1',
      provider: 'AWS',
      accountId: 'a1',
      name: 'oversized-ec2',
      resourceType: 'EC2 Instance',
      category: 'Compute',
      sku: 'm6i.4xlarge',
      region: 'us-east-1',
      environment: 'prod',
      team: 'Core',
      state: 'running',
      cpuAvgPct: 9,
      cpuP95Pct: 16,
      memP95Pct: 24,
      monthlyCostUsd: 1000,
      uptimeHours: 730,
      tagged: true,
    },
    {
      id: 'r2',
      provider: 'Azure',
      accountId: 'a2',
      name: 'orphan-disk',
      resourceType: 'Managed Disk',
      category: 'Storage',
      sku: 'Premium SSD',
      region: 'eastus2',
      environment: 'staging',
      team: 'Unassigned',
      state: 'unattached',
      cpuAvgPct: 0,
      cpuP95Pct: 0,
      memP95Pct: 0,
      monthlyCostUsd: 200,
      uptimeHours: 730,
      tagged: false,
    },
  ];

  const recs = analyzeResourcesForRecommendations(sampleResources);
  assert.equal(recs.length, 2);
  assert.equal(recs[0].type, 'rightsizing');
  assert.equal(recs[0].recommendedSku, 'm6i.xlarge');
  assert.equal(recs[0].monthlySavings, 750);
  assert.equal(recs[1].type, 'idle_termination');
  assert.equal(recs[1].monthlySavings, 190);
});

test('detectCostAnomalies identifies statistical spikes above 14-day baseline', () => {
  const records: DailyCostRecord[] = [];
  for (let i = 1; i <= 20; i++) {
    const day = String(i).padStart(2, '0');
    records.push({
      date: `2026-11-${day}`,
      provider: 'GCP',
      accountId: 'acc-gcp',
      serviceName: 'Vertex AI Training',
      category: 'AI & Analytics',
      environment: 'prod',
      region: 'us-central1',
      costUsd: i === 18 ? 920 : 200 + (i % 3) * 5,
      usageQuantity: 100,
      usageUnit: 'GPU-hours',
    });
  }

  const alerts = detectCostAnomalies(records);
  assert.equal(alerts.length, 1);
  assert.equal(alerts[0].date, '2026-11-18');
  assert.equal(alerts[0].severity, 'critical');
  assert.ok(alerts[0].zScore > 5);
});

test('simulateCommitments computes realistic Savings Plan / CUD savings', () => {
  const res = simulateCommitments(
    {
      provider: 'AWS',
      termYears: 3,
      paymentOption: 'all_upfront',
      coveragePct: 80,
    },
    10000,
  );
  assert.equal(res.coveredMonthlySpend, 8000);
  assert.equal(res.discountRatePct, 50);
  assert.equal(res.monthlyNetSavings, 4000);
  assert.equal(res.annualNetSavings, 48000);
});

test('in-memory SQLite seed populates multi-cloud accounts, resources, and anomalies', () => {
  const db = getDb(':memory:');
  const accounts = db.prepare('SELECT COUNT(*) as c FROM accounts').get() as { c: number };
  const resources = db.prepare('SELECT COUNT(*) as c FROM resources').get() as { c: number };
  const recs = db.prepare('SELECT COUNT(*) as c FROM recommendations').get() as { c: number };
  const anomalies = db.prepare('SELECT COUNT(*) as c FROM anomalies').get() as { c: number };

  assert.equal(accounts.c, 6);
  assert.equal(resources.c, 19);
  assert.ok(recs.c >= 10);
  assert.ok(anomalies.c >= 3);
});
