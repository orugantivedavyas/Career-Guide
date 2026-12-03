import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { db } from './db.ts';
import type { UserRole } from '../src/types.ts';

const SESSION_COOKIE_NAME = 'cg_session';
export { SESSION_COOKIE_NAME };

let cachedSessionSecret: string | null = null;
let warnedMissingVercelSecret = false;

function getSessionSecret(): string {
  const envSecret = process.env.SESSION_SECRET?.trim() || process.env.AUTH_SECRET?.trim();
  if (envSecret && envSecret.length >= 16) {
    return envSecret;
  }
  if (process.env.VERCEL && !warnedMissingVercelSecret) {
    warnedMissingVercelSecret = true;
    console.warn(
      'Career Guide: SESSION_SECRET is not set. Multi-container Vercel deployments should define SESSION_SECRET in Environment Variables.'
    );
  }
  if (cachedSessionSecret) {
    return cachedSessionSecret;
  }
  try {
    const existing = db
      .prepare("SELECT value FROM admin_config WHERE key = 'session_secret'")
      .get() as { value: string } | undefined;
    if (existing?.value && existing.value.length >= 32) {
      cachedSessionSecret = existing.value;
      return cachedSessionSecret;
    }
    const generated = crypto.randomBytes(32).toString('hex');
    db.prepare(
      "INSERT OR IGNORE INTO admin_config (key, value) VALUES ('session_secret', ?)"
    ).run(generated);
    const stored = db
      .prepare("SELECT value FROM admin_config WHERE key = 'session_secret'")
      .get() as { value: string } | undefined;
    cachedSessionSecret = stored?.value || generated;
    return cachedSessionSecret;
  } catch {
    cachedSessionSecret = crypto.randomBytes(32).toString('hex');
    return cachedSessionSecret;
  }
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  try {
    const keyBuf = Buffer.from(keyHex, 'hex');
    const derived = crypto.scryptSync(password, salt, 64);
    if (keyBuf.length !== derived.length) return false;
    return crypto.timingSafeEqual(keyBuf, derived);
  } catch {
    return false;
  }
}

export interface SessionPayload {
  userId: number;
  email: string;
  fullName?: string;
  role: UserRole;
  exp: number;
}

export function signSessionToken(
  userId: number,
  email: string,
  role: UserRole,
  fullName?: string
): string {
  const payload: SessionPayload = {
    userId,
    email,
    ...(fullName ? { fullName } : {}),
    role,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string): SessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;
  try {
    const expectedSig = crypto
      .createHmac('sha256', getSessionSecret())
      .update(encoded)
      .digest('base64url');
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
    if (!payload.userId || !payload.exp || Date.now() > payload.exp) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

function isHttpsRequest(req: Request): boolean {
  return req.secure || req.headers['x-forwarded-proto'] === 'https';
}

export function setSessionCookie(req: Request, res: Response, token: string): void {
  const isHttps = isHttpsRequest(req);
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'HttpOnly',
    'Path=/',
    `Max-Age=${7 * 24 * 60 * 60}`,
    isHttps ? 'SameSite=None' : 'SameSite=Lax',
  ];
  if (isHttps) {
    parts.push('Secure', 'Partitioned');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

export function clearSessionCookie(req: Request, res: Response): void {
  const isHttps = isHttpsRequest(req);
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'HttpOnly',
    'Path=/',
    'Max-Age=0',
    isHttps ? 'SameSite=None' : 'SameSite=Lax',
  ];
  if (isHttps) {
    parts.push('Secure', 'Partitioned');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function parseCookieToken(req: Request): string | null {
  const raw = req.headers.cookie;
  if (!raw) return null;
  for (const part of raw.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key === SESSION_COOKIE_NAME) {
      return decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return null;
}

function verifySameOriginOrCustomHeader(req: Request): boolean {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method.toUpperCase())) return true;
  if (req.headers['x-requested-with'] === 'CareerGuide') return true;
  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] as string | undefined) || req.headers.host;
  if (origin && host) {
    try {
      return new URL(origin).host === host;
    } catch {
      return false;
    }
  }
  return false;
}

export interface AuthenticatedRequest extends Request {
  authUser?: {
    id: number;
    email: string;
    fullName: string;
    role: UserRole;
  };
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  const bearerToken =
    authHeader && authHeader.startsWith('Bearer ')
      ? authHeader.slice('Bearer '.length).trim()
      : null;
  const cookieToken = parseCookieToken(req);

  if (!bearerToken && !cookieToken) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }

  let payload: SessionPayload | null = bearerToken ? verifySessionToken(bearerToken) : null;
  let usedCookie = false;

  if (!payload && cookieToken) {
    payload = verifySessionToken(cookieToken);
    usedCookie = Boolean(payload);
  }

  if (usedCookie && !verifySameOriginOrCustomHeader(req)) {
    res.status(403).json({ error: 'Cross-origin state mutation rejected.' });
    return;
  }

  if (!payload) {
    if (cookieToken) {
      clearSessionCookie(req, res);
    }
    res.status(401).json({ error: 'Your session is invalid or expired. Please sign in again.' });
    return;
  }

  let row = db
    .prepare('SELECT id, email, full_name, role FROM users WHERE id = ?')
    .get(payload.userId) as { id: number; email: string; full_name: string; role: UserRole } | undefined;

  if (
    process.env.VERCEL &&
    payload.role === 'student' &&
    payload.userId > 1 &&
    payload.email &&
    (!row || row.email !== payload.email)
  ) {
    const byEmail = db
      .prepare('SELECT id, email, full_name, role FROM users WHERE email = ?')
      .get(payload.email) as { id: number; email: string; full_name: string; role: UserRole } | undefined;

    if (byEmail && byEmail.role === 'student') {
      row = byEmail;
    } else if (!byEmail) {
      const safeName = (payload.fullName || payload.email.split('@')[0] || 'Student').slice(0, 100);
      try {
        if (!row) {
          db.prepare(
            "INSERT INTO users (id, email, full_name, password_hash, role) VALUES (?, ?, ?, '!serverless-session-hydrated!', 'student')"
          ).run(payload.userId, payload.email, safeName);
        } else {
          db.prepare(
            "INSERT INTO users (email, full_name, password_hash, role) VALUES (?, ?, '!serverless-session-hydrated!', 'student')"
          ).run(payload.email, safeName);
        }
        row = db
          .prepare('SELECT id, email, full_name, role FROM users WHERE email = ?')
          .get(payload.email) as { id: number; email: string; full_name: string; role: UserRole } | undefined;
      } catch {
        row = db
          .prepare('SELECT id, email, full_name, role FROM users WHERE email = ?')
          .get(payload.email) as { id: number; email: string; full_name: string; role: UserRole } | undefined;
      }
    }

    if (row) {
      db.prepare('INSERT OR IGNORE INTO student_profiles (user_id) VALUES (?)').run(row.id);
      db.prepare('INSERT OR IGNORE INTO notification_preferences (user_id) VALUES (?)').run(row.id);
    }
  }

  if (!row) {
    if (cookieToken) {
      clearSessionCookie(req, res);
    }
    res.status(401).json({ error: 'Your session is invalid or expired. Please sign in again.' });
    return;
  }

  req.authUser = {
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    role: row.role,
  };
  next();
}

export function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  requireAuth(req, res, () => {
    if (!req.authUser || req.authUser.role !== 'admin') {
      res.status(403).json({ error: 'Administrator access required.' });
      return;
    }
    next();
  });
}

const rateBuckets = new Map<string, { count: number; resetAt: number }>();

export function createRateLimiter(maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const key = `${req.ip || 'local'}:${req.path}`;
    const now = Date.now();
    const existing = rateBuckets.get(key);
    if (!existing || now > existing.resetAt) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }
    if (existing.count >= maxRequests) {
      res.status(429).json({ error: 'Too many requests. Please wait a moment and try again.' });
      return;
    }
    existing.count += 1;
    next();
  };
}
