import type { Metadata } from 'next';
import Link from 'next/link';
import { Tv2 } from 'lucide-react';
import { CountdownTimer } from '@/components/CountdownTimer';
import { getAllNetworks, getShows } from '@/lib/db';
import { safeJsonParse, slugify } from '@/lib/slug';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Streaming & TV Shows — Live Episode Release Countdowns',
  description:
    'Track upcoming episodes across Netflix, Disney+, Apple TV+, Max, Hulu, Crunchyroll, and major networks with automatic local timezone countdowns.',
};

export default function ShowsIndexPage() {
  const shows = getShows(80);
  const networks = getAllNetworks().slice(0, 14);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-8">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-pulse-cyan/30 bg-pulse-cyan/10 px-3 py-1 text-xs font-semibold text-pulse-cyan">
          <Tv2 className="h-3.5 w-3.5" />
          TVmaze CC BY-SA 4.0 Schedule
        </div>
        <h1 className="text-3xl font-extrabold text-white">Streaming &amp; TV Shows</h1>
        <p className="max-w-2xl text-sm text-slate-400">
          Every show page converts UTC airing timestamps into your local browser timezone with a
          live countdown timer.
        </p>
        <div className="flex flex-wrap gap-1.5 pt-2">
          {networks.map((n) => (
            <Link
              key={n.slug}
              href={`/shows/network/${n.slug}`}
              className="rounded-lg border border-slate-800 bg-obsidian-900 px-2.5 py-1 text-xs font-medium text-slate-300 hover:border-pulse-cyan hover:text-pulse-cyan"
            >
              {n.name} ({n.show_count})
            </Link>
          ))}
        </div>
      </div>

      {shows.length === 0 ? (
        <div className="card-surface p-10 text-center text-sm text-slate-400">
          No shows synced yet. Trigger a sync on <Link href="/admin" className="text-pulse-cyan underline">/admin</Link>.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shows.map((show) => {
            const genres = safeJsonParse<string[]>(show.genres_json, []);
            return (
              <Link
                key={show.id}
                href={`/shows/${show.slug}`}
                className="card-surface card-hover p-4 flex gap-4"
              >
                {show.cover_image_url ? (
                  <img
                    src={show.cover_image_url}
                    alt={show.title}
                    className="h-28 w-20 rounded-xl object-cover shrink-0 border border-slate-700/60"
                    loading="lazy"
                  />
                ) : (
                  <div className="flex h-28 w-20 shrink-0 items-center justify-center rounded-xl border border-slate-700 bg-obsidian-800 text-slate-600">
                    <Tv2 className="h-6 w-6" />
                  </div>
                )}

                <div className="flex flex-1 flex-col min-w-0">
                  <span className="w-fit rounded bg-slate-800 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-cyan-300">
                    {show.network_name ?? 'Streaming'}
                  </span>
                  <h2 className="mt-1.5 text-sm sm:text-base font-bold text-white line-clamp-1">
                    {show.title}
                  </h2>
                  {genres.length > 0 && (
                    <p className="mt-0.5 text-[11px] text-slate-400 line-clamp-1">
                      {genres.slice(0, 3).join(' · ')}
                    </p>
                  )}
                  <div className="mt-auto pt-2">
                    {show.next_release_utc ? (
                      <CountdownTimer releaseAtUtc={show.next_release_utc} compact />
                    ) : (
                      <span className="text-[11px] text-slate-500">
                        {show.upcoming_count} episode{show.upcoming_count === 1 ? '' : 's'} logged
                      </span>
                    )}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
