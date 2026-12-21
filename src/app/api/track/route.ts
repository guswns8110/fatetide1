import { NextRequest, NextResponse } from 'next/server';
import {
  extractSearchKeyword,
  isBotUserAgent,
  mapCountryToKorean,
  normalizeReferrer,
  parseUserAgent,
  recordAnalyticsEvent,
} from '@/lib/analytics';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  const ua = request.headers.get('user-agent') || '';
  if (isBotUserAgent(ua)) {
    return new NextResponse(null, { status: 204 });
  }

  let body: {
    path?: string;
    search?: string;
    title?: string;
    referrer?: string;
    visitorId?: string;
    sessionId?: string;
    isNewVisitor?: boolean;
    isEntry?: boolean;
  };

  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const pagePath = typeof body.path === 'string' ? body.path.slice(0, 200) : '/';
  if (pagePath.startsWith('/admin') || pagePath.startsWith('/api')) {
    return new NextResponse(null, { status: 204 });
  }

  const pageTitle =
    typeof body.title === 'string' && body.title.trim()
      ? body.title.trim().slice(0, 120)
      : pagePath;
  if (/^404\b|this page could not be found/i.test(pageTitle)) {
    return new NextResponse(null, { status: 204 });
  }

  const { browser, os, device } = parseUserAgent(ua);
  const country = mapCountryToKorean(request.headers.get('x-vercel-ip-country'));
  const rawReferrer = typeof body.referrer === 'string' ? body.referrer : '';
  const rawSearch = typeof body.search === 'string' ? body.search.slice(0, 500) : '';
  const referrer = normalizeReferrer(rawReferrer);
  const { keyword: searchKeyword, source: keywordSource } = extractSearchKeyword(
    pagePath,
    rawSearch,
    rawReferrer
  );

  try {
    await recordAnalyticsEvent({
      ts: Date.now(),
      path: pagePath,
      pageTitle,
      referrer,
      country,
      browser,
      os,
      device,
      visitorId:
        typeof body.visitorId === 'string' && body.visitorId.trim()
          ? body.visitorId.trim().slice(0, 64)
          : 'anon',
      sessionId:
        typeof body.sessionId === 'string' && body.sessionId.trim()
          ? body.sessionId.trim().slice(0, 64)
          : 'sess-anon',
      isNewVisitor: Boolean(body.isNewVisitor),
      isEntry: Boolean(body.isEntry),
      searchKeyword,
      keywordSource,
    });
  } catch {
    // Analytics failure should never block client UX
  }

  return NextResponse.json({ ok: true });
}
