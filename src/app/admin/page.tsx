import type { Metadata } from 'next';
import { AdminDashboardClient } from '@/components/AdminDashboardClient';
import { AdminLoginForm } from '@/components/AdminLoginForm';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { getAnalyticsSummary } from '@/lib/analytics';
import { getDashboardStats, getRecentAllArticles, getSitemapEntries } from '@/lib/db';
import { getGscSummary } from '@/lib/gsc';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: '관리자 | FateTide',
  robots: { index: false, follow: false },
};

interface AdminPageProps {
  searchParams: Promise<{ gsc?: string }>;
}

export default async function AdminPage({ searchParams }: AdminPageProps) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return <AdminLoginForm />;
  }

  const { gsc: gscNotice } = await searchParams;

  const [analytics, gsc] = await Promise.all([
    getAnalyticsSummary('24h'),
    getGscSummary('24h'),
  ]);
  const stats = getDashboardStats();
  const sitemapEntries = getSitemapEntries();
  const sitemapPages =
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

  return (
    <AdminDashboardClient
      initialAnalytics={analytics}
      initialGsc={gsc}
      initialGscNotice={gscNotice ?? null}
      initialContentStats={{
        totalGames: stats.totalGames,
        totalShows: stats.totalShows,
        publishedArticles: stats.publishedArticles,
        heldArticles: stats.heldArticles,
        activeDeals: stats.activeDeals,
        activeCodes: stats.activeCodes,
        upcomingEvents: stats.upcomingEvents,
        sitemapPages,
        lastBuildAt: stats.lastRunAt,
      }}
      initialArticles={articles}
    />
  );
}
