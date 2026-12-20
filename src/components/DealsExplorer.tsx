'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ExternalLink, Search, Sparkles, Tag } from 'lucide-react';
import type { GroupedGameDeal } from '@/lib/types';

interface DealsExplorerProps {
  deals: GroupedGameDeal[];
}

type SortKey = 'rating' | 'savings' | 'price';

export function DealsExplorer({ deals }: DealsExplorerProps) {
  const [query, setQuery] = useState('');
  const [minSavings, setMinSavings] = useState<number>(0);
  const [maxPrice, setMaxPrice] = useState<number | null>(null);
  const [sortBy, setSortBy] = useState<SortKey>('rating');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return deals
      .filter((d) => {
        if (q && !d.game_title.toLowerCase().includes(q) && !d.store_name.toLowerCase().includes(q)) {
          return false;
        }
        if (d.savings_pct < minSavings) return false;
        if (maxPrice !== null && d.sale_price > maxPrice) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'savings') return b.savings_pct - a.savings_pct;
        if (sortBy === 'price') return a.sale_price - b.sale_price;
        return b.deal_rating - a.deal_rating || b.savings_pct - a.savings_pct;
      });
  }, [deals, query, minSavings, maxPrice, sortBy]);

  return (
    <div className="space-y-6">
      <div className="card-surface p-4 sm:p-5">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search game title or store..."
              className="w-full rounded-xl border border-slate-700/80 bg-obsidian-950 py-2.5 pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-pulse-emerald focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 md:col-span-4">
            {[
              { label: 'All %', value: 0 },
              { label: '50%+', value: 50 },
              { label: '70%+', value: 70 },
            ].map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setMinSavings(opt.value)}
                className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                  minSavings === opt.value
                    ? 'bg-pulse-emerald text-obsidian-950'
                    : 'border border-slate-700/80 bg-obsidian-950 text-slate-300 hover:border-slate-500'
                }`}
              >
                {opt.label}
              </button>
            ))}

            {[
              { label: 'Any $', value: null },
              { label: '<$10', value: 10 },
              { label: '<$20', value: 20 },
            ].map((opt) => (
              <button
                key={opt.label}
                type="button"
                onClick={() => setMaxPrice(opt.value)}
                className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                  maxPrice === opt.value
                    ? 'bg-pulse-cyan text-obsidian-950'
                    : 'border border-slate-700/80 bg-obsidian-950 text-slate-300 hover:border-slate-500'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="md:col-span-3">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="w-full rounded-xl border border-slate-700/80 bg-obsidian-950 px-3 py-2.5 text-sm text-white focus:border-pulse-emerald focus:outline-none"
              aria-label="Sort deals"
            >
              <option value="rating">Sort: Best Deal Rating</option>
              <option value="savings">Sort: Highest Discount</option>
              <option value="price">Sort: Lowest Price</option>
            </select>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between text-xs text-slate-400">
          <span>Showing {filtered.length} of {deals.length} discounted games</span>
          <span className="inline-flex items-center gap-1 text-pulse-amber">
            <Sparkles className="h-3.5 w-3.5" />
            Verified via CheapShark redirects
          </span>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card-surface p-10 text-center text-sm text-slate-400">
          No deals match your filters. Try clearing the search or lowering the discount threshold.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((deal) => {
            const detailHref = `/deals/${deal.game_slug}`;
            const imgSrc = deal.steam_app_id
              ? `https://cdn.akamai.steamstatic.com/steam/apps/${deal.steam_app_id}/header.jpg`
              : deal.thumb_url;

            return (
              <div key={deal.game_slug} className="card-surface card-hover overflow-hidden flex flex-col">
                <Link href={detailHref} className="relative h-40 w-full bg-obsidian-800 overflow-hidden block group">
                  {imgSrc ? (
                    <img
                      src={imgSrc}
                      alt={deal.game_title}
                      className="h-full w-full object-cover group-hover:scale-[1.03] transition-transform"
                      loading="lazy"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-slate-600">
                      <Tag className="h-8 w-8" />
                    </div>
                  )}
                  <span className="absolute left-3 top-3 rounded-lg bg-pulse-amber px-2.5 py-1 text-xs font-extrabold text-obsidian-950 shadow">
                    -{Math.round(deal.savings_pct)}%
                  </span>
                  <span className="absolute right-3 top-3 rounded-md bg-obsidian-950/85 px-2 py-1 text-[11px] font-semibold text-slate-200 backdrop-blur">
                    {deal.store_name}
                  </span>
                  {deal.store_count > 1 && (
                    <span className="absolute left-3 bottom-3 rounded-md bg-obsidian-950/85 px-2 py-0.5 text-[10px] font-semibold text-pulse-cyan backdrop-blur">
                      Compare {deal.store_count} stores
                    </span>
                  )}
                </Link>

                <div className="flex flex-1 flex-col p-4">
                  <Link href={detailHref} className="group">
                    <h3 className="text-sm font-bold text-white line-clamp-2 group-hover:text-pulse-emerald transition-colors">
                      {deal.game_title}
                    </h3>
                  </Link>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                    <span className="rounded bg-slate-800 px-2 py-0.5 text-slate-300">
                      Rating {deal.deal_rating.toFixed(1)}/10
                    </span>
                    {deal.steam_rating_pct !== null && (
                      <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-emerald-300">
                        Steam {deal.steam_rating_pct}%
                      </span>
                    )}
                  </div>

                  <div className="mt-auto pt-4 flex items-center justify-between gap-2">
                    <div>
                      <span className="text-lg font-extrabold text-pulse-emerald">
                        {deal.sale_price === 0 ? 'Free' : `$${deal.sale_price.toFixed(2)}`}
                      </span>
                      <span className="ml-2 text-xs text-slate-500 line-through">
                        ${deal.normal_price.toFixed(2)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <Link
                        href={detailHref}
                        className="rounded-lg border border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:border-pulse-cyan/60 hover:text-pulse-cyan transition-colors"
                      >
                        Details
                      </Link>
                      <a
                        href={deal.deal_url}
                        target="_blank"
                        rel="noopener noreferrer sponsored"
                        className="inline-flex items-center gap-1 rounded-lg bg-pulse-emerald px-3 py-1.5 text-xs font-bold text-obsidian-950 hover:bg-emerald-400 transition-colors"
                      >
                        Get Deal
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
