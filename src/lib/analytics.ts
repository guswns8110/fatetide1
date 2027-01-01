import { getDb, isReadOnlyRuntime } from './db';

export type AnalyticsRange = '1h' | '6h' | '24h' | '7d' | '30d' | '90d';
export type StorageMode = 'upstash-redis' | 'sqlite-local' | 'vercel-memory';
export type KeywordSource = '' | 'site-search' | 'inbound';

export interface AnalyticsEvent {
  ts: number;
  path: string;
  pageTitle: string;
  referrer: string;
  country: string;
  browser: string;
  os: string;
  device: string;
  visitorId: string;
  sessionId: string;
  isNewVisitor: boolean;
  isEntry: boolean;
  searchKeyword?: string;
  keywordSource?: KeywordSource;
}

export interface AnalyticsBucket {
  label: string;
  views: number;
  visitors: number;
}

export interface AnalyticsRankItem {
  label: string;
  sublabel?: string;
  count: number;
  pct: number;
}

export interface KpiMetric {
  value: number;
  deltaPct: number | null;
}

export interface AnalyticsDailyItem {
  date: string;
  views: number;
  visitors: number;
  sessions: number;
  new_visits: number;
  pages_per_session: number;
  new_pct: number;
}

export interface AnalyticsSummary {
  range: AnalyticsRange;
  storageMode: StorageMode;
  activeNow: number;
  buckets: AnalyticsBucket[];
  daily: AnalyticsDailyItem[];
  kpis: {
    views: KpiMetric;
    visitors: KpiMetric;
    sessions: KpiMetric;
    pagesPerSession: KpiMetric;
    bounceRate: KpiMetric;
    newVisitorRate: KpiMetric;
  };
  topPages: AnalyticsRankItem[];
  entryPages: AnalyticsRankItem[];
  countries: AnalyticsRankItem[];
  referrers: AnalyticsRankItem[];
  browsers: AnalyticsRankItem[];
  operatingSystems: AnalyticsRankItem[];
  siteSearchKeywords: AnalyticsRankItem[];
  inboundKeywords: AnalyticsRankItem[];
  recentViews: Array<{
    timeLabel: string;
    path: string;
    pageTitle: string;
    referrer: string;
    countryDevice: string;
    searchKeyword?: string;
    keywordSource?: KeywordSource;
  }>;
}

const REDIS_KEY = 'fatetide:analytics:events';
const MAX_STORED_EVENTS = 20000;
const MEMORY_MAX = 5000;

declare global {
  // eslint-disable-next-line no-var
  var __fatetideAnalyticsBuffer: AnalyticsEvent[] | undefined;
}

function getMemoryBuffer(): AnalyticsEvent[] {
  if (!globalThis.__fatetideAnalyticsBuffer) {
    globalThis.__fatetideAnalyticsBuffer = [];
  }
  return globalThis.__fatetideAnalyticsBuffer;
}

function getUpstashConfig(): { baseUrl: string; token: string } | null {
  const rawUrl =
    process.env.UPSTASH_REDIS_REST_URL?.trim() || process.env.KV_REST_API_URL?.trim() || '';
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN?.trim() || process.env.KV_REST_API_TOKEN?.trim() || '';
  if (!rawUrl || !token) return null;
  return { baseUrl: rawUrl.replace(/\/+$/, ''), token };
}

function hasUpstash(): boolean {
  return Boolean(getUpstashConfig());
}

export function getAnalyticsStorageMode(): StorageMode {
  if (hasUpstash()) return 'upstash-redis';
  if (!isReadOnlyRuntime()) return 'sqlite-local';
  return 'vercel-memory';
}

const BOT_RE =
  /(bot|crawl|spider|slurp|mediapartners|adsbot|google-inspectiontool|googleother|storebot|facebookexternalhit|meta-externalagent|whatsapp|discordbot|telegrambot|twitterbot|applebot|amazonbot|bingpreview|bytespider|petalbot|claudebot|gptbot|oai-searchbot|perplexitybot|semrush|ahrefs|mj12bot|dotbot|yandex|baidu|sogou|360spider|headless|chrome-lighthouse|lighthouse|playwright|puppeteer|selenium|phantomjs|pingdom|uptime|datadog|checkly|betterstack|curl|wget|python|axios|node-fetch|go-http)/i;

export function isBotUserAgent(ua: string): boolean {
  if (!ua || !ua.trim()) return true;
  return BOT_RE.test(ua);
}

export function parseUserAgent(ua: string): { browser: string; os: string; device: string } {
  const s = ua || '';

  let browser = '기타';
  if (/Edg\//i.test(s)) browser = 'Edge';
  else if (/Whale\//i.test(s)) browser = 'Whale';
  else if (/SamsungBrowser\//i.test(s)) browser = 'Samsung Internet';
  else if (/Chrome\/|CriOS\//i.test(s) && !/OPR\//i.test(s)) browser = 'Chrome';
  else if (/Firefox\/|FxiOS\//i.test(s)) browser = 'Firefox';
  else if (/Safari\//i.test(s) && !/Chrome\//i.test(s)) browser = 'Safari';
  else if (/OPR\/|Opera/i.test(s)) browser = 'Opera';

  let os = '기타';
  if (/Windows NT/i.test(s)) os = 'Windows';
  else if (/iPhone|iPad|iPod/i.test(s)) os = 'iOS';
  else if (/Android/i.test(s)) os = 'Android';
  else if (/Mac OS X|Macintosh/i.test(s)) os = 'macOS';
  else if (/Linux/i.test(s)) os = 'Linux';

  let device = 'PC';
  if (/iPad|Tablet/i.test(s)) device = '태블릿';
  else if (/Mobi|Android|iPhone|iPod/i.test(s)) device = '모바일';

  return { browser, os, device };
}

const COUNTRY_NAMES_KO: Record<string, string> = {
  KR: '한국',
  US: '미국',
  GB: '영국',
  JP: '일본',
  CN: '중국',
  TW: '대만',
  HK: '홍콩',
  BR: '브라질',
  DE: '독일',
  FR: '프랑스',
  ES: '스페인',
  IT: '이탈리아',
  NL: '네덜란드',
  SE: '스웨덴',
  PL: '폴란드',
  CA: '캐나다',
  AU: '호주',
  NZ: '뉴질랜드',
  IN: '인도',
  ID: '인도네시아',
  VN: '베트남',
  TH: '태국',
  PH: '필리핀',
  MY: '말레이시아',
  SG: '싱가포르',
  MX: '멕시코',
  AR: '아르헨티나',
  CL: '칠레',
  CO: '콜롬비아',
  RU: '러시아',
  TR: '튀르키예',
  SA: '사우디아라비아',
  AE: '아랍에미리트',
  ZA: '남아프리카',
  TN: '튀니지',
};

export function mapCountryToKorean(code: string | null | undefined): string {
  if (!code) return '로컬/기타';
  const upper = code.trim().toUpperCase();
  if (!upper || upper === 'XX') return '기타';
  return COUNTRY_NAMES_KO[upper] ?? upper;
}

export function normalizeReferrer(rawRef: string): string {
  const trimmed = (rawRef || '').trim();
  if (!trimmed) return '직접 방문';
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    if (!host || host === 'fatetide.fun' || host === 'fatetide1.vercel.app' || host === 'localhost') {
      return '직접 방문';
    }
    if (host.includes('google.')) return 'Google';
    if (host === 't.co' || host.includes('twitter.') || host === 'x.com') return 'X (트위터)';
    if (host.includes('reddit.')) return 'Reddit';
    if (host.includes('bing.')) return 'Bing';
    if (host.includes('naver.')) return '네이버';
    if (host.includes('daum.') || host.includes('kakao.')) return '다음·카카오';
    if (host.includes('youtube.') || host === 'youtu.be') return 'YouTube';
    if (host.includes('facebook.') || host === 'fb.com') return 'Facebook';
    if (host.includes('discord.')) return 'Discord';
    return host;
  } catch {
    return '직접 방문';
  }
}

function cleanKeyword(raw: string | null | undefined): string {
  if (!raw) return '';
  return raw.replace(/\s+/g, ' ').trim().slice(0, 80);
}

const INTERNAL_HOSTS = new Set(['fatetide.fun', 'fatetide1.vercel.app', 'localhost', '127.0.0.1']);

export function extractSearchKeyword(
  pagePath: string,
  rawSearch: string,
  rawReferrer: string
): { keyword: string; source: KeywordSource } {
  const searchInput = (rawSearch || '').trim();
  if (searchInput) {
    try {
      const qs = searchInput.startsWith('?') ? searchInput.slice(1) : searchInput;
      const params = new URLSearchParams(qs);
      if (pagePath === '/search') {
        const q = cleanKeyword(params.get('q'));
        if (q) return { keyword: q, source: 'site-search' };
      } else {
        for (const key of ['utm_term', 'q', 'query', 'keyword', 'search']) {
          const val = cleanKeyword(params.get(key));
          if (val) return { keyword: val, source: 'inbound' };
        }
      }
    } catch {
      // ignore malformed query strings
    }
  }

  const refInput = (rawReferrer || '').trim();
  if (refInput) {
    try {
      const parsed = new URL(refInput);
      const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
      if (host && !INTERNAL_HOSTS.has(host)) {
        for (const key of ['q', 'query', 'p', 'text', 'wd', 'keyword']) {
          const val = cleanKeyword(parsed.searchParams.get(key));
          if (val) return { keyword: val, source: 'inbound' };
        }
      }
    } catch {
      // ignore malformed referrers
    }
  }

  return { keyword: '', source: '' };
}

async function upstashPipeline(commands: Array<Array<string | number>>): Promise<unknown[] | null> {
  const config = getUpstashConfig();
  if (!config) return null;

  try {
    const res = await fetch(`${config.baseUrl}/pipeline`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(commands),
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const data = (await res.json()) as Array<{ result?: unknown }>;
    return data.map((d) => d.result);
  } catch {
    return null;
  }
}

export async function recordAnalyticsEvent(event: AnalyticsEvent): Promise<void> {
  const mode = getAnalyticsStorageMode();

  if (mode === 'upstash-redis') {
    await upstashPipeline([
      ['LPUSH', REDIS_KEY, JSON.stringify(event)],
      ['LTRIM', REDIS_KEY, 0, MAX_STORED_EVENTS - 1],
    ]);
    return;
  }

  if (mode === 'sqlite-local') {
    const db = getDb();
    db.prepare(`
      INSERT INTO analytics_events (
        ts, path, page_title, referrer, country, browser, os, device,
        visitor_id, session_id, is_new_visitor, is_entry, search_keyword, keyword_source
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      event.ts,
      event.path,
      event.pageTitle,
      event.referrer,
      event.country,
      event.browser,
      event.os,
      event.device,
      event.visitorId,
      event.sessionId,
      event.isNewVisitor ? 1 : 0,
      event.isEntry ? 1 : 0,
      event.searchKeyword ?? '',
      event.keywordSource ?? ''
    );
    return;
  }

  const buffer = getMemoryBuffer();
  buffer.unshift(event);
  if (buffer.length > MEMORY_MAX) {
    buffer.length = MEMORY_MAX;
  }
}

async function loadEventsSince(minTs: number): Promise<AnalyticsEvent[]> {
  const mode = getAnalyticsStorageMode();

  if (mode === 'upstash-redis') {
    const res = await upstashPipeline([['LRANGE', REDIS_KEY, 0, MAX_STORED_EVENTS - 1]]);
    const rawList = Array.isArray(res?.[0]) ? (res![0] as string[]) : [];
    const events: AnalyticsEvent[] = [];
    for (const raw of rawList) {
      try {
        const parsed = JSON.parse(raw) as AnalyticsEvent;
        if (parsed && parsed.ts >= minTs) {
          events.push({
            ...parsed,
            searchKeyword: typeof parsed.searchKeyword === 'string' ? parsed.searchKeyword : '',
            keywordSource:
              parsed.keywordSource === 'site-search' || parsed.keywordSource === 'inbound'
                ? parsed.keywordSource
                : '',
          });
        }
      } catch {
        // skip invalid record
      }
    }
    return events;
  }

  if (mode === 'sqlite-local') {
    const db = getDb();
    const rows = db
      .prepare('SELECT * FROM analytics_events WHERE ts >= ? ORDER BY ts DESC LIMIT 10000')
      .all(minTs) as Array<{
      ts: number;
      path: string;
      page_title: string;
      referrer: string;
      country: string;
      browser: string;
      os: string;
      device: string;
      visitor_id: string;
      session_id: string;
      is_new_visitor: number;
      is_entry: number;
      search_keyword?: string;
      keyword_source?: string;
    }>;

    return rows.map((r) => ({
      ts: Number(r.ts),
      path: String(r.path),
      pageTitle: String(r.page_title),
      referrer: String(r.referrer),
      country: String(r.country),
      browser: String(r.browser),
      os: String(r.os),
      device: String(r.device),
      visitorId: String(r.visitor_id),
      sessionId: String(r.session_id),
      isNewVisitor: Number(r.is_new_visitor) === 1,
      isEntry: Number(r.is_entry) === 1,
      searchKeyword: typeof r.search_keyword === 'string' ? r.search_keyword : '',
      keywordSource:
        r.keyword_source === 'site-search' || r.keyword_source === 'inbound'
          ? (r.keyword_source as KeywordSource)
          : '',
    }));
  }

  return getMemoryBuffer().filter((e) => e.ts >= minTs);
}

const RANGE_MS: Record<AnalyticsRange, number> = {
  '1h': 60 * 60 * 1000,
  '6h': 6 * 60 * 60 * 1000,
  '24h': 24 * 60 * 60 * 1000,
  '7d': 7 * 24 * 60 * 60 * 1000,
  '30d': 30 * 24 * 60 * 60 * 1000,
  '90d': 90 * 24 * 60 * 60 * 1000,
};

const RANGE_BUCKETS: Record<AnalyticsRange, number> = {
  '1h': 12,
  '6h': 12,
  '24h': 16,
  '7d': 14,
  '30d': 15,
  '90d': 30,
};

function calcDeltaPct(current: number, previous: number): number | null {
  if (previous <= 0) return current > 0 ? null : 0;
  return Math.round(((current - previous) / previous) * 100);
}

function summarizePeriod(events: AnalyticsEvent[]) {
  const views = events.length;
  const visitorsSet = new Set<string>();
  const sessionsMap = new Map<string, number>();
  const newVisitors = new Set<string>();

  for (const e of events) {
    visitorsSet.add(e.visitorId);
    sessionsMap.set(e.sessionId, (sessionsMap.get(e.sessionId) ?? 0) + 1);
    if (e.isNewVisitor) newVisitors.add(e.visitorId);
  }

  const visitors = visitorsSet.size;
  const sessions = sessionsMap.size;
  const pagesPerSession = sessions > 0 ? Number((views / sessions).toFixed(1)) : 0;
  let bounced = 0;
  for (const count of sessionsMap.values()) {
    if (count === 1) bounced += 1;
  }
  const bounceRate = sessions > 0 ? Math.round((bounced / sessions) * 100) : 0;
  const newVisitorRate = visitors > 0 ? Math.round((newVisitors.size / visitors) * 100) : 0;

  return { views, visitors, sessions, pagesPerSession, bounceRate, newVisitorRate };
}

function rankBy(
  events: AnalyticsEvent[],
  keyFn: (e: AnalyticsEvent) => string,
  sublabelFn?: (e: AnalyticsEvent) => string | undefined,
  limit = 12
): AnalyticsRankItem[] {
  const counts = new Map<string, { count: number; sublabel?: string }>();
  for (const e of events) {
    const k = keyFn(e) || '기타';
    const existing = counts.get(k);
    if (existing) {
      existing.count += 1;
    } else {
      counts.set(k, { count: 1, sublabel: sublabelFn?.(e) });
    }
  }
  const total = events.length || 1;
  return Array.from(counts.entries())
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, limit)
    .map(([label, info]) => ({
      label,
      sublabel: info.sublabel,
      count: info.count,
      pct: Math.round((info.count / total) * 1000) / 10,
    }));
}

function rankKeywords(
  events: AnalyticsEvent[],
  source: KeywordSource,
  sublabelFn: (label: string, sample: AnalyticsEvent) => string | undefined,
  limit = 12
): AnalyticsRankItem[] {
  const filtered = events.filter((e) => e.keywordSource === source && (e.searchKeyword ?? '').trim());
  const counts = new Map<string, { label: string; count: number; sublabel?: string }>();
  for (const e of filtered) {
    const raw = (e.searchKeyword ?? '').trim();
    const key = raw.toLowerCase();
    const existing = counts.get(key);
    if (existing) {
      existing.count += 1;
    } else {
      counts.set(key, { label: raw, count: 1, sublabel: sublabelFn(raw, e) });
    }
  }
  const total = filtered.length || 1;
  return Array.from(counts.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, limit)
    .map((info) => ({
      label: info.label,
      sublabel: info.sublabel,
      count: info.count,
      pct: Math.round((info.count / total) * 1000) / 10,
    }));
}

function formatKstTime(ts: number, includeDate = false): string {
  const d = new Date(ts);
  if (includeDate) {
    return new Intl.DateTimeFormat('ko-KR', {
      timeZone: 'Asia/Seoul',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(d);
  }
  return new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(d);
}

function formatKstShortDate(ts: number): string {
  return new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul',
    month: '2-digit',
    day: '2-digit',
  })
    .format(new Date(ts))
    .replace(/\.$/, '');
}

export function normalizeRange(raw: string | null | undefined): AnalyticsRange {
  if (raw === '1h' || raw === '6h' || raw === '24h' || raw === '7d' || raw === '30d' || raw === '90d') {
    return raw;
  }
  return '24h';
}

function isNotFoundEvent(e: AnalyticsEvent): boolean {
  return /^404\b|this page could not be found/i.test(e.pageTitle || '');
}

export async function getAnalyticsSummary(range: AnalyticsRange): Promise<AnalyticsSummary> {
  const now = Date.now();
  const duration = RANGE_MS[range];
  const currentStart = now - duration;
  const previousStart = currentStart - duration;
  const activeCutoff = now - 30 * 60 * 1000;

  const rawEvents = await loadEventsSince(Math.min(previousStart, activeCutoff, now - 90 * 24 * 60 * 60 * 1000));
  const allEvents = rawEvents.filter((e) => !isNotFoundEvent(e));
  const currentEvents = allEvents.filter((e) => e.ts >= currentStart);
  const previousEvents = allEvents.filter((e) => e.ts >= previousStart && e.ts < currentStart);

  const activeNow = new Set(
    allEvents.filter((e) => e.ts >= activeCutoff).map((e) => e.visitorId)
  ).size;

  const curr = summarizePeriod(currentEvents);
  const prev = summarizePeriod(previousEvents);

  // Build combo chart buckets
  const bucketCount = RANGE_BUCKETS[range];
  const bucketSize = duration / bucketCount;
  const buckets: AnalyticsBucket[] = [];

  for (let i = 0; i < bucketCount; i += 1) {
    const start = currentStart + i * bucketSize;
    const end = start + bucketSize;
    const inBucket = currentEvents.filter((e) => e.ts >= start && (i === bucketCount - 1 ? e.ts <= end : e.ts < end));
    const visitors = new Set(inBucket.map((e) => e.visitorId)).size;
    const label =
      range === '7d' || range === '30d' || range === '90d'
        ? formatKstShortDate(start + bucketSize / 2)
        : formatKstTime(start);
    buckets.push({
      label,
      views: inBucket.length,
      visitors,
    });
  }

  const entryEvents = currentEvents.filter((e) => e.isEntry);
  const entrySource = entryEvents.length > 0 ? entryEvents : currentEvents;

  const recentViews = [...currentEvents]
    .sort((a, b) => b.ts - a.ts)
    .slice(0, 20)
    .map((e) => ({
      timeLabel: formatKstTime(e.ts, true),
      path: e.path,
      pageTitle: e.pageTitle || e.path,
      referrer: e.referrer,
      countryDevice: `${e.country} · ${e.device}`,
      searchKeyword: e.searchKeyword || undefined,
      keywordSource: e.keywordSource || undefined,
    }));

  const siteSearchKeywords = rankKeywords(
    currentEvents,
    'site-search',
    (label) => `/search?q=${encodeURIComponent(label)}`,
    12
  );
  const inboundKeywords = rankKeywords(
    currentEvents,
    'inbound',
    (_label, sample) => sample.referrer,
    12
  );

  const dailyMap = new Map<string, { views: number; visitors: Set<string>; sessions: Set<string>; newVisitors: Set<string> }>();
  const dayFmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' });
  const dailyCutoff = now - 90 * 24 * 60 * 60 * 1000;
  for (const e of allEvents) {
    if (e.ts < dailyCutoff) continue;
    const day = dayFmt.format(new Date(e.ts));
    let bucket = dailyMap.get(day);
    if (!bucket) {
      bucket = { views: 0, visitors: new Set(), sessions: new Set(), newVisitors: new Set() };
      dailyMap.set(day, bucket);
    }
    bucket.views += 1;
    bucket.visitors.add(e.visitorId);
    bucket.sessions.add(e.sessionId);
    if (e.isNewVisitor) bucket.newVisitors.add(e.visitorId);
  }
  const daily: AnalyticsDailyItem[] = Array.from(dailyMap.entries())
    .sort((a, b) => b[0].localeCompare(a[0]))
    .slice(0, 90)
    .map(([date, b]) => {
      const views = b.views;
      const visitors = b.visitors.size;
      const sessions = b.sessions.size;
      const new_visits = b.newVisitors.size;
      return {
        date,
        views,
        visitors,
        sessions,
        new_visits,
        pages_per_session: sessions > 0 ? Number((views / sessions).toFixed(2)) : 0,
        new_pct: visitors > 0 ? Math.round((new_visits / visitors) * 1000) / 10 : 0,
      };
    });

  return {
    range,
    storageMode: getAnalyticsStorageMode(),
    activeNow,
    buckets,
    daily,
    kpis: {
      views: { value: curr.views, deltaPct: calcDeltaPct(curr.views, prev.views) },
      visitors: { value: curr.visitors, deltaPct: calcDeltaPct(curr.visitors, prev.visitors) },
      sessions: { value: curr.sessions, deltaPct: calcDeltaPct(curr.sessions, prev.sessions) },
      pagesPerSession: {
        value: curr.pagesPerSession,
        deltaPct: calcDeltaPct(curr.pagesPerSession, prev.pagesPerSession),
      },
      bounceRate: { value: curr.bounceRate, deltaPct: calcDeltaPct(curr.bounceRate, prev.bounceRate) },
      newVisitorRate: {
        value: curr.newVisitorRate,
        deltaPct: calcDeltaPct(curr.newVisitorRate, prev.newVisitorRate),
      },
    },
    topPages: rankBy(currentEvents, (e) => e.pageTitle || e.path, (e) => e.path, 15),
    entryPages: rankBy(entrySource, (e) => e.pageTitle || e.path, (e) => e.path, 10),
    countries: rankBy(currentEvents, (e) => e.country, undefined, 10),
    referrers: rankBy(currentEvents, (e) => e.referrer, undefined, 10),
    browsers: rankBy(currentEvents, (e) => e.browser, undefined, 8),
    operatingSystems: rankBy(currentEvents, (e) => e.os, undefined, 8),
    siteSearchKeywords,
    inboundKeywords,
    recentViews,
  };
}
