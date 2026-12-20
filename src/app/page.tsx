import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  Flame,
  Gamepad2,
  Gift,
  Sparkles,
  Tag,
  Tv2,
  Users,
  Zap,
} from 'lucide-react';
import { CountdownTimer } from '@/components/CountdownTimer';
import { CopyCodeButton } from '@/components/CopyCodeButton';
import {
  getAllActiveRedeemCodes,
  getAllGenres,
  getAllNetworks,
  getDashboardStats,
  getFeaturedEditorials,
  getGames,
  getLatestArticles,
  getUniqueTopDeals,
  getUpcomingEvents,
} from '@/lib/db';
import { formatNumber, formatPrice, formatUtcDate, safeJsonParse } from '@/lib/slug';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  alternates: {
    canonical: '/',
  },
};

export default function HomePage() {
  const stats = getDashboardStats();
  const featuredEditorials = getFeaturedEditorials(3);
  const articles = getLatestArticles(9);
  const events = getUpcomingEvents(8);
  const deals = getUniqueTopDeals(6);
  const topGames = getGames(6);
  const activeCodes = getAllActiveRedeemCodes(6);
  const topGenres = getAllGenres().slice(0, 10);
  const topNetworks = getAllNetworks().slice(0, 10);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-14">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-slate-800/80 bg-gradient-to-br from-obsidian-900 via-obsidian-900 to-obsidian-800 p-6 sm:p-10">
        <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-pulse-emerald/15 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-pulse-cyan/10 blur-3xl pointer-events-none" />

        <div className="relative grid gap-8 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-pulse-emerald/30 bg-pulse-emerald/10 px-3 py-1 text-xs font-semibold text-pulse-emerald">
              <span className="h-2 w-2 rounded-full bg-pulse-emerald animate-pulse" />
              Automated Live Entertainment &amp; Gaming Hub
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-5xl sm:leading-[1.1]">
              Live patch notes, streaming countdowns, and PC deals —{' '}
              <span className="bg-gradient-to-r from-pulse-emerald to-pulse-cyan bg-clip-text text-transparent">
                verified in real time.
              </span>
            </h1>

            <p className="max-w-2xl text-sm sm:text-base text-slate-300 leading-relaxed">
              Every guide and brief on FateTide is grounded in official public APIs (Steam Web API,
              TVmaze, and CheapShark), verified against source timestamps, and linked directly to
              primary announcements.
            </p>

            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/patches"
                className="inline-flex items-center gap-2 rounded-xl bg-pulse-emerald px-5 py-2.5 text-sm font-bold text-obsidian-950 hover:bg-emerald-400 transition-colors"
              >
                <Zap className="h-4 w-4" />
                Latest Patch Briefs
              </Link>
              <Link
                href="/calendar"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-obsidian-950/70 px-5 py-2.5 text-sm font-semibold text-white hover:border-pulse-cyan/60 hover:text-pulse-cyan transition-colors"
              >
                <CalendarClock className="h-4 w-4" />
                Live Drop Calendar
              </Link>
              <Link
                href="/deals"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-obsidian-950/70 px-5 py-2.5 text-sm font-semibold text-white hover:border-pulse-amber/60 hover:text-pulse-amber transition-colors"
              >
                <Tag className="h-4 w-4" />
                PC Game Deals
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-slate-800 bg-obsidian-950/75 p-4">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Zap className="h-4 w-4 text-pulse-emerald" />
                Published Briefs
              </div>
              <p className="mt-2 text-3xl font-extrabold text-white">{stats.publishedArticles}</p>
              <p className="mt-1 text-[11px] text-slate-500">Quality-gated summaries</p>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-obsidian-950/75 p-4">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Tv2 className="h-4 w-4 text-pulse-cyan" />
                Upcoming Drops
              </div>
              <p className="mt-2 text-3xl font-extrabold text-white">{stats.upcomingEvents}</p>
              <p className="mt-1 text-[11px] text-slate-500">TV &amp; OTT episodes</p>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-obsidian-950/75 p-4">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Tag className="h-4 w-4 text-pulse-amber" />
                Active PC Deals
              </div>
              <p className="mt-2 text-3xl font-extrabold text-white">{stats.activeDeals}</p>
              <p className="mt-1 text-[11px] text-slate-500">Live store pricing</p>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-obsidian-950/75 p-4">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Gamepad2 className="h-4 w-4 text-emerald-300" />
                Tracked Titles
              </div>
              <p className="mt-2 text-3xl font-extrabold text-white">
                {stats.totalGames + stats.totalShows}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                {stats.totalGames} games · {stats.totalShows} shows
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Original Guides & Deep Dives */}
      {featuredEditorials.length > 0 && (
        <section className="space-y-5">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="flex items-center gap-2 text-xl sm:text-2xl font-bold text-white">
                <Sparkles className="h-5 w-5 text-violet-400" />
                Featured Original Guides &amp; Deep Dives
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-slate-400">
                Original FateTide long-form analysis with bespoke editorial artwork and practical takeaways.
              </p>
            </div>
            <Link
              href="/patches"
              className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-violet-300 hover:text-violet-200 shrink-0"
            >
              Browse all <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div
            className={`grid gap-5 ${
              featuredEditorials.length === 1
                ? 'grid-cols-1'
                : featuredEditorials.length === 2
                  ? 'md:grid-cols-2'
                  : 'md:grid-cols-2 lg:grid-cols-3'
            }`}
          >
            {featuredEditorials.map((item) => (
              <Link
                key={item.id}
                href={`/patches/${item.slug}`}
                className="card-surface card-hover flex flex-col overflow-hidden group border-violet-500/30"
              >
                <div className="relative aspect-video w-full bg-obsidian-800 overflow-hidden">
                  {item.hero_image_url && (
                    <img
                      src={item.hero_image_url}
                      alt={item.title}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-obsidian-950/90 via-transparent to-transparent" />
                  <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-md bg-gradient-to-r from-violet-500 to-pulse-emerald px-2.5 py-1 text-[11px] font-extrabold text-obsidian-950 shadow">
                    <Sparkles className="h-3 w-3" />
                    ORIGINAL GUIDE
                  </span>
                  <span className="absolute bottom-3 left-3 rounded bg-obsidian-950/85 px-2.5 py-0.5 text-xs font-semibold text-slate-100">
                    {item.entity_title}
                  </span>
                  <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded bg-obsidian-950/85 px-2 py-0.5 text-[11px] text-slate-300">
                    <Clock className="h-3 w-3 text-pulse-cyan" />
                    {item.reading_time_min || 4} min read
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-5 space-y-2">
                  <h3 className="text-base sm:text-lg font-extrabold text-white group-hover:text-pulse-emerald transition-colors line-clamp-2">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-300 line-clamp-2 leading-relaxed">
                    {item.seo_description}
                  </p>
                  <div className="mt-auto pt-3 flex items-center justify-between text-[11px] text-slate-500">
                    <span>{formatUtcDate(item.published_at)}</span>
                    <span className="font-semibold text-violet-300">Read full guide →</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Latest AI-Synthesized Patch Briefs */}
      <section className="space-y-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="flex items-center gap-2 text-xl sm:text-2xl font-bold text-white">
              <Flame className="h-5 w-5 text-pulse-emerald" />
              Latest Patch Notes Briefings
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-slate-400">
              Official Steam announcements distilled into TL;DR takeaways, categorized changes, and FAQs.
            </p>
          </div>
          <Link
            href="/patches"
            className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-pulse-emerald hover:text-emerald-300 shrink-0"
          >
            View all <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {articles.length === 0 ? (
          <div className="card-surface p-8 text-center space-y-3">
            <p className="text-sm text-slate-300">
              No patch briefings have been published yet. Trigger your first automated sync to populate live data.
            </p>
            <Link
              href="/admin"
              className="inline-flex items-center gap-2 rounded-xl bg-pulse-emerald px-4 py-2 text-xs font-bold text-obsidian-950"
            >
              Open Auto-Publish Console
            </Link>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {articles.map((article) => {
              const tldr = safeJsonParse<string[]>(article.tldr_json, []);
              const cardImg =
                article.hero_image_url ||
                article.entity_cover_image_url ||
                `/api/og?title=${encodeURIComponent(article.title)}&badge=${encodeURIComponent(article.entity_title)}`;
              return (
                <Link
                  key={article.id}
                  href={`/patches/${article.slug}`}
                  className="card-surface card-hover flex flex-col overflow-hidden group"
                >
                  <div className="relative h-40 w-full bg-obsidian-800 overflow-hidden">
                    <img
                      src={cardImg}
                      alt={article.title}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-obsidian-950 via-transparent to-transparent" />
                    <span className="absolute left-3 top-3 rounded-md bg-pulse-emerald px-2 py-0.5 text-[11px] font-bold text-obsidian-950">
                      {article.version_label}
                    </span>
                    <span className="absolute bottom-2.5 left-3 rounded bg-obsidian-950/80 px-2 py-0.5 text-[11px] font-semibold text-slate-200">
                      {article.entity_title}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col p-4">
                    <h3 className="text-sm sm:text-base font-bold text-white group-hover:text-pulse-emerald transition-colors line-clamp-2">
                      {article.title}
                    </h3>
                    {tldr[0] && (
                      <p className="mt-2 text-xs text-slate-400 line-clamp-2 leading-relaxed">
                        {tldr[0]}
                      </p>
                    )}

                    <div className="mt-auto pt-4 flex items-center justify-between text-[11px] text-slate-500">
                      <span>{formatUtcDate(article.published_at)}</span>
                      <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Verified {article.quality_score}/100
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* Live OTT & TV Countdowns */}
      <section className="space-y-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="flex items-center gap-2 text-xl sm:text-2xl font-bold text-white">
              <Tv2 className="h-5 w-5 text-pulse-cyan" />
              Upcoming OTT &amp; TV Episode Countdowns
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-slate-400">
              Automatically adjusted to your local browser timezone. Schedule data by TVmaze (CC BY-SA 4.0).
            </p>
          </div>
          <Link
            href="/calendar"
            className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-pulse-cyan hover:text-cyan-300 shrink-0"
          >
            Full calendar <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {events.map((ev) => (
            <Link
              key={ev.id}
              href={`/shows/${ev.entity_slug}`}
              className="card-surface card-hover p-4 flex flex-col gap-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <span className="inline-block rounded bg-slate-800 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-cyan-300">
                    {ev.network_name ?? 'Streaming'}
                  </span>
                  <h3 className="mt-1.5 text-sm font-bold text-white line-clamp-1">
                    {ev.entity_title}
                  </h3>
                  <p className="text-xs text-slate-400 line-clamp-1">
                    {ev.season && ev.episode
                      ? `S${ev.season}E${ev.episode}${ev.episode_title ? ` · ${ev.episode_title}` : ''}`
                      : ev.episode_title ?? 'New Episode'}
                  </p>
                </div>
                {ev.entity_cover_image_url && (
                  <img
                    src={ev.entity_cover_image_url}
                    alt={ev.entity_title}
                    className="h-14 w-10 rounded-md object-cover shrink-0 border border-slate-700/60"
                    loading="lazy"
                  />
                )}
              </div>
              <div className="mt-auto">
                <CountdownTimer releaseAtUtc={ev.release_at_utc} compact />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Top PC Deals + Most Active Tracked Games */}
      <section className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-end justify-between">
            <h2 className="flex items-center gap-2 text-xl font-bold text-white">
              <Tag className="h-5 w-5 text-pulse-amber" />
              Today&apos;s Best PC Game Deals
            </h2>
            <Link
              href="/deals"
              className="inline-flex items-center gap-1 text-xs font-semibold text-pulse-amber hover:text-amber-300"
            >
              Filter all deals <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="card-surface divide-y divide-slate-800/80 overflow-hidden">
            {deals.map((deal) => (
              <div
                key={deal.deal_id}
                className="flex items-center justify-between gap-3 p-3.5 hover:bg-obsidian-850/70 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="shrink-0 rounded-lg bg-pulse-amber px-2 py-1 text-xs font-extrabold text-obsidian-950">
                    -{Math.round(deal.savings_pct)}%
                  </span>
                  <div className="min-w-0">
                    <Link
                      href={`/deals/${deal.game_slug}`}
                      className="block truncate text-sm font-semibold text-white hover:text-pulse-emerald transition-colors"
                    >
                      {deal.game_title}
                    </Link>
                    <p className="text-[11px] text-slate-400">
                      {deal.store_name}
                      {deal.store_count > 1 ? ` · ${deal.store_count} stores` : ''} · Deal rating{' '}
                      {deal.deal_rating.toFixed(1)}/10
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-right">
                    <p className="text-sm font-bold text-pulse-emerald">
                      {formatPrice(deal.sale_price)}
                    </p>
                    <p className="text-[10px] text-slate-500 line-through">
                      {formatPrice(deal.normal_price)}
                    </p>
                  </div>
                  <a
                    href={deal.deal_url}
                    target="_blank"
                    rel="noopener noreferrer sponsored"
                    className="rounded-lg border border-slate-700 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:border-pulse-emerald hover:text-pulse-emerald"
                  >
                    Deal
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-end justify-between">
            <h2 className="flex items-center gap-2 text-xl font-bold text-white">
              <Users className="h-5 w-5 text-pulse-emerald" />
              Most Played Right Now
            </h2>
            <Link
              href="/games"
              className="inline-flex items-center gap-1 text-xs font-semibold text-pulse-emerald hover:text-emerald-300"
            >
              All games <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="card-surface divide-y divide-slate-800/80 overflow-hidden">
            {topGames.map((game, idx) => (
              <Link
                key={game.id}
                href={`/games/${game.slug}`}
                className="flex items-center justify-between gap-3 p-3.5 hover:bg-obsidian-850/70 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-5 text-center font-mono text-xs font-bold text-slate-500">
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white">{game.title}</p>
                    <p className="text-[11px] text-slate-400">
                      {game.patch_count} brief{game.patch_count === 1 ? '' : 's'} tracked
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-mono text-sm font-bold text-emerald-300">
                    {formatNumber(game.current_players)}
                  </p>
                  <p className="text-[10px] text-slate-500">Steam concurrent</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Active Redeem Codes Highlight */}
      {activeCodes.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="flex items-center gap-2 text-xl sm:text-2xl font-bold text-white">
                <Gift className="h-5 w-5 text-pulse-amber" />
                Verified Active Redeem Codes
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-slate-400">
                {stats.activeCodes} working promo codes ready for one-click copy.
              </p>
            </div>
            <Link
              href="/codes"
              className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-pulse-amber hover:text-amber-300 shrink-0"
            >
              All codes <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {activeCodes.map((c) => (
              <div key={c.id} className="card-surface p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <Link href={`/codes/${c.game_slug}`} className="text-[11px] font-semibold text-pulse-amber hover:underline">
                    {c.game_title}
                  </Link>
                  <p className="font-mono text-sm font-bold text-pulse-emerald truncate">{c.code}</p>
                  <p className="text-[11px] text-slate-400 truncate">{c.reward}</p>
                </div>
                <CopyCodeButton code={c.code} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* pSEO Genre & Streaming Network Matrix Quick Links */}
      <section className="card-surface p-6 grid gap-6 md:grid-cols-2">
        <div className="space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-pulse-emerald">
            Popular Game Genres
          </h2>
          <div className="flex flex-wrap gap-2">
            {topGenres.map((g) => (
              <Link
                key={g.slug}
                href={`/games/genre/${g.slug}`}
                className="rounded-lg border border-slate-700/80 bg-obsidian-950 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-pulse-emerald hover:text-pulse-emerald transition-colors"
              >
                {g.name} <span className="text-slate-500">({g.game_count})</span>
              </Link>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-pulse-cyan">
            Streaming &amp; TV Networks
          </h2>
          <div className="flex flex-wrap gap-2">
            {topNetworks.map((n) => (
              <Link
                key={n.slug}
                href={`/shows/network/${n.slug}`}
                className="rounded-lg border border-slate-700/80 bg-obsidian-950 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-pulse-cyan hover:text-pulse-cyan transition-colors"
              >
                {n.name} <span className="text-slate-500">({n.show_count})</span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
