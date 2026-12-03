import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const testTmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cg-auth-test-'));
process.env.VERCEL = '1';
process.env.TMPDIR = testTmpDir;
process.env.SESSION_SECRET = 'unit-test-session-secret-at-least-32-chars';

describe('Authentication & Session Security', () => {
  let hashPassword: typeof import('../server/auth.ts').hashPassword;
  let verifyPassword: typeof import('../server/auth.ts').verifyPassword;
  let signSessionToken: typeof import('../server/auth.ts').signSessionToken;
  let verifySessionToken: typeof import('../server/auth.ts').verifySessionToken;
  let seedDatabase: typeof import('../server/seed.ts').seedDatabase;

  before(async () => {
    const authMod = await import('../server/auth.ts');
    const seedMod = await import('../server/seed.ts');
    hashPassword = authMod.hashPassword;
    verifyPassword = authMod.verifyPassword;
    signSessionToken = authMod.signSessionToken;
    verifySessionToken = authMod.verifySessionToken;
    seedDatabase = seedMod.seedDatabase;
    seedDatabase();
  });

  after(() => {
    fs.rmSync(testTmpDir, { recursive: true, force: true });
  });

  it('hashes passwords with unique salts and verifies correctly', () => {
    const h1 = hashPassword('StudentPass123!');
    const h2 = hashPassword('StudentPass123!');

    assert.notEqual(h1, h2);
    assert.ok(h1.includes(':'));
    assert.equal(verifyPassword('StudentPass123!', h1), true);
    assert.equal(verifyPassword('WrongPassword!', h1), false);
    assert.equal(verifyPassword('StudentPass123!', 'malformed-hash'), false);
    assert.equal(verifyPassword('!serverless-session-hydrated!', '!serverless-session-hydrated!'), false);
  });

  it('signs and verifies valid HMAC session tokens with user metadata', () => {
    const token = signSessionToken(42, 'student@example.edu', 'student', 'Ananya Sharma');
    const payload = verifySessionToken(token);

    assert.ok(payload);
    assert.equal(payload.userId, 42);
    assert.equal(payload.email, 'student@example.edu');
    assert.equal(payload.role, 'student');
    assert.equal(payload.fullName, 'Ananya Sharma');
    assert.ok(payload.exp > Date.now());
  });

  it('rejects tampered or malformed session tokens', () => {
    const token = signSessionToken(1, 'aarav.kulkarni@demo.edu', 'student', 'Aarav Kulkarni');
    const [encoded, sig] = token.split('.');
    const flippedSig = sig.slice(0, -1) + (sig.endsWith('a') ? 'b' : 'a');

    assert.equal(verifySessionToken(`${encoded}.${flippedSig}`), null);
    assert.equal(verifySessionToken('not-a-valid-token'), null);
    assert.equal(verifySessionToken(''), null);

    // Tampered payload
    const fakePayload = Buffer.from(
      JSON.stringify({ userId: 1, email: 'aarav.kulkarni@demo.edu', role: 'admin', exp: Date.now() + 60000 })
    ).toString('base64url');
    assert.equal(verifySessionToken(`${fakePayload}.${sig}`), null);
  });

  it('rejects expired session tokens', () => {
    const expiredPayload = Buffer.from(
      JSON.stringify({ userId: 1, email: 'aarav.kulkarni@demo.edu', role: 'student', exp: Date.now() - 1000 })
    ).toString('base64url');
    const sig = crypto
      .createHmac('sha256', process.env.SESSION_SECRET!)
      .update(expiredPayload)
      .digest('base64url');

    assert.equal(verifySessionToken(`${expiredPayload}.${sig}`), null);
  });
});
