import type { Metadata } from 'next';
import Link from 'next/link';
import { Gamepad2, Gift, Search, Tag, Tv2, Zap } from 'lucide-react';
import { CopyCodeButton } from '@/components/CopyCodeButton';
import { globalSearch } from '@/lib/db';
import { formatNumber, formatPrice, formatUtcDate } from '@/lib/slug';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Search FateTide — Games, Patch Notes, Shows, Deals & Codes',
  robots: { index: false, follow: true },
};

interface PageProps {
  searchParams: Promise<{ q?: string }>;
}

export default async function SearchPage({ searchParams }: PageProps) {
  const { q = '' } = await searchParams;
  const query = q.trim();
  const results = globalSearch(query);
  const total =
    results.articles.length +
    results.games.length +
    results.shows.length +
    results.deals.length +
    results.codes.length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-8">
      <div className="space-y-4">
        <h1 className="text-3xl font-extrabold text-white">Search FateTide</h1>
        <form action="/search" method="GET" className="relative max-w-xl">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            name="q"
            defaultValue={query}
            placeholder="Search games, patch notes, TV shows, deals, redeem codes..."
            className="w-full rounded-xl border border-slate-700 bg-obsidian-900 py-3 pl-10 pr-4 text-sm text-white placeholder:text-slate-500 focus:border-pulse-emerald focus:outline-none"
          />
        </form>
        {query && (
          <p className="text-xs text-slate-400">
            Found <strong className="text-white">{total}</strong> results for “{query}”
          </p>
        )}
      </div>

      {!query && (
        <div className="card-surface p-8 text-sm text-slate-400">
          Try searching for <Link href="/search?q=counter" className="text-pulse-emerald underline">counter</Link>,{' '}
          <Link href="/search?q=warframe" className="text-pulse-emerald underline">warframe</Link>,{' '}
          <Link href="/search?q=simpsons" className="text-pulse-cyan underline">simpsons</Link>, or{' '}
          <Link href="/search?q=genshin" className="text-pulse-amber underline">genshin</Link>.
        </div>
      )}

      {query && total === 0 && (
        <div className="card-surface p-10 text-center text-sm text-slate-400">
          No matches found for “{query}”. Try a shorter keyword or browse by section.
        </div>
      )}

      {results.games.length > 0 && (
        <section className="space-y-3">
          <h2 className="flex items-center gap-2 text-lg font-bold text-white">
            <Gamepad2 className="h-5 w-5 text-pulse-emerald" />
            Games ({results.games.length})
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {results.games.map((g) => (
              <Link key={g.id} href={`/games/${g.slug}`} className="card-surface card-hover p-4 flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-white truncate">{g.title}</span>
                <span className="font-mono text-xs text-pulse-emerald shrink-0">
                  {formatNumber(g.current_players)}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {results.codes.length > 0 && (
        <section className="space-y-3">
          <h2 className="flex items-center gap-2 text-lg font-bold text-white">
            <Gift className="h-5 w-5 text-pulse-amber" />
            Redeem Codes ({results.codes.length})
          </h2>
          <div className="card-surface divide-y divide-slate-800/80 overflow-hidden">
            {results.codes.map((c) => (
              <div key={c.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <Link href={`/codes/${c.game_slug}`} className="text-xs font-semibold text-pulse-amber hover:underline">
                    {c.game_title}
                  </Link>
                  <p className="font-mono text-sm font-bold text-pulse-emerald">{c.code}</p>
                  <p className="text-xs text-slate-400">{c.reward}</p>
                </div>
                {c.status === 'active' ? (
                  <CopyCodeButton code={c.code} />
                ) : (
                  <span className="text-xs font-semibold text-rose-400">Expired</span>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {results.articles.length > 0 && (
        <section className="space-y-3">
          <h2 className="flex items-center gap-2 text-lg font-bold text-white">
            <Zap className="h-5 w-5 text-pulse-emerald" />
            Patch &amp; News Briefs ({results.articles.length})
          </h2>
          <div className="grid gap-3 md:grid-cols-2">
            {results.articles.map((a) => (
              <Link key={a.id} href={`/patches/${a.slug}`} className="card-surface card-hover p-4 space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-pulse-emerald">{a.entity_title}</span>
                  <span className="text-slate-500">{formatUtcDate(a.published_at)}</span>
                </div>
                <p className="text-sm font-bold text-white">{a.title}</p>
                <p className="text-xs text-slate-400 line-clamp-2">{a.seo_description}</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {results.shows.length > 0 && (
        <section className="space-y-3">
          <h2 className="flex items-center gap-2 text-lg font-bold text-white">
            <Tv2 className="h-5 w-5 text-pulse-cyan" />
            Shows &amp; Streaming ({results.shows.length})
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {results.shows.map((s) => (
              <Link key={s.id} href={`/shows/${s.slug}`} className="card-surface card-hover p-4 flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-white truncate">{s.title}</span>
                <span className="text-xs text-cyan-300 shrink-0">{s.network_name}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {results.deals.length > 0 && (
        <section className="space-y-3">
          <h2 className="flex items-center gap-2 text-lg font-bold text-white">
            <Tag className="h-5 w-5 text-pulse-amber" />
            PC Deals ({results.deals.length})
          </h2>
          <div className="card-surface divide-y divide-slate-800/80 overflow-hidden">
            {results.deals.map((d) => (
              <a
                key={d.deal_id}
                href={d.deal_url}
                target="_blank"
                rel="noopener noreferrer sponsored"
                className="flex items-center justify-between gap-3 p-3.5 hover:bg-obsidian-850/70"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="rounded bg-pulse-amber px-2 py-0.5 text-xs font-extrabold text-obsidian-950">
                    -{Math.round(d.savings_pct)}%
                  </span>
                  <span className="text-sm font-semibold text-white truncate">{d.game_title}</span>
                </div>
                <span className="font-bold text-sm text-pulse-emerald">{formatPrice(d.sale_price)}</span>
              </a>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
