import fs from 'node:fs';
import path from 'node:path';
import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { clearGscCaches, getGscOAuthConfig } from '@/lib/gsc';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function resolveOrigin(request: NextRequest): string {
  const proto = request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim();
  const host = request.headers.get('x-forwarded-host')?.split(',')[0]?.trim();
  if (proto && host) return `${proto}://${host}`;
  return request.nextUrl.origin;
}

function upsertEnvLocalVar(key: string, value: string): void {
  const envPath = path.resolve(process.cwd(), '.env.local');
  const lines = fs.existsSync(envPath)
    ? fs.readFileSync(envPath, 'utf8').split(/\r?\n/)
    : [];
  const prefix = `${key}=`;
  let updated = false;
  const nextLines = lines.map((line) => {
    if (line.startsWith(prefix)) {
      updated = true;
      return `${key}=${value}`;
    }
    return line;
  });
  if (!updated) {
    if (nextLines.length > 0 && nextLines[nextLines.length - 1] === '') {
      nextLines[nextLines.length - 1] = `${key}=${value}`;
    } else {
      nextLines.push(`${key}=${value}`);
    }
  }
  fs.writeFileSync(envPath, `${nextLines.join('\n')}\n`, 'utf8');
}

export async function GET(request: NextRequest) {
  const origin = resolveOrigin(request);
  const redirectWith = (flag: string) => {
    const res = NextResponse.redirect(new URL(`/admin?gsc=${flag}`, origin));
    res.cookies.delete('ft_gsc_oauth_state');
    return res;
  };

  const authed = await isAdminAuthenticated();
  if (!authed) {
    console.error('[gsc-oauth] callback rejected: not authenticated');
    return NextResponse.redirect(new URL('/admin', origin));
  }

  const errorParam = request.nextUrl.searchParams.get('error');
  if (errorParam) {
    console.error('[gsc-oauth] Google denied consent:', errorParam);
    return redirectWith('denied');
  }

  const code = request.nextUrl.searchParams.get('code');
  const state = request.nextUrl.searchParams.get('state');
  const savedState = request.cookies.get('ft_gsc_oauth_state')?.value;

  if (!code || !state || !savedState || state !== savedState) {
    console.error('[gsc-oauth] invalid state or missing code', {
      hasCode: Boolean(code),
      hasState: Boolean(state),
      hasSavedState: Boolean(savedState),
      stateMatches: Boolean(state && savedState && state === savedState),
    });
    return redirectWith('invalid_state');
  }

  const config = getGscOAuthConfig();
  if (!config) {
    console.error('[gsc-oauth] missing oauth client configuration');
    return redirectWith('missing_config');
  }

  if (process.env.VERCEL) {
    console.error('[gsc-oauth] callback invoked on Vercel read-only runtime');
    return redirectWith('local_required');
  }

  const redirectUri = `${origin}/api/admin/gsc/oauth/callback`;
  const tokenBody = new URLSearchParams({
    code,
    client_id: config.clientId,
    client_secret: config.clientSecret,
    redirect_uri: redirectUri,
    grant_type: 'authorization_code',
  });

  try {
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: tokenBody.toString(),
      cache: 'no-store',
    });
    if (!tokenRes.ok) {
      console.error('[gsc-oauth] token exchange failed with HTTP', tokenRes.status);
      return redirectWith('token_error');
    }

    const data = (await tokenRes.json()) as { refresh_token?: string };
    const refreshToken = data.refresh_token?.trim();
    if (!refreshToken) {
      console.error('[gsc-oauth] token exchange succeeded but no refresh_token returned');
      return redirectWith('no_refresh_token');
    }

    upsertEnvLocalVar('GSC_OAUTH_REFRESH_TOKEN', refreshToken);
    process.env.GSC_OAUTH_REFRESH_TOKEN = refreshToken;
    clearGscCaches();

    return redirectWith('connected');
  } catch (err) {
    console.error('[gsc-oauth] callback exception:', err instanceof Error ? err.message : 'unknown');
    return redirectWith('token_error');
  }
}
