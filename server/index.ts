import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import cors from 'cors';
import express from 'express';
import {
  clearSessionCookie,
  createRequireAuth,
  createSession,
  deleteSession,
  extractSessionToken,
  getUserBySessionToken,
  hashPassword,
  setSessionCookie,
  verifyPassword,
  type AuthenticatedRequest,
  type AuthUser,
} from './auth.ts';
import { getDb, listResources, saveAnomalies, saveRecommendations } from './db.ts';
import {
  analyzeResourcesForRecommendations,
  computeFinOpsHealthScore,
  detectCostAnomalies,
  normalizeServiceCategory,
  simulateCommitments,
} from './finopsEngine.ts';
import {
  isGmailSmtpConfigured,
  loadLocalEnvFile,
  maskEmail,
  sendGmailResetCode,
  type ResetEmailSender,
} from './mailer.ts';
import type {
  AnomalyAlert,
  Budget,
  CloudAccount,
  CloudProvider,
  CommitmentSimulationInput,
  DailyCostRecord,
  EnvironmentTag,
  Recommendation,
} from './types.ts';

export interface AppOptions {
  sendResetEmail?: ResetEmailSender;
}

export function createApp(dbPath?: string, options?: AppOptions) {
  loadLocalEnvFile();
  const db = getDb(dbPath);
  const app = express();

  app.use(cors({ origin: true, credentials: true }));
  app.use(express.json({ limit: '5mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'cloudpulse-finops-api', timestamp: new Date().toISOString() });
  });

  // Authentication endpoints
  app.get('/api/auth/me', (req, res) => {
    const token = extractSessionToken(req);
    if (!token) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }
    const user = getUserBySessionToken(db, token);
    if (!user) {
      clearSessionCookie(res);
      res.status(401).json({ error: 'Session expired or invalid' });
      return;
    }
    res.json({ user });
  });

  app.post('/api/auth/register', (req, res) => {
    const { name, email, password, role } = req.body as {
      name?: string;
      email?: string;
      password?: string;
      role?: string;
    };

    const cleanName = (name ?? '').trim();
    const cleanEmail = (email ?? '').trim().toLowerCase();
    const cleanPassword = password ?? '';
    const cleanRole = (role ?? 'FinOps Engineer').trim() || 'FinOps Engineer';

    if (!cleanName || !cleanEmail) {
      res.status(400).json({ error: 'Name and email/username are required.' });
      return;
    }
    if (cleanPassword.length < 4) {
      res.status(400).json({ error: 'Password must be at least 4 characters long.' });
      return;
    }

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail);
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const user: AuthUser = {
      id: `usr-${crypto.randomUUID().slice(0, 8)}`,
      name: cleanName,
      email: cleanEmail,
      role: cleanRole,
      createdAt: new Date().toISOString(),
    };

    db.prepare(
      'INSERT INTO users (id, name, email, role, passwordHash, createdAt) VALUES (?, ?, ?, ?, ?, ?)',
    ).run(user.id, user.name, user.email, user.role, hashPassword(cleanPassword), user.createdAt);

    const { token } = createSession(db, user.id);
    setSessionCookie(res, token);
    res.status(201).json({ user, token });
  });

  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body as { email?: string; password?: string };
    const identifier = (email ?? '').trim();
    const cleanPassword = password ?? '';

    if (!identifier || !cleanPassword) {
      res.status(400).json({ error: 'Name/email and password are required.' });
      return;
    }

    const row = db
      .prepare(
        `SELECT id, name, email, role, passwordHash, createdAt
         FROM users
         WHERE lower(email) = lower(?) OR lower(name) = lower(?)`,
      )
      .get(identifier, identifier) as (AuthUser & { passwordHash: string }) | undefined;

    if (!row || !verifyPassword(cleanPassword, row.passwordHash)) {
      res.status(401).json({ error: 'Invalid credentials.' });
      return;
    }

    const user: AuthUser = {
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role,
      createdAt: row.createdAt,
    };

    const { token } = createSession(db, user.id);
    setSessionCookie(res, token);
    res.json({ user, token });
  });

  app.post('/api/auth/logout', (req: AuthenticatedRequest, res) => {
    const token = extractSessionToken(req);
    if (token) {
      deleteSession(db, token);
    }
    clearSessionCookie(res);
    res.json({ loggedOut: true });
  });

  app.post('/api/auth/forgot-password', async (req, res) => {
    const { identifier } = req.body as { identifier?: string };
    const clean = (identifier ?? '').trim();
    if (!clean) {
      res.status(400).json({ error: 'Please enter your name or email address.' });
      return;
    }

    const user = db
      .prepare(
        `SELECT id, name, email FROM users WHERE lower(email) = lower(?) OR lower(name) = lower(?)`,
      )
      .get(clean, clean) as { id: string; name: string; email: string } | undefined;

    if (!user) {
      res.status(404).json({ error: 'No account found with that name or email.' });
      return;
    }

    if (!user.email.includes('@')) {
      res.status(400).json({
        error: 'This account has no email address configured. Register with a Gmail address to use email reset.',
      });
      return;
    }

    const customSender = options?.sendResetEmail;
    if (!customSender && !isGmailSmtpConfigured()) {
      res.status(503).json({
        error:
          'Gmail email delivery is not configured yet. Add SMTP_USER and SMTP_PASS (Gmail App Password) to .env.',
      });
      return;
    }

    // Invalidate any prior unused reset codes for this user
    db.prepare('UPDATE password_resets SET used = 1 WHERE userId = ? AND used = 0').run(user.id);

    const resetId = `rst-${crypto.randomUUID().slice(0, 8)}`;
    const code = String(crypto.randomInt(100000, 999999));
    const now = new Date();
    const expiresInMinutes = 15;
    const expiresAt = new Date(now.getTime() + expiresInMinutes * 60 * 1000).toISOString();

    db.prepare(
      `INSERT INTO password_resets (id, userId, code, expiresAt, used, createdAt) VALUES (?, ?, ?, ?, 0, ?)`,
    ).run(resetId, user.id, code, expiresAt, now.toISOString());

    try {
      const sender = customSender ?? sendGmailResetCode;
      await sender({
        toEmail: user.email,
        userName: user.name,
        code,
        expiresInMinutes,
      });
    } catch (err) {
      db.prepare('DELETE FROM password_resets WHERE id = ?').run(resetId);
      console.error('Password reset email delivery failed:', err);
      res.status(502).json({
        error: 'Failed to send verification code to Gmail. Verify SMTP_USER and SMTP_PASS in .env.',
      });
      return;
    }

    res.json({
      sent: true,
      maskedEmail: maskEmail(user.email),
      expiresInMinutes,
    });
  });

  app.post('/api/auth/reset-password', (req, res) => {
    const { identifier, code, newPassword } = req.body as {
      identifier?: string;
      code?: string;
      newPassword?: string;
    };

    const cleanId = (identifier ?? '').trim();
    const cleanCode = (code ?? '').trim();
    const cleanPassword = newPassword ?? '';

    if (!cleanId || !cleanCode) {
      res.status(400).json({ error: 'Account identifier and reset code are required.' });
      return;
    }
    if (cleanPassword.length < 4) {
      res.status(400).json({ error: 'New password must be at least 4 characters long.' });
      return;
    }

    const user = db
      .prepare(
        `SELECT id, email FROM users WHERE lower(email) = lower(?) OR lower(name) = lower(?)`,
      )
      .get(cleanId, cleanId) as { id: string; email: string } | undefined;

    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }

    const resetRow = db
      .prepare(
        `SELECT id, expiresAt, used FROM password_resets
         WHERE userId = ? AND code = ? AND used = 0
         ORDER BY createdAt DESC LIMIT 1`,
      )
      .get(user.id, cleanCode) as { id: string; expiresAt: string; used: number } | undefined;

    if (!resetRow || new Date(resetRow.expiresAt).getTime() <= Date.now()) {
      res.status(400).json({ error: 'Invalid or expired verification code.' });
      return;
    }

    db.prepare('UPDATE users SET passwordHash = ? WHERE id = ?').run(
      hashPassword(cleanPassword),
      user.id,
    );
    db.prepare('UPDATE password_resets SET used = 1 WHERE id = ?').run(resetRow.id);
    db.prepare('DELETE FROM sessions WHERE userId = ?').run(user.id);

    res.json({ reset: true, email: user.email });
  });

  // Protect all FinOps API endpoints below
  app.use('/api', createRequireAuth(db));

  app.get('/api/dashboard', (req, res) => {
    const providerParam = String(req.query.provider ?? 'ALL');
    const envParam = String(req.query.env ?? 'ALL');
    const days = Math.min(60, Math.max(7, Number(req.query.days ?? 30) || 30));

    const accounts = db.prepare('SELECT * FROM accounts ORDER BY provider, accountName').all() as unknown as CloudAccount[];

    const dateRows = db
      .prepare('SELECT DISTINCT date FROM daily_costs ORDER BY date DESC LIMIT ?')
      .all(days) as Array<{ date: string }>;
    const minDate = dateRows.length > 0 ? dateRows[dateRows.length - 1].date : '1970-01-01';

    let where = 'WHERE date >= ?';
    const args: Array<string | number> = [minDate];

    if (providerParam !== 'ALL') {
      where += ' AND provider = ?';
      args.push(providerParam);
    }
    if (envParam !== 'ALL') {
      where += ' AND environment = ?';
      args.push(envParam);
    }

    const costRecords = db
      .prepare(`SELECT * FROM daily_costs ${where} ORDER BY date ASC`)
      .all(...args) as unknown as DailyCostRecord[];

    const dailyMap = new Map<
      string,
      { date: string; AWS: number; Azure: number; GCP: number; total: number; forecast?: number }
    >();
    const providerTotals: Record<CloudProvider, number> = { AWS: 0, Azure: 0, GCP: 0 };
    const categoryTotals = new Map<string, number>();
    const serviceTotals = new Map<string, { serviceName: string; provider: CloudProvider; category: string; cost: number }>();
    const envTotals = new Map<string, number>();

    for (const r of costRecords) {
      if (!dailyMap.has(r.date)) {
        dailyMap.set(r.date, { date: r.date, AWS: 0, Azure: 0, GCP: 0, total: 0 });
      }
      const entry = dailyMap.get(r.date)!;
      entry[r.provider] = Number((entry[r.provider] + r.costUsd).toFixed(2));
      entry.total = Number((entry.total + r.costUsd).toFixed(2));

      providerTotals[r.provider] = Number((providerTotals[r.provider] + r.costUsd).toFixed(2));
      categoryTotals.set(r.category, Number(((categoryTotals.get(r.category) ?? 0) + r.costUsd).toFixed(2)));
      envTotals.set(r.environment, Number(((envTotals.get(r.environment) ?? 0) + r.costUsd).toFixed(2)));

      const svcKey = `${r.provider}::${r.serviceName}`;
      const prevSvc = serviceTotals.get(svcKey);
      serviceTotals.set(svcKey, {
        serviceName: r.serviceName,
        provider: r.provider,
        category: r.category,
        cost: Number(((prevSvc?.cost ?? 0) + r.costUsd).toFixed(2)),
      });
    }

    const dailySeries = [...dailyMap.values()];
    const totalSpend = Number(dailySeries.reduce((s, d) => s + d.total, 0).toFixed(2));
    const avgDailySpend = dailySeries.length > 0 ? totalSpend / dailySeries.length : 0;
    const projectedMonthlySpend = Number((avgDailySpend * 30).toFixed(2));

    // Simple 7-day forecast extension based on trailing 14-day average
    const trailing = dailySeries.slice(-14);
    const trailingAvg =
      trailing.length > 0 ? trailing.reduce((s, d) => s + d.total, 0) / trailing.length : avgDailySpend;
    for (const point of dailySeries) {
      point.forecast = Number(trailingAvg.toFixed(2));
    }

    const recWhere = providerParam !== 'ALL' ? 'WHERE provider = ?' : '';
    const recArgs = providerParam !== 'ALL' ? [providerParam] : [];
    const recommendations = db
      .prepare(`SELECT * FROM recommendations ${recWhere}`)
      .all(...recArgs) as unknown as Recommendation[];

    const pendingSavingsMonthly = Number(
      recommendations
        .filter((r) => r.status === 'pending')
        .reduce((s, r) => s + r.monthlySavings, 0)
        .toFixed(2),
    );
    const realizedSavingsMonthly = Number(
      recommendations
        .filter((r) => r.status === 'applied')
        .reduce((s, r) => s + r.monthlySavings, 0)
        .toFixed(2),
    );

    const anomWhere = providerParam !== 'ALL' ? 'WHERE provider = ?' : '';
    const anomalies = db
      .prepare(`SELECT * FROM anomalies ${anomWhere} ORDER BY date DESC`)
      .all(...recArgs) as unknown as AnomalyAlert[];
    const openAnomaliesCount = anomalies.filter((a) => a.status === 'open').length;

    const scopedAccounts =
      providerParam !== 'ALL' ? accounts.filter((a) => a.provider === providerParam) : accounts;

    const finopsHealthScore = computeFinOpsHealthScore({
      accounts: scopedAccounts,
      totalMonthlySpend: projectedMonthlySpend,
      pendingSavings: pendingSavingsMonthly,
      realizedSavings: realizedSavingsMonthly,
      openAnomaliesCount,
    });

    const resources = listResources(db).filter(
      (r) =>
        (providerParam === 'ALL' || r.provider === providerParam) &&
        (envParam === 'ALL' || r.environment === envParam),
    );
    const idleResourcesCount = resources.filter(
      (r) => r.state === 'idle' || r.state === 'unattached' || r.cpuP95Pct < 4,
    ).length;

    res.json({
      kpis: {
        totalPeriodSpend: totalSpend,
        projectedMonthlySpend,
        avgDailySpend: Number(avgDailySpend.toFixed(2)),
        pendingSavingsMonthly,
        realizedSavingsMonthly,
        potentialAnnualSavings: Number(((pendingSavingsMonthly + realizedSavingsMonthly) * 12).toFixed(2)),
        finopsHealthScore,
        openAnomaliesCount,
        idleResourcesCount,
        totalResourcesCount: resources.length,
        daysWindow: days,
      },
      providerBreakdown: (Object.entries(providerTotals) as Array<[CloudProvider, number]>).map(
        ([provider, cost]) => ({
          provider,
          cost,
          sharePct: totalSpend > 0 ? Number(((cost / totalSpend) * 100).toFixed(1)) : 0,
        }),
      ),
      categoryBreakdown: [...categoryTotals.entries()]
        .map(([category, cost]) => ({
          category,
          cost,
          sharePct: totalSpend > 0 ? Number(((cost / totalSpend) * 100).toFixed(1)) : 0,
        }))
        .sort((a, b) => b.cost - a.cost),
      environmentBreakdown: [...envTotals.entries()].map(([environment, cost]) => ({
        environment,
        cost,
        sharePct: totalSpend > 0 ? Number(((cost / totalSpend) * 100).toFixed(1)) : 0,
      })),
      topServices: [...serviceTotals.values()].sort((a, b) => b.cost - a.cost).slice(0, 8),
      dailySeries,
      recentAnomalies: anomalies.slice(0, 5),
      topRecommendations: recommendations
        .filter((r) => r.status === 'pending')
        .sort((a, b) => b.monthlySavings - a.monthlySavings)
        .slice(0, 5),
    });
  });

  app.get('/api/resources', (req, res) => {
    const provider = String(req.query.provider ?? 'ALL');
    const env = String(req.query.env ?? 'ALL');
    const state = String(req.query.state ?? 'ALL');
    const q = String(req.query.q ?? '').trim().toLowerCase();

    const resources = listResources(db).filter((r) => {
      if (provider !== 'ALL' && r.provider !== provider) return false;
      if (env !== 'ALL' && r.environment !== env) return false;
      if (state !== 'ALL' && r.state !== state) return false;
      if (
        q &&
        !`${r.name} ${r.sku} ${r.resourceType} ${r.team} ${r.region}`.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    res.json({ resources });
  });

  app.get('/api/recommendations', (req, res) => {
    const provider = String(req.query.provider ?? 'ALL');
    const status = String(req.query.status ?? 'ALL');
    const type = String(req.query.type ?? 'ALL');

    let items = db
      .prepare('SELECT * FROM recommendations ORDER BY monthlySavings DESC')
      .all() as unknown as Recommendation[];

    items = items.filter((item) => {
      if (provider !== 'ALL' && item.provider !== provider) return false;
      if (status !== 'ALL' && item.status !== status) return false;
      if (type !== 'ALL' && item.type !== type) return false;
      return true;
    });

    res.json({ recommendations: items });
  });

  app.patch('/api/recommendations/:id', (req, res) => {
    const { id } = req.params;
    const { status } = req.body as { status?: Recommendation['status'] };
    if (!status || !['pending', 'applied', 'dismissed'].includes(status)) {
      res.status(400).json({ error: 'Invalid status. Expected pending, applied, or dismissed.' });
      return;
    }

    const existing = db.prepare('SELECT * FROM recommendations WHERE id = ?').get(id) as
      | Recommendation
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Recommendation not found' });
      return;
    }

    const updatedAt = new Date().toISOString();
    db.prepare('UPDATE recommendations SET status = ?, updatedAt = ? WHERE id = ?').run(
      status,
      updatedAt,
      id,
    );

    const updated = db.prepare('SELECT * FROM recommendations WHERE id = ?').get(id);
    res.json({ recommendation: updated });
  });

  app.post('/api/recommendations/analyze', (_req, res) => {
    const resources = listResources(db);
    const current = db.prepare('SELECT id, status FROM recommendations').all() as Array<{
      id: string;
      status: Recommendation['status'];
    }>;
    const statusMap = new Map(current.map((r) => [r.id, r.status]));
    const fresh = analyzeResourcesForRecommendations(resources, statusMap);
    saveRecommendations(db, fresh);
    res.json({ analyzedResources: resources.length, recommendationsCount: fresh.length });
  });

  app.post('/api/simulator/commitments', (req, res) => {
    const body = req.body as Partial<CommitmentSimulationInput>;
    const provider = (body.provider ?? 'ALL') as CloudProvider | 'ALL';
    const termYears = body.termYears === 3 ? 3 : 1;
    const paymentOption = body.paymentOption ?? 'partial_upfront';
    const coveragePct = Number(body.coveragePct ?? 60);

    const resources = listResources(db).filter(
      (r) =>
        (provider === 'ALL' || r.provider === provider) &&
        (r.category === 'Compute' || r.category === 'Kubernetes' || r.category === 'Database') &&
        r.state === 'running',
    );

    const eligibleMonthly = resources.reduce((s, r) => s + r.monthlyCostUsd, 0);
    const result = simulateCommitments(
      { provider, termYears, paymentOption, coveragePct },
      eligibleMonthly,
    );

    res.json({ simulation: result });
  });

  app.get('/api/anomalies', (req, res) => {
    const provider = String(req.query.provider ?? 'ALL');
    const status = String(req.query.status ?? 'ALL');
    let items = db
      .prepare('SELECT * FROM anomalies ORDER BY date DESC, deltaUsd DESC')
      .all() as unknown as AnomalyAlert[];
    items = items.filter(
      (a) =>
        (provider === 'ALL' || a.provider === provider) &&
        (status === 'ALL' || a.status === status),
    );
    res.json({ anomalies: items });
  });

  app.patch('/api/anomalies/:id', (req, res) => {
    const { id } = req.params;
    const { status } = req.body as { status?: AnomalyAlert['status'] };
    if (!status || !['open', 'acknowledged', 'resolved'].includes(status)) {
      res.status(400).json({ error: 'Invalid anomaly status' });
      return;
    }
    const result = db.prepare('UPDATE anomalies SET status = ? WHERE id = ?').run(status, id);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Anomaly not found' });
      return;
    }
    res.json({ anomaly: db.prepare('SELECT * FROM anomalies WHERE id = ?').get(id) });
  });

  app.get('/api/budgets', (_req, res) => {
    const budgets = db.prepare('SELECT * FROM budgets ORDER BY createdAt DESC').all() as unknown as Budget[];
    const dateRows = db
      .prepare('SELECT DISTINCT date FROM daily_costs ORDER BY date DESC LIMIT 30')
      .all() as Array<{ date: string }>;
    const minDate = dateRows.length > 0 ? dateRows[dateRows.length - 1].date : '1970-01-01';

    const spendByProviderRows = db
      .prepare('SELECT provider, SUM(costUsd) as total FROM daily_costs WHERE date >= ? GROUP BY provider')
      .all(minDate) as Array<{ provider: CloudProvider; total: number }>;

    const spendByProvider = new Map(spendByProviderRows.map((r) => [r.provider, r.total]));
    const global30dSpend = spendByProviderRows.reduce((s, r) => s + r.total, 0);

    const enriched = budgets.map((b) => {
      const currentSpendUsd = Number(
        (b.provider === 'ALL' ? global30dSpend : spendByProvider.get(b.provider) ?? 0).toFixed(2),
      );
      const utilizationPct =
        b.monthlyLimitUsd > 0 ? Number(((currentSpendUsd / b.monthlyLimitUsd) * 100).toFixed(1)) : 0;
      const status =
        utilizationPct >= 100
          ? 'exceeded'
          : utilizationPct >= b.warningThresholdPct
            ? 'warning'
            : 'healthy';
      return { ...b, currentSpendUsd, utilizationPct, status };
    });

    res.json({ budgets: enriched });
  });

  app.post('/api/budgets', (req, res) => {
    const { name, provider, team, monthlyLimitUsd, warningThresholdPct, alertEmail } = req.body as Partial<Budget>;
    if (!name || !provider || !monthlyLimitUsd || Number(monthlyLimitUsd) <= 0) {
      res.status(400).json({ error: 'Name, provider, and positive monthlyLimitUsd are required.' });
      return;
    }
    const id = `bgt-${Date.now()}`;
    const createdAt = new Date().toISOString();
    db.prepare(`
      INSERT INTO budgets (id, name, provider, team, monthlyLimitUsd, warningThresholdPct, alertEmail, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      name.trim(),
      provider,
      (team ?? 'Platform').trim(),
      Number(monthlyLimitUsd),
      Number(warningThresholdPct ?? 80),
      (alertEmail ?? 'finops@cloudpulse.io').trim(),
      createdAt,
    );
    res.status(201).json({ budget: db.prepare('SELECT * FROM budgets WHERE id = ?').get(id) });
  });

  app.delete('/api/budgets/:id', (req, res) => {
    const result = db.prepare('DELETE FROM budgets WHERE id = ?').run(req.params.id);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Budget not found' });
      return;
    }
    res.json({ deleted: true });
  });

  app.get('/api/accounts', (_req, res) => {
    const accounts = db.prepare('SELECT * FROM accounts ORDER BY provider, accountName').all();
    res.json({ accounts });
  });

  app.post('/api/accounts/:id/sync', (req, res) => {
    const { id } = req.params;
    const acc = db.prepare('SELECT * FROM accounts WHERE id = ?').get(id) as CloudAccount | undefined;
    if (!acc) {
      res.status(404).json({ error: 'Account not found' });
      return;
    }
    const now = new Date().toISOString();
    db.prepare('UPDATE accounts SET lastSyncAt = ?, status = ? WHERE id = ?').run(now, 'connected', id);
    res.json({ account: db.prepare('SELECT * FROM accounts WHERE id = ?').get(id) });
  });

  app.post('/api/ingest/csv', (req, res) => {
    const { csvText } = req.body as { csvText?: string };
    if (!csvText || !csvText.trim()) {
      res.status(400).json({ error: 'csvText is required' });
      return;
    }

    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) {
      res.status(400).json({ error: 'CSV must include header row and at least one billing row.' });
      return;
    }

    const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
    const idx = {
      date: headers.indexOf('date'),
      provider: headers.indexOf('provider'),
      accountId: headers.indexOf('accountid'),
      serviceName: headers.indexOf('servicename'),
      environment: headers.indexOf('environment'),
      region: headers.indexOf('region'),
      costUsd: headers.indexOf('costusd'),
    };

    if (idx.date === -1 || idx.provider === -1 || idx.serviceName === -1 || idx.costUsd === -1) {
      res.status(400).json({
        error: 'CSV header must include: date, provider, serviceName, costUsd',
      });
      return;
    }

    const insert = db.prepare(`
      INSERT INTO daily_costs (date, provider, accountId, serviceName, category, environment, region, costUsd, usageQuantity, usageUnit)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    let inserted = 0;
    db.exec('BEGIN TRANSACTION;');
    try {
      for (let i = 1; i < lines.length; i++) {
        const cols = lines[i].split(',').map((c) => c.trim());
        const date = cols[idx.date];
        const providerRaw = cols[idx.provider];
        const provider: CloudProvider =
          providerRaw === 'Azure' || providerRaw === 'GCP' ? providerRaw : 'AWS';
        const serviceName = cols[idx.serviceName] || 'Compute';
        const costUsd = Number(cols[idx.costUsd]);
        if (!date || Number.isNaN(costUsd)) continue;

        const accountId =
          idx.accountId >= 0 && cols[idx.accountId]
            ? cols[idx.accountId]
            : `acc-${provider.toLowerCase()}-custom`;
        const envRaw = idx.environment >= 0 ? cols[idx.environment] : 'prod';
        const environment: EnvironmentTag =
          envRaw === 'staging' || envRaw === 'dev' ? envRaw : 'prod';
        const region = idx.region >= 0 && cols[idx.region] ? cols[idx.region] : 'us-east-1';
        const category = normalizeServiceCategory(serviceName);

        insert.run(
          date,
          provider,
          accountId,
          serviceName,
          category,
          environment,
          region,
          Number(costUsd.toFixed(2)),
          Number((costUsd * 2.5).toFixed(1)),
          'Normalized-Units',
        );
        inserted++;
      }
      db.exec('COMMIT;');
    } catch (err) {
      db.exec('ROLLBACK;');
      throw err;
    }

    // Re-run anomaly detection with updated records
    const allCosts = db.prepare('SELECT * FROM daily_costs').all() as unknown as DailyCostRecord[];
    const existingAnom = db.prepare('SELECT id, status FROM anomalies').all() as Array<{
      id: string;
      status: AnomalyAlert['status'];
    }>;
    const anomStatusMap = new Map(existingAnom.map((a) => [a.id, a.status]));
    const detected = detectCostAnomalies(allCosts, anomStatusMap);
    saveAnomalies(db, detected);

    res.json({ insertedRows: inserted, totalAnomaliesDetected: detected.length });
  });

  app.get('/api/export/report', (req, res) => {
    const format = String(req.query.format ?? 'json');
    const recommendations = db
      .prepare('SELECT * FROM recommendations ORDER BY monthlySavings DESC')
      .all() as unknown as Recommendation[];
    const anomalies = db
      .prepare('SELECT * FROM anomalies ORDER BY date DESC')
      .all() as unknown as AnomalyAlert[];

    if (format === 'csv') {
      const header = 'id,provider,category,type,resourceName,currentSku,recommendedSku,monthlySavings,annualSavings,status';
      const rows = recommendations.map((r) =>
        [
          r.id,
          r.provider,
          r.category,
          r.type,
          `"${r.resourceName}"`,
          `"${r.currentSku}"`,
          `"${r.recommendedSku}"`,
          r.monthlySavings,
          r.annualSavings,
          r.status,
        ].join(','),
      );
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="cloudpulse-finops-report.csv"');
      res.send([header, ...rows].join('\n'));
      return;
    }

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename="cloudpulse-finops-report.json"');
    res.json({
      generatedAt: new Date().toISOString(),
      recommendations,
      anomalies,
    });
  });

  // Serve built frontend in production when dist exists
  const distDir = path.resolve(process.cwd(), 'dist');
  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) {
        next();
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  return app;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename);
if (isMain) {
  const port = Number(process.env.PORT ?? 4000);
  const app = createApp();
  app.listen(port, () => {
    console.log(`CloudPulse FinOps API running on http://localhost:${port}`);
  });
}
