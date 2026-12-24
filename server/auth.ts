import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { getDb, dbExec, dbExecNoResult } from './db.ts';

const SESSION_TTL_MS = 1000 * 60 * 60 * 24; // 24 hours
const RATE_WINDOW_MS = 1000 * 60 * 15; // 15 minutes
const MAX_FAILED_ATTEMPTS = 15;

interface AdminCredRow {
  id: number;
  username: string;
  password_salt: string;
  password_hash: string;
}

interface SessionRow {
  token_hash: string;
  username: string;
  expires_at: number;
}

const failedAttemptsByIp = new Map<string, { count: number; resetAt: number }>();

function hashSha256(value: string): Buffer {
  return crypto.createHash('sha256').update(value, 'utf8').digest();
}

function timingSafeStringEqual(a: string, b: string): boolean {
  return crypto.timingSafeEqual(hashSha256(a), hashSha256(b));
}

function hashPasswordScrypt(password: string, saltHex: string): string {
  return crypto.scryptSync(password, saltHex, 64).toString('hex');
}

function verifyPasswordScrypt(password: string, saltHex: string, expectedHex: string): boolean {
  const derived = Buffer.from(hashPasswordScrypt(password, saltHex), 'hex');
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function getEnvAdminConfig(): { username: string; password: string } | null {
  const password = (process.env.ADMIN_PASSWORD || '').trim();
  if (!password) return null;
  const username = (process.env.ADMIN_USERNAME || 'admin').trim() || 'admin';
  return { username, password };
}

async function getStoredAdminRow(): Promise<AdminCredRow | null> {
  const rows = await dbExec(`
    SELECT id, username, password_salt, password_hash FROM admin_credentials WHERE id = 1
  `);
  if (!rows.rows || rows.rows.length === 0) return null;
  return rows.rows[0] as unknown as AdminCredRow;
}

export function checkLoginRateLimit(ip: string): { allowed: boolean; retryAfterSec?: number } {
  const now = Date.now();
  const entry = failedAttemptsByIp.get(ip);
  if (!entry || entry.resetAt <= now) {
    failedAttemptsByIp.delete(ip);
    return { allowed: true };
  }
  if (entry.count >= MAX_FAILED_ATTEMPTS) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
    };
  }
  return { allowed: true };
}

export function recordFailedLogin(ip: string): void {
  const now = Date.now();
  const entry = failedAttemptsByIp.get(ip);
  if (!entry || entry.resetAt <= now) {
    failedAttemptsByIp.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

export function clearFailedLogins(ip: string): void {
  failedAttemptsByIp.delete(ip);
}

export function getAdminAuthStatus(): {
  configured: boolean;
  mode: 'env' | 'database' | 'unclaimed';
  usernameHint?: string;
} {
  const envCfg = getEnvAdminConfig();
  if (envCfg) {
    return { configured: true, mode: 'env', usernameHint: envCfg.username };
  }
  // Note: getStoredAdminRow is async; this function returns sync for compatibility
  // The actual check happens in the route handler
  return { configured: false, mode: 'unclaimed' };
}

async function issueSession(username: string): Promise<{ token: string; username: string; expiresAt: number }> {
  const now = Date.now();
  // Clean up expired sessions opportunistically
  await dbExecNoResult('DELETE FROM admin_sessions WHERE expires_at <= ?', [now]);

  const token = crypto.randomBytes(32).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(token, 'utf8').digest('hex');
  const expiresAt = now + SESSION_TTL_MS;

  await dbExecNoResult(
    'INSERT INTO admin_sessions (token_hash, username, expires_at) VALUES (?, ?, ?)',
    [tokenHash, username, expiresAt]
  );

  return { token, username, expiresAt };
}

export async function claimInitialAdmin(
  usernameRaw: string,
  passwordRaw: string
): Promise<{ ok: true; session: { token: string; username: string; expiresAt: number } } | { ok: false; status: number; error: string }> {
  if (getEnvAdminConfig()) {
    return {
      ok: false,
      status: 409,
      error: 'Admin credentials are already configured via environment secrets.',
    };
  }

  const username = usernameRaw.trim();
  if (!/^[a-zA-Z0-9._-]{3,40}$/.test(username)) {
    return {
      ok: false,
      status: 400,
      error: 'Username must be 3–40 characters using letters, numbers, dots, hyphens, or underscores.',
    };
  }

  if (typeof passwordRaw !== 'string' || passwordRaw.length < 8 || passwordRaw.length > 128) {
    return {
      ok: false,
      status: 400,
      error: 'Password must be between 8 and 128 characters.',
    };
  }

  const saltHex = crypto.randomBytes(16).toString('hex');
  const hashHex = hashPasswordScrypt(passwordRaw, saltHex);

  try {
    await dbExecNoResult(
      'INSERT INTO admin_credentials (id, username, password_salt, password_hash) VALUES (1, ?, ?, ?)',
      [username, saltHex, hashHex]
    );
  } catch {
    return {
      ok: false,
      status: 409,
      error: 'Admin credentials have already been claimed. Please sign in.',
    };
  }

  return { ok: true, session: await issueSession(username) };
}

export async function authenticateAdmin(
  usernameRaw: string,
  passwordRaw: string
): Promise<{ ok: true; session: { token: string; username: string; expiresAt: number } } | { ok: false; status: number; error: string }> {
  const username = (usernameRaw || '').trim();
  if (!username || typeof passwordRaw !== 'string' || !passwordRaw) {
    return { ok: false, status: 400, error: 'Username and password are required.' };
  }

  // Configured process.env credentials always take precedence over claimed DB fallback
  const envCfg = getEnvAdminConfig();
  if (envCfg) {
    const userOk = timingSafeStringEqual(username, envCfg.username);
    const passOk = timingSafeStringEqual(passwordRaw, envCfg.password);
    if (!userOk || !passOk) {
      return { ok: false, status: 401, error: 'Invalid admin credentials.' };
    }
    return { ok: true, session: await issueSession(envCfg.username) };
  }

  const stored = await getStoredAdminRow();
  if (!stored) {
    return {
      ok: false,
      status: 403,
      error: 'No admin account has been set up yet. Complete first-run setup first.',
    };
  }

  const userOk = timingSafeStringEqual(username, stored.username);
  const passOk = verifyPasswordScrypt(passwordRaw, stored.password_salt, stored.password_hash);
  if (!userOk || !passOk) {
    return { ok: false, status: 401, error: 'Invalid admin credentials.' };
  }

  return { ok: true, session: await issueSession(stored.username) };
}

export function extractBearerToken(authHeader?: string): string | null {
  if (!authHeader || typeof authHeader !== 'string') return null;
  const match = /^Bearer\s+([a-fA-F0-9]{64})$/.exec(authHeader.trim());
  return match ? match[1] : null;
}

export async function verifySessionFromHeader(authHeader?: string): Promise<{ username: string; expiresAt: number } | null> {
  const token = extractBearerToken(authHeader);
  if (!token) return null;

  const tokenHash = crypto.createHash('sha256').update(token, 'utf8').digest('hex');
  const rows = await dbExec('SELECT token_hash, username, expires_at FROM admin_sessions WHERE token_hash = ?', [tokenHash]);

  if (!rows.rows || rows.rows.length === 0) return null;
  const row = rows.rows[0] as unknown as SessionRow;

  if (row.expires_at <= Date.now()) {
    await dbExecNoResult('DELETE FROM admin_sessions WHERE token_hash = ?', [tokenHash]);
    return null;
  }

  return { username: row.username, expiresAt: row.expires_at };
}

export async function revokeSessionFromHeader(authHeader?: string): Promise<void> {
  const token = extractBearerToken(authHeader);
  if (!token) return;
  const tokenHash = crypto.createHash('sha256').update(token, 'utf8').digest('hex');
  await dbExecNoResult('DELETE FROM admin_sessions WHERE token_hash = ?', [tokenHash]);
}

export interface AuthenticatedRequest extends Request {
  adminUser?: string;
}

export function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  // Note: This is sync because Express middleware must be sync
  // We need to handle this differently - use async wrapper
  verifySessionFromHeader(req.header('authorization'))
    .then((session) => {
      if (!session) {
        res.status(401).json({ error: 'Admin authentication required.' });
        return;
      }
      req.adminUser = session.username;
      next();
    })
    .catch(() => {
      res.status(500).json({ error: 'Authentication check failed.' });
    });
}