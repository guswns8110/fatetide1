import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Gift } from 'lucide-react';
import { getCodeGamesSummary } from '@/lib/db';
import { formatUtcDate } from '@/lib/slug';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Active Game Redeem Codes Directory — Verified Promo Codes',
  description:
    'Copy verified active promo and gift codes for Genshin Impact, Honkai: Star Rail, Zenless Zone Zero, Warframe, Destiny 2, Dead by Daylight, and more.',
};

export default function CodesIndexPage() {
  const games = getCodeGamesSummary();

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-8">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-pulse-amber/30 bg-pulse-amber/10 px-3 py-1 text-xs font-semibold text-pulse-amber">
          <Gift className="h-3.5 w-3.5" />
          One-Click Copy &amp; Expiry Tracking
        </div>
        <h1 className="text-3xl font-extrabold text-white">Active Game Redeem Codes</h1>
        <p className="max-w-2xl text-sm text-slate-400">
          Verified official promo and gift codes organized by game, complete with step-by-step
          redemption instructions and automatic expiry flagging.
        </p>
      </div>

      {games.length === 0 ? (
        <div className="card-surface p-10 text-center text-sm text-slate-400">
          No redeem codes synced yet. Trigger a sync on <Link href="/admin" className="text-pulse-cyan underline">/admin</Link>.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {games.map((g) => (
            <Link
              key={g.game_slug}
              href={`/codes/${g.game_slug}`}
              className="card-surface card-hover overflow-hidden flex flex-col group"
            >
              <div className="relative h-32 w-full bg-gradient-to-br from-obsidian-800 via-obsidian-900 to-emerald-950/40 overflow-hidden">
                {g.cover_image_url ? (
                  <img
                    src={g.cover_image_url}
                    alt={g.game_title}
                    className="h-full w-full object-cover opacity-85 transition-transform duration-300 group-hover:scale-105"
                    loading="lazy"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center">
                    <Gift className="h-9 w-9 text-pulse-amber/60" />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-obsidian-950/90 via-transparent to-transparent" />
                <span className="absolute left-3 top-3 rounded-md bg-pulse-emerald px-2 py-0.5 text-[11px] font-bold text-obsidian-950">
                  {g.active_count} Active
                </span>
                {g.expired_count > 0 && (
                  <span className="absolute right-3 top-3 rounded-md bg-obsidian-950/85 px-2 py-0.5 text-[11px] text-slate-300">
                    {g.expired_count} Expired
                  </span>
                )}
              </div>

              <div className="p-4 flex-1 flex flex-col gap-2">
                <h2 className="text-base font-bold text-white group-hover:text-pulse-emerald transition-colors">
                  {g.game_title} Codes
                </h2>
                <div className="mt-auto pt-2 flex items-center justify-between text-[11px] text-slate-400">
                  <span className="inline-flex items-center gap-1 text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Verified {formatUtcDate(g.last_verified_at)}
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-slate-200 group-hover:text-pulse-emerald">
                    View codes <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
