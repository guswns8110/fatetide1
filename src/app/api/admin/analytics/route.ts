import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { getAnalyticsSummary, normalizeRange } from '@/lib/analytics';
import { getDashboardStats, getRecentAllArticles, getSitemapEntries } from '@/lib/db';
import { getGscSummary } from '@/lib/gsc';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: '로그인이 필요합니다.' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const range = normalizeRange(searchParams.get('range'));
  const [analytics, gsc] = await Promise.all([
    getAnalyticsSummary(range),
    getGscSummary(range),
  ]);
  const stats = getDashboardStats();
  const sitemapEntries = getSitemapEntries();
  const sitemapTotal =
    8 +
    sitemapEntries.articles.length +
    sitemapEntries.games.length +
    sitemapEntries.shows.length +
    sitemapEntries.genres.length +
    sitemapEntries.networks.length +
    sitemapEntries.codeGames.length +
    sitemapEntries.episodes.length +
    sitemapEntries.deals.length;

  const articles = getRecentAllArticles(30).map((a) => ({
    id: a.id,
    slug: a.slug,
    title: a.title,
    publishedAt: a.published_at.slice(0, 10),
    articleType: a.article_type,
    isOriginal: a.is_original_editorial === 1,
    status: a.status,
    qualityScore: a.quality_score,
    qualityNotes: a.quality_notes,
  }));

  return NextResponse.json({
    analytics,
    gsc,
    contentStats: {
      totalGames: stats.totalGames,
      totalShows: stats.totalShows,
      publishedArticles: stats.publishedArticles,
      heldArticles: stats.heldArticles,
      activeDeals: stats.activeDeals,
      activeCodes: stats.activeCodes,
      upcomingEvents: stats.upcomingEvents,
      sitemapPages: sitemapTotal,
      lastBuildAt: stats.lastRunAt,
    },
    articles,
  });
}
