import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ExternalLink, Tag, Users, Zap } from 'lucide-react';
import { ShareButtons } from '@/components/ShareButtons';
import { getArticlesForEntity, getDealsForGame, getGameBySlug } from '@/lib/db';
import { formatNumber, formatPrice, formatUtcDate, getSiteUrl, safeJsonParse, slugify } from '@/lib/slug';

export const dynamic = 'force-dynamic';

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const game = getGameBySlug(slug);
  if (!game) return { title: 'Game Not Found' };

  const siteUrl = getSiteUrl();
  const canonicalUrl = `${siteUrl}/games/${game.slug}`;
  const title = `${game.title} Patch Notes, Live Player Count & PC Deals`;
  const description = `Latest official ${game.title} patch briefings, Steam concurrent player tracker, and verified PC game store discounts.`;
  const ogParams = new URLSearchParams({
    title: game.title,
    badge: 'GAME HUB',
    subtitle: 'Live Players · Patch Archive · PC Deals',
  });
  if (game.cover_image_url) ogParams.set('image', game.cover_image_url);
  const ogUrl = `${siteUrl}/api/og?${ogParams.toString()}`;

  return {
    title,
    description,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      type: 'website',
      url: canonicalUrl,
      title,
      description,
      images: [{ url: ogUrl, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogUrl],
    },
  };
}

export default async function GameHubPage({ params }: PageProps) {
  const { slug } = await params;
  const game = getGameBySlug(slug);
  if (!game) notFound();

  const articles = getArticlesForEntity(game.id, 20);
  const deals = getDealsForGame(game.steam_app_id, 10);
  const genres = safeJsonParse<string[]>(game.genres_json, []);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-10">
      <Link href="/games" className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-white">
        <ArrowLeft className="h-3.5 w-3.5" />
        All Tracked Games
      </Link>

      <section className="card-surface overflow-hidden">
        <div className="grid md:grid-cols-12">
          <div className="md:col-span-5 bg-obsidian-800">
            {game.cover_image_url && (
              <img
                src={game.cover_image_url}
                alt={game.title}
                className="h-full w-full object-cover min-h-[200px]"
              />
            )}
          </div>
          <div className="md:col-span-7 p-6 space-y-4 flex flex-col justify-center">
            <div className="flex flex-wrap gap-1.5">
              {genres.map((g) => (
                <Link
                  key={g}
                  href={`/games/genre/${slugify(g, 40)}`}
                  className="rounded border border-slate-700 bg-obsidian-950 px-2 py-0.5 text-[11px] font-medium text-slate-300 hover:border-pulse-emerald hover:text-pulse-emerald"
                >
                  {g}
                </Link>
              ))}
            </div>
            <h1 className="text-3xl font-extrabold text-white">{game.title}</h1>
            <div className="flex flex-wrap items-center gap-4 text-sm">
              <div className="rounded-xl border border-slate-800 bg-obsidian-950 px-4 py-2.5">
                <p className="text-[11px] text-slate-400">Live Concurrent Players</p>
                <p className="mt-0.5 flex items-center gap-1.5 font-mono text-lg font-bold text-pulse-emerald">
                  <Users className="h-4 w-4" />
                  {formatNumber(game.current_players)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-obsidian-950 px-4 py-2.5">
                <p className="text-[11px] text-slate-400">Published Briefings</p>
                <p className="mt-0.5 font-mono text-lg font-bold text-white">{articles.length}</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              {game.official_url && (
                <a
                  href={game.official_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-fit items-center gap-1.5 rounded-xl bg-pulse-emerald px-4 py-2 text-xs font-bold text-obsidian-950 hover:bg-emerald-400"
                >
                  View on Steam Store
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
              <ShareButtons
                url={`${getSiteUrl()}/games/${game.slug}`}
                title={`${game.title} — Patch Notes, Live Player Count & Deals`}
                compact
              />
            </div>
          </div>
        </div>
      </section>

      {deals.length > 0 && (
        <section className="space-y-4">
          <h2 className="flex items-center gap-2 text-xl font-bold text-white">
            <Tag className="h-5 w-5 text-pulse-amber" />
            Active PC Store Deals
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {deals.map((deal) => (
              <a
                key={deal.deal_id}
                href={deal.deal_url}
                target="_blank"
                rel="noopener noreferrer sponsored"
                className="card-surface card-hover p-4 flex items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-bold text-white">{deal.store_name}</p>
                  <p className="text-xs text-pulse-amber">-{Math.round(deal.savings_pct)}% off</p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-bold text-pulse-emerald">{formatPrice(deal.sale_price)}</p>
                  <p className="text-xs text-slate-500 line-through">{formatPrice(deal.normal_price)}</p>
                </div>
              </a>
            ))}
          </div>
        </section>
      )}

      <section className="space-y-4">
        <h2 className="flex items-center gap-2 text-xl font-bold text-white">
          <Zap className="h-5 w-5 text-pulse-emerald" />
          Verified Patch Notes Archive
        </h2>
        {articles.length === 0 ? (
          <div className="card-surface p-8 text-sm text-slate-400">
            No official patch notes have been generated for {game.title} yet. New updates are checked automatically on each pipeline cycle.
          </div>
        ) : (
          <div className="space-y-3">
            {articles.map((article) => {
              const tldr = safeJsonParse<string[]>(article.tldr_json, []);
              return (
                <Link
                  key={article.id}
                  href={`/patches/${article.slug}`}
                  className="card-surface card-hover block p-5 space-y-2"
                >
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded bg-pulse-emerald px-2 py-0.5 font-bold text-obsidian-950">
                      {article.version_label}
                    </span>
                    <span className="text-slate-400">{formatUtcDate(article.published_at)}</span>
                    <span className="text-emerald-400">Quality {article.quality_score}/100</span>
                  </div>
                  <h3 className="text-base font-bold text-white">{article.title}</h3>
                  {tldr[0] && <p className="text-xs text-slate-400">{tldr[0]}</p>}
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
