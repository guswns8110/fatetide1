import type { Metadata } from 'next';
import Link from 'next/link';
import { Gamepad2, Users } from 'lucide-react';
import { getAllGenres, getGames } from '@/lib/db';
import { formatNumber, safeJsonParse, slugify } from '@/lib/slug';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Tracked PC Games — Live Player Counts & Patch Hubs',
  description:
    'Live Steam concurrent player counts, official patch note archives, and current discounts across globally tracked PC games.',
};

export default function GamesIndexPage() {
  const games = getGames(120);
  const genresList = getAllGenres().slice(0, 14);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-8">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-pulse-emerald/30 bg-pulse-emerald/10 px-3 py-1 text-xs font-semibold text-pulse-emerald">
          <Gamepad2 className="h-3.5 w-3.5" />
          Live Steam Tracker
        </div>
        <h1 className="text-3xl font-extrabold text-white">Tracked Games Directory</h1>
        <p className="max-w-2xl text-sm text-slate-400">
          Ranked by live concurrent Steam players. Click any game hub to view verified patch notes
          history and active PC store deals.
        </p>
        <div className="flex flex-wrap gap-1.5 pt-2">
          {genresList.map((g) => (
            <Link
              key={g.slug}
              href={`/games/genre/${g.slug}`}
              className="rounded-lg border border-slate-800 bg-obsidian-900 px-2.5 py-1 text-xs font-medium text-slate-300 hover:border-pulse-emerald hover:text-pulse-emerald"
            >
              {g.name} ({g.game_count})
            </Link>
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {games.map((game) => {
          const genres = safeJsonParse<string[]>(game.genres_json, []);
          return (
            <Link
              key={game.id}
              href={`/games/${game.slug}`}
              className="card-surface card-hover overflow-hidden flex flex-col group"
            >
              <div className="relative h-36 w-full bg-obsidian-800 overflow-hidden">
                {game.cover_image_url && (
                  <img
                    src={game.cover_image_url}
                    alt={game.title}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    loading="lazy"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-obsidian-950/90 via-transparent to-transparent" />
                {game.best_savings !== null && game.best_savings > 0 && (
                  <span className="absolute right-3 top-3 rounded-md bg-pulse-amber px-2 py-0.5 text-[11px] font-bold text-obsidian-950">
                    Up to -{Math.round(game.best_savings)}%
                  </span>
                )}
                <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1 rounded bg-obsidian-950/85 px-2 py-0.5 font-mono font-semibold text-pulse-emerald">
                    <Users className="h-3 w-3" />
                    {formatNumber(game.current_players)}
                  </span>
                  <span className="rounded bg-obsidian-950/85 px-2 py-0.5 text-[11px] text-slate-300">
                    {game.patch_count} brief{game.patch_count === 1 ? '' : 's'}
                  </span>
                </div>
              </div>
              <div className="p-4 space-y-2">
                <h2 className="text-base font-bold text-white group-hover:text-pulse-emerald transition-colors">
                  {game.title}
                </h2>
                <div className="flex flex-wrap gap-1.5">
                  {genres.slice(0, 3).map((g) => (
                    <span
                      key={g}
                      className="rounded border border-slate-700/80 bg-slate-800/60 px-2 py-0.5 text-[10px] text-slate-300"
                    >
                      {g}
                    </span>
                  ))}
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
