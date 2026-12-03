import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type http from 'node:http';

const testTmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cg-api-test-'));
process.env.VERCEL = '1';
process.env.TMPDIR = testTmpDir;
process.env.SESSION_SECRET = 'integration-test-session-secret-32-chars';
delete process.env.GEMINI_API_KEY;
delete process.env.GOOGLE_API_KEY;
delete process.env.GOOGLE_GENERATIVE_AI_API_KEY;

describe('Career Guide API Integration', () => {
  let server: http.Server;
  let baseUrl = '';

  before(async () => {
    const { createApiApp } = await import('../server/app.ts');
    const app = createApiApp();
    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        if (addr && typeof addr === 'object') {
          baseUrl = `http://127.0.0.1:${addr.port}`;
        }
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    fs.rmSync(testTmpDir, { recursive: true, force: true });
  });

  it('returns health status on GET /api/health', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    const body = (await res.json()) as { status: string; app: string };
    assert.equal(res.status, 200);
    assert.equal(body.status, 'ok');
    assert.equal(body.app, 'Career Guide');
  });

  it('rejects unauthenticated access to protected endpoints', async () => {
    for (const endpoint of ['/api/workspace', '/api/dashboard', '/api/profile', '/api/skills']) {
      const res = await fetch(`${baseUrl}${endpoint}`);
      assert.equal(res.status, 401, `${endpoint} should require authentication`);
    }
  });

  it('supports demo student sign-in and single-request workspace loading', async () => {
    const loginRes = await fetch(`${baseUrl}/api/auth/demo-login`, {
      method: 'POST',
      headers: { 'X-Requested-With': 'CareerGuide' },
    });
    assert.equal(loginRes.status, 200);
    const loginData = (await loginRes.json()) as { token: string; user: { email: string; role: string } };
    assert.ok(loginData.token);
    assert.equal(loginData.user.email, 'aarav.kulkarni@demo.edu');

    const wsRes = await fetch(`${baseUrl}/api/workspace`, {
      headers: { Authorization: `Bearer ${loginData.token}` },
    });
    assert.equal(wsRes.status, 200);
    const wsData = (await wsRes.json()) as {
      profile: { onboardingCompleted: boolean; knownSkills: string[] } | null;
      projects: unknown[];
      resources: unknown[];
      hackathons: unknown[];
      opportunities: unknown[];
    };
    assert.ok(wsData.profile);
    assert.equal(wsData.profile.onboardingCompleted, true);
    assert.ok(wsData.projects.length > 0);
    assert.ok(wsData.resources.length > 0);
    assert.ok(wsData.hackathons.length > 0);
    assert.ok(wsData.opportunities.length > 0);
  });

  it('validates registration, enforces row isolation, sanitizes URLs, and cleans up account', async () => {
    // 1. Invalid email & weak password validation
    const badEmailRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'CareerGuide' },
      body: JSON.stringify({ fullName: 'Test Student', email: 'not-an-email', password: 'Password123!' }),
    });
    assert.equal(badEmailRes.status, 400);

    const weakPassRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'CareerGuide' },
      body: JSON.stringify({ fullName: 'Test Student', email: 'valid@example.edu', password: 'short' }),
    });
    assert.equal(weakPassRes.status, 400);

    // 2. Valid registration
    const email = `student_${Date.now()}@example.edu`;
    const regRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'CareerGuide' },
      body: JSON.stringify({ fullName: 'Priya Nair', email, password: 'Password123!' }),
    });
    assert.equal(regRes.status, 201);
    const regData = (await regRes.json()) as { token: string; user: { id: number; email: string } };
    assert.ok(regData.token);

    // 3. Cross-user isolation: new student starts with 0 skills & incomplete onboarding
    const wsRes = await fetch(`${baseUrl}/api/workspace`, {
      headers: { Authorization: `Bearer ${regData.token}` },
    });
    assert.equal(wsRes.status, 200);
    const wsData = (await wsRes.json()) as {
      profile: { onboardingCompleted: boolean };
      skills: unknown[];
    };
    assert.equal(wsData.profile.onboardingCompleted, false);
    assert.equal(wsData.skills.length, 0);

    // 4. Reject javascript: URI in skill evidence URL, accept https://
    const xssSkillRes = await fetch(`${baseUrl}/api/skills`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${regData.token}`,
        'X-Requested-With': 'CareerGuide',
      },
      body: JSON.stringify({
        skillName: 'SQL',
        category: 'Technical',
        status: 'learning',
        evidenceUrl: 'javascript:alert(1)',
      }),
    });
    assert.equal(xssSkillRes.status, 400);

    const validSkillRes = await fetch(`${baseUrl}/api/skills`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${regData.token}`,
        'X-Requested-With': 'CareerGuide',
      },
      body: JSON.stringify({
        skillName: 'SQL',
        category: 'Technical',
        status: 'practised',
        evidenceUrl: 'https://github.com/example/sql-practice',
      }),
    });
    assert.equal(validSkillRes.status, 201);

    // 5. Student cannot access admin routes
    const adminRes = await fetch(`${baseUrl}/api/admin/overview`, {
      headers: { Authorization: `Bearer ${regData.token}` },
    });
    assert.equal(adminRes.status, 403);

    // 6. Password reset suppresses preview code in production/Vercel mode
    const resetReq = await fetch(`${baseUrl}/api/auth/request-reset`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'CareerGuide' },
      body: JSON.stringify({ email }),
    });
    assert.equal(resetReq.status, 200);
    const resetBody = (await resetReq.json()) as Record<string, unknown>;
    assert.equal('previewResetCode' in resetBody, false);

    // 7. Missing GEMINI_API_KEY returns clean 503 without exposing secret names
    const aiRes = await fetch(`${baseUrl}/api/careers/discover`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${regData.token}`, 'X-Requested-With': 'CareerGuide' },
    });
    assert.equal(aiRes.status, 503);
    const aiBody = (await aiRes.json()) as { error: string };
    assert.equal(aiBody.error.includes('GEMINI_API_KEY'), false);

    // 8. Account deletion cleans up and clears cookie
    const delRes = await fetch(`${baseUrl}/api/account`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${regData.token}`, 'X-Requested-With': 'CareerGuide' },
    });
    assert.equal(delRes.status, 200);
    assert.ok((delRes.headers.get('set-cookie') || '').includes('Max-Age=0'));
  });
});
