import assert from 'node:assert/strict';
import test from 'node:test';
import { hashPassword, verifyPassword } from '../auth.ts';
import { createApp } from '../index.ts';

test('hashPassword and verifyPassword validate scrypt hashes safely', () => {
  const hash = hashPassword('super-secret-99');
  assert.ok(hash.includes(':'));
  assert.equal(verifyPassword('super-secret-99', hash), true);
  assert.equal(verifyPassword('wrong-password', hash), false);
});

test('REST API end-to-end authentication and FinOps endpoints', async () => {
  const sentEmails: Array<{ toEmail: string; code: string }> = [];
  const app = createApp(':memory:', {
    sendResetEmail: async (payload) => {
      sentEmails.push({ toEmail: payload.toEmail, code: payload.code });
    },
  });
  const server = await new Promise<import('node:http').Server>((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });

  try {
    const addr = server.address();
    assert.ok(addr && typeof addr === 'object');
    const baseUrl = `http://127.0.0.1:${addr.port}`;

    // 1. Public health check
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const health = (await healthRes.json()) as { status: string };
    assert.equal(health.status, 'ok');

    // 2. Unauthenticated dashboard request is rejected with 401
    const unauthDash = await fetch(`${baseUrl}/api/dashboard`);
    assert.equal(unauthDash.status, 401);

    // 3. Login with seeded demo user (by email and by name)
    const demoLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'prakash@cloudpulse.io', password: 'admin123' }),
    });
    assert.equal(demoLoginRes.status, 200);
    const demoAuth = (await demoLoginRes.json()) as { user: { email: string }; token: string };
    assert.equal(demoAuth.user.email, 'prakash@cloudpulse.io');
    assert.ok(demoAuth.token.length > 20);

    const nameLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'Prakash Maravi', password: 'admin123' }),
    });
    assert.equal(nameLoginRes.status, 200);

    // 4. Register a new user & verify duplicate prevention
    const regRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Kapil Baghel',
        email: 'kapil@cloudpulse.io',
        password: 'password123',
        role: 'Cloud Architect',
      }),
    });
    assert.equal(regRes.status, 201);
    const regData = (await regRes.json()) as { user: { name: string }; token: string };
    assert.equal(regData.user.name, 'Kapil Baghel');

    const dupRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Kapil Baghel',
        email: 'kapil@cloudpulse.io',
        password: 'password123',
      }),
    });
    assert.equal(dupRes.status, 409);

    const authHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${regData.token}`,
    };

    // 5. Verify /api/auth/me
    const meRes = await fetch(`${baseUrl}/api/auth/me`, { headers: authHeaders });
    assert.equal(meRes.status, 200);

    // 6. Authenticated Dashboard
    const dashRes = await fetch(`${baseUrl}/api/dashboard?provider=ALL&env=ALL&days=30`, {
      headers: authHeaders,
    });
    assert.equal(dashRes.status, 200);
    const dash = (await dashRes.json()) as {
      kpis: { totalPeriodSpend: number; finopsHealthScore: number; openAnomaliesCount: number };
      providerBreakdown: Array<{ provider: string; cost: number }>;
      dailySeries: Array<{ date: string; total: number }>;
    };
    assert.ok(dash.kpis.totalPeriodSpend > 0);
    assert.equal(dash.providerBreakdown.length, 3);
    assert.equal(dash.dailySeries.length, 30);

    // 7. Resources
    const resList = await fetch(`${baseUrl}/api/resources?provider=AWS&env=ALL&state=ALL&q=`, {
      headers: authHeaders,
    });
    assert.equal(resList.status, 200);
    const resData = (await resList.json()) as { resources: Array<{ provider: string }> };
    assert.ok(resData.resources.length > 0);
    assert.ok(resData.resources.every((r) => r.provider === 'AWS'));

    // 8. Recommendations + Apply mutation
    const recRes = await fetch(`${baseUrl}/api/recommendations?provider=ALL&status=pending&type=ALL`, {
      headers: authHeaders,
    });
    const recData = (await recRes.json()) as { recommendations: Array<{ id: string; status: string }> };
    assert.ok(recData.recommendations.length > 0);
    const firstId = recData.recommendations[0].id;

    const patchRes = await fetch(`${baseUrl}/api/recommendations/${firstId}`, {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify({ status: 'applied' }),
    });
    assert.equal(patchRes.status, 200);
    const patched = (await patchRes.json()) as { recommendation: { status: string } };
    assert.equal(patched.recommendation.status, 'applied');

    // 9. Commitment Simulator
    const simRes = await fetch(`${baseUrl}/api/simulator/commitments`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        provider: 'ALL',
        termYears: 3,
        paymentOption: 'partial_upfront',
        coveragePct: 70,
      }),
    });
    assert.equal(simRes.status, 200);
    const sim = (await simRes.json()) as { simulation: { annualNetSavings: number } };
    assert.ok(sim.simulation.annualNetSavings > 0);

    // 10. Budgets Create & Delete
    const createBudgetRes = await fetch(`${baseUrl}/api/budgets`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        name: 'Test Budget',
        provider: 'GCP',
        team: 'ML',
        monthlyLimitUsd: 15000,
        warningThresholdPct: 80,
        alertEmail: 'test@cloudpulse.io',
      }),
    });
    assert.equal(createBudgetRes.status, 201);
    const createdBudget = (await createBudgetRes.json()) as { budget: { id: string } };

    const delBudgetRes = await fetch(`${baseUrl}/api/budgets/${createdBudget.budget.id}`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    assert.equal(delBudgetRes.status, 200);

    // 11. CSV Ingestion
    const csvRes = await fetch(`${baseUrl}/api/ingest/csv`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        csvText: 'date,provider,serviceName,costUsd\n2026-12-13,AWS,Amazon EC2,512.40',
      }),
    });
    assert.equal(csvRes.status, 200);
    const csvOut = (await csvRes.json()) as { insertedRows: number };
    assert.equal(csvOut.insertedRows, 1);

    // 12. Logout invalidates token
    const logoutRes = await fetch(`${baseUrl}/api/auth/logout`, {
      method: 'POST',
      headers: authHeaders,
    });
    assert.equal(logoutRes.status, 200);

    const afterLogoutMe = await fetch(`${baseUrl}/api/auth/me`, { headers: authHeaders });
    assert.equal(afterLogoutMe.status, 401);

    // 13. Forgot & Reset Password flow
    const unknownResetRes = await fetch(`${baseUrl}/api/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: 'nobody@cloudpulse.io' }),
    });
    assert.equal(unknownResetRes.status, 404);

    const forgotRes = await fetch(`${baseUrl}/api/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: 'Kapil Baghel' }),
    });
    assert.equal(forgotRes.status, 200);
    const forgotData = (await forgotRes.json()) as {
      sent: boolean;
      maskedEmail: string;
      resetCode?: string;
    };
    assert.equal(forgotData.sent, true);
    assert.equal(forgotData.resetCode, undefined);
    assert.ok(forgotData.maskedEmail.includes('***@'));
    assert.equal(sentEmails.length, 1);
    assert.equal(sentEmails[0].toEmail, 'kapil@cloudpulse.io');
    assert.equal(sentEmails[0].code.length, 6);

    const badCodeRes = await fetch(`${baseUrl}/api/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: 'kapil@cloudpulse.io', code: '000000', newPassword: 'newpass99' }),
    });
    assert.equal(badCodeRes.status, 400);

    const resetRes = await fetch(`${baseUrl}/api/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        identifier: 'kapil@cloudpulse.io',
        code: sentEmails[0].code,
        newPassword: 'newpass99',
      }),
    });
    assert.equal(resetRes.status, 200);

    const oldPassLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'kapil@cloudpulse.io', password: 'password123' }),
    });
    assert.equal(oldPassLogin.status, 401);

    const newPassLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'kapil@cloudpulse.io', password: 'newpass99' }),
    });
    assert.equal(newPassLogin.status, 200);

    // 14. Static SPA fallback from dist/
    const htmlRes = await fetch(`${baseUrl}/`);
    assert.equal(htmlRes.status, 200);
    const htmlText = await htmlRes.text();
    assert.ok(htmlText.includes('id="root"'));
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
