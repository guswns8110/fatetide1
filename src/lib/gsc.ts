import crypto from 'node:crypto';
import type { AnalyticsRange } from './analytics';

export interface GscQueryRow {
  query: string;
  clicks: number;
  impressions: number;
  ctr: number; // 0..100 percentage
  position: number;
}

export type GscStatus =
  | 'connected'
  | 'oauth_ready'
  | 'not_configured'
  | 'invalid_key_type'
  | 'error';

export interface GscSummary {
  configured: boolean;
  status: GscStatus;
  siteUrl: string;
  startDate: string;
  endDate: string;
  totalClicks: number;
  totalImpressions: number;
  avgCtr: number; // 0..100 percentage
  avgPosition: number;
  queries: GscQueryRow[];
  errorMessage?: string;
  fetchedAt: string;
}

interface ServiceAccountCreds {
  clientEmail: string;
  privateKey: string;
}

type CredLoadResult =
  | { kind: 'ok'; creds: ServiceAccountCreds }
  | { kind: 'not_configured' }
  | { kind: 'invalid_key_type'; message: string }
  | { kind: 'error'; message: string };

export const GSC_SCOPE = 'https://www.googleapis.com/auth/webmasters.readonly';
const OAUTH_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const TOKEN_TTL_MS = 50 * 60 * 1000;
const SUCCESS_CACHE_MS = 10 * 60 * 1000;
const ERROR_CACHE_MS = 60 * 1000;

declare global {
  // eslint-disable-next-line no-var
  var __fatetideGscTokenCache: { key: string; token: string; expiresAt: number } | undefined;
  // eslint-disable-next-line no-var
  var __fatetideGscResultCache: Map<string, { data: GscSummary; expiresAt: number }> | undefined;
}

function getResultCache() {
  if (!globalThis.__fatetideGscResultCache) {
    globalThis.__fatetideGscResultCache = new Map();
  }
  return globalThis.__fatetideGscResultCache;
}

export function clearGscCaches(): void {
  globalThis.__fatetideGscTokenCache = undefined;
  globalThis.__fatetideGscResultCache?.clear();
}

export function getGscOAuthConfig(): { clientId: string; clientSecret: string } | null {
  const clientId = process.env.GSC_OAUTH_CLIENT_ID?.trim();
  const clientSecret = process.env.GSC_OAUTH_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) return null;
  return { clientId, clientSecret };
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function formatUtcDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function getDateWindow(range: AnalyticsRange): { startDate: string; endDate: string } {
  const days = range === '90d' ? 90 : range === '30d' ? 28 : 7;
  const end = new Date();
  const start = new Date(end.getTime() - (days - 1) * 24 * 60 * 60 * 1000);
  return {
    startDate: formatUtcDate(start),
    endDate: formatUtcDate(end),
  };
}

function getSiteCandidates(): string[] {
  const configured = process.env.GSC_SITE_URL?.trim();
  if (configured) return [configured];
  return ['sc-domain:fatetide.fun', 'https://fatetide.fun/'];
}

function loadServiceAccountCredentials(): CredLoadResult {
  const rawJson = process.env.GSC_SERVICE_ACCOUNT_JSON?.trim();
  if (rawJson) {
    if (/^(AQ\.|AIza)/i.test(rawJson)) {
      return {
        kind: 'invalid_key_type',
        message:
          '입력된 값이 Google 일반 API 키 형식(AQ. / AIza)입니다. Search Console API는 Google OAuth 2.0 연결 또는 서비스 계정 JSON 키만 사용할 수 있습니다.',
      };
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(rawJson);
    } catch {
      try {
        const decoded = Buffer.from(rawJson, 'base64').toString('utf8');
        parsed = JSON.parse(decoded);
      } catch {
        return {
          kind: 'error',
          message:
            'GSC_SERVICE_ACCOUNT_JSON 환경변수를 JSON으로 읽지 못했습니다. 서비스 계정 JSON 전체 또는 Base64 인코딩 값을 확인해 주세요.',
        };
      }
    }

    if (
      parsed &&
      typeof parsed === 'object' &&
      'client_email' in parsed &&
      'private_key' in parsed &&
      typeof (parsed as { client_email: unknown }).client_email === 'string' &&
      typeof (parsed as { private_key: unknown }).private_key === 'string'
    ) {
      const clientEmail = (parsed as { client_email: string }).client_email.trim();
      const privateKey = (parsed as { private_key: string }).private_key.replace(/\\n/g, '\n').trim();
      if (clientEmail && privateKey) {
        return { kind: 'ok', creds: { clientEmail, privateKey } };
      }
    }

    return {
      kind: 'error',
      message: '서비스 계정 JSON 안에 client_email 또는 private_key 필드가 비어 있습니다.',
    };
  }

  const email = process.env.GSC_CLIENT_EMAIL?.trim();
  const privateKey = process.env.GSC_PRIVATE_KEY?.trim();
  if (email || privateKey) {
    if (!email || !privateKey) {
      return {
        kind: 'error',
        message: 'GSC_CLIENT_EMAIL과 GSC_PRIVATE_KEY 환경변수를 모두 설정해야 합니다.',
      };
    }
    return {
      kind: 'ok',
      creds: {
        clientEmail: email,
        privateKey: privateKey.replace(/\\n/g, '\n'),
      },
    };
  }

  return { kind: 'not_configured' };
}

async function getOAuthAccessToken(
  clientId: string,
  clientSecret: string,
  refreshToken: string
): Promise<string> {
  const cacheKey = `oauth:${clientId}:${refreshToken.slice(-8)}`;
  const now = Date.now();
  const cached = globalThis.__fatetideGscTokenCache;
  if (cached && cached.key === cacheKey && cached.expiresAt > now) {
    return cached.token;
  }

  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    refresh_token: refreshToken,
    grant_type: 'refresh_token',
  });

  const res = await fetch(OAUTH_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
    cache: 'no-store',
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Google OAuth 토큰 갱신 실패 (HTTP ${res.status}): ${text.slice(0, 180)}`);
  }

  const data = (await res.json()) as { access_token?: string };
  if (!data.access_token) {
    throw new Error('Google OAuth 응답에 access_token이 없습니다.');
  }

  globalThis.__fatetideGscTokenCache = {
    key: cacheKey,
    token: data.access_token,
    expiresAt: now + TOKEN_TTL_MS,
  };

  return data.access_token;
}

async function getServiceAccountAccessToken(creds: ServiceAccountCreds): Promise<string> {
  const cacheKey = `sa:${creds.clientEmail}`;
  const now = Date.now();
  const cached = globalThis.__fatetideGscTokenCache;
  if (cached && cached.key === cacheKey && cached.expiresAt > now) {
    return cached.token;
  }

  const iat = Math.floor(now / 1000);
  const exp = iat + 3600;
  const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = base64UrlEncode(
    JSON.stringify({
      iss: creds.clientEmail,
      scope: GSC_SCOPE,
      aud: OAUTH_TOKEN_URL,
      iat,
      exp,
    })
  );

  const signingInput = `${header}.${claim}`;
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(signingInput);
  signer.end();
  const signature = base64UrlEncode(signer.sign(creds.privateKey));
  const assertion = `${signingInput}.${signature}`;

  const body = new URLSearchParams({
    grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
    assertion,
  });

  const res = await fetch(OAUTH_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
    cache: 'no-store',
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Google 서비스 계정 토큰 발급 실패 (HTTP ${res.status}): ${text.slice(0, 180)}`);
  }

  const data = (await res.json()) as { access_token?: string };
  if (!data.access_token) {
    throw new Error('Google OAuth 응답에 access_token이 없습니다.');
  }

  globalThis.__fatetideGscTokenCache = {
    key: cacheKey,
    token: data.access_token,
    expiresAt: now + TOKEN_TTL_MS,
  };

  return data.access_token;
}

function emptySummary(
  status: GscStatus,
  siteUrl: string,
  startDate: string,
  endDate: string,
  errorMessage?: string
): GscSummary {
  return {
    configured: status === 'connected',
    status,
    siteUrl,
    startDate,
    endDate,
    totalClicks: 0,
    totalImpressions: 0,
    avgCtr: 0,
    avgPosition: 0,
    queries: [],
    errorMessage,
    fetchedAt: new Date().toISOString(),
  };
}

interface SearchAnalyticsApiResponse {
  rows?: Array<{
    keys?: string[];
    clicks?: number;
    impressions?: number;
    ctr?: number;
    position?: number;
  }>;
}

export async function getGscSummary(range: AnalyticsRange): Promise<GscSummary> {
  const { startDate, endDate } = getDateWindow(range);
  const candidates = getSiteCandidates();
  const primarySite = candidates[0] ?? 'sc-domain:fatetide.fun';

  // Priority 1: User OAuth 2.0 credentials
  const oauth = getGscOAuthConfig();
  const refreshToken = process.env.GSC_OAUTH_REFRESH_TOKEN?.trim();

  let tokenLoader: (() => Promise<string>) | null = null;
  let cacheId = '';
  let authLabel = '';

  if (oauth) {
    if (!refreshToken) {
      return emptySummary('oauth_ready', primarySite, startDate, endDate);
    }
    cacheId = `oauth:${oauth.clientId}:${refreshToken.slice(-8)}`;
    authLabel = '연결된 Google 계정';
    tokenLoader = () => getOAuthAccessToken(oauth.clientId, oauth.clientSecret, refreshToken);
  } else {
    // Priority 2: Service Account JSON credentials
    const credResult = loadServiceAccountCredentials();
    if (credResult.kind === 'not_configured') {
      return emptySummary('not_configured', primarySite, startDate, endDate);
    }
    if (credResult.kind === 'invalid_key_type') {
      return emptySummary('invalid_key_type', primarySite, startDate, endDate, credResult.message);
    }
    if (credResult.kind === 'error') {
      return emptySummary('error', primarySite, startDate, endDate, credResult.message);
    }
    cacheId = `sa:${credResult.creds.clientEmail}`;
    authLabel = `서비스 계정(${credResult.creds.clientEmail})`;
    tokenLoader = () => getServiceAccountAccessToken(credResult.creds);
  }

  const cacheKey = `${range}:${primarySite}:${cacheId}`;
  const cache = getResultCache();
  const hit = cache.get(cacheKey);
  if (hit && hit.expiresAt > Date.now()) {
    return hit.data;
  }

  let token: string;
  try {
    token = await tokenLoader();
  } catch (err) {
    const summary = emptySummary(
      'error',
      primarySite,
      startDate,
      endDate,
      err instanceof Error ? err.message : 'Google 인증 처리 중 오류가 발생했습니다.'
    );
    cache.set(cacheKey, { data: summary, expiresAt: Date.now() + ERROR_CACHE_MS });
    return summary;
  }

  let lastError = 'Search Console 속성 데이터를 가져오지 못했습니다.';
  for (const siteUrl of candidates) {
    try {
      const endpoint = `https://searchconsole.googleapis.com/webmasters/v3/sites/${encodeURIComponent(
        siteUrl
      )}/searchAnalytics/query`;
      const reqHeaders = {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      };
      const [totRes, res] = await Promise.all([
        fetch(endpoint, {
          method: 'POST',
          headers: reqHeaders,
          body: JSON.stringify({ startDate, endDate, dataState: 'all' }),
          cache: 'no-store',
        }),
        fetch(endpoint, {
          method: 'POST',
          headers: reqHeaders,
          body: JSON.stringify({
            startDate,
            endDate,
            dimensions: ['query'],
            rowLimit: 20,
            dataState: 'all',
          }),
          cache: 'no-store',
        }),
      ]);

      if (res.status === 403 || res.status === 404) {
        lastError =
          res.status === 403
            ? `Search Console에서 ${authLabel}에 '${siteUrl}' 열람 권한이 없습니다.`
            : `Search Console에 '${siteUrl}' 속성이 등록되어 있지 않습니다.`;
        continue;
      }

      if (!res.ok) {
        const text = await res.text().catch(() => '');
        lastError = `Search Console API 오류 (HTTP ${res.status}): ${text.slice(0, 180)}`;
        break;
      }

      const totPayload = totRes.ok
        ? ((await totRes.json().catch(() => ({}))) as SearchAnalyticsApiResponse)
        : {};
      const totRow = totPayload.rows?.[0];
      const payload = (await res.json()) as SearchAnalyticsApiResponse;
      const rows = payload.rows ?? [];

      const queries: GscQueryRow[] = rows.map((row) => ({
        query: row.keys?.[0] ?? '',
        clicks: Number(row.clicks ?? 0),
        impressions: Number(row.impressions ?? 0),
        ctr: Math.round(Number(row.ctr ?? 0) * 1000) / 10,
        position: Math.round(Number(row.position ?? 0) * 10) / 10,
      }));

      const qClicks = queries.reduce((sum, r) => sum + r.clicks, 0);
      const qImpressions = queries.reduce((sum, r) => sum + r.impressions, 0);
      const totalClicks = totRow ? Number(totRow.clicks ?? 0) : qClicks;
      const totalImpressions = totRow ? Number(totRow.impressions ?? 0) : qImpressions;
      const avgCtr = totRow
        ? Math.round(Number(totRow.ctr ?? 0) * 1000) / 10
        : totalImpressions > 0
          ? Math.round((totalClicks / totalImpressions) * 1000) / 10
          : 0;
      const weightedPosSum = queries.reduce(
        (sum, r) => sum + r.position * Math.max(1, r.impressions),
        0
      );
      const weightedWeight = queries.reduce((sum, r) => sum + Math.max(1, r.impressions), 0);
      const avgPosition = totRow
        ? Math.round(Number(totRow.position ?? 0) * 10) / 10
        : queries.length > 0
          ? Math.round((weightedPosSum / weightedWeight) * 10) / 10
          : 0;

      const summary: GscSummary = {
        configured: true,
        status: 'connected',
        siteUrl,
        startDate,
        endDate,
        totalClicks,
        totalImpressions,
        avgCtr,
        avgPosition,
        queries,
        fetchedAt: new Date().toISOString(),
      };
      cache.set(cacheKey, { data: summary, expiresAt: Date.now() + SUCCESS_CACHE_MS });
      return summary;
    } catch (err) {
      lastError =
        err instanceof Error ? err.message : 'Search Console API 호출 중 네트워크 오류가 발생했습니다.';
      break;
    }
  }

  const errorSummary = emptySummary('error', primarySite, startDate, endDate, lastError);
  cache.set(cacheKey, { data: errorSummary, expiresAt: Date.now() + ERROR_CACHE_MS });
  return errorSummary;
}
