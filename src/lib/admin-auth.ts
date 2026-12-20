import crypto from 'node:crypto';
import { cookies } from 'next/headers';

export const ADMIN_COOKIE_NAME = 'ft_admin_session';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function getExpectedUsername(): string {
  return process.env.ADMIN_USERNAME?.trim() || 'admin';
}

function getExpectedPassword(): string | null {
  const pw = process.env.ADMIN_PASSWORD?.trim();
  return pw || null;
}

function getSigningSecret(): string | null {
  const secret = process.env.ADMIN_SESSION_SECRET?.trim() || process.env.ADMIN_PASSWORD?.trim();
  return secret || null;
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function isAdminConfigured(): boolean {
  return Boolean(getExpectedPassword());
}

export function verifyAdminCredentials(username: string, password: string): boolean {
  const expectedPassword = getExpectedPassword();
  if (!expectedPassword) return false;
  const expectedUsername = getExpectedUsername();
  return safeEqual(username.trim(), expectedUsername) && safeEqual(password, expectedPassword);
}

export function createSessionToken(username: string): string {
  const secret = getSigningSecret();
  if (!secret) {
    throw new Error('ADMIN_SESSION_SECRET or ADMIN_PASSWORD is not configured');
  }
  const exp = Date.now() + SESSION_TTL_MS;
  const payload = Buffer.from(JSON.stringify({ u: username, exp })).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string | undefined | null): boolean {
  if (!token) return false;
  const secret = getSigningSecret();
  if (!secret) return false;
  const dot = token.indexOf('.');
  if (dot <= 0) return false;

  const payload = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expectedSig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  if (!safeEqual(sig, expectedSig)) return false;

  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      u?: string;
      exp?: number;
    };
    if (!decoded.exp || decoded.exp < Date.now()) return false;
    return decoded.u === getExpectedUsername();
  } catch {
    return false;
  }
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}
