import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Gamepad2, Users, Zap } from 'lucide-react';
import { getAllGenres, getArticlesByGenre, getGamesByGenre } from '@/lib/db';
import { formatNumber, formatUtcDate, getSiteUrl, safeJsonParse } from '@/lib/slug';

export const dynamic = 'force-dynamic';

interface PageProps {
  params: Promise<{ genre: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { genre } = await params;
  const { genreName, games } = getGamesByGenre(genre);
  if (!genreName || games.length === 0) return { title: 'Genre Not Found' };

  const totalPlayers = games.reduce((sum, g) => sum + (g.current_players ?? 0), 0);
  const siteUrl = getSiteUrl();
  const title = `Top ${genreName} PC Games — Live Player Counts & Patch Notes`;
  const description = `Track ${games.length} popular ${genreName} games (${formatNumber(totalPlayers)} concurrent Steam players) plus the latest verified patch notes.`;

  return {
    title,
    description,
    alternates: { canonical: `${siteUrl}/games/genre/${genre}` },
  };
}

export default async function GenreHubPage({ params }: PageProps) {
  const { genre } = await params;
  const { genreName, games } = getGamesByGenre(genre);
  if (!genreName || games.length === 0) notFound();

  const articles = getArticlesByGenre(genre, 12);
  const allGenres = getAllGenres().slice(0, 14);
  const totalPlayers = games.reduce((sum, g) => sum + (g.current_players ?? 0), 0);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-10">
      <div className="space-y-3">
        <Link href="/games" className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-white">
          <ArrowLeft className="h-3.5 w-3.5" />
          All Tracked Games
        </Link>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-pulse-emerald/30 bg-pulse-emerald/10 px-3 py-1 text-xs font-semibold text-pulse-emerald">
              <Gamepad2 className="h-3.5 w-3.5" />
              Genre Hub
            </span>
            <h1 className="text-3xl font-extrabold text-white">{genreName} Games</h1>
          </div>

          <div className="flex gap-3">
            <div className="card-surface px-4 py-2.5 text-center">
              <p className="text-[11px] text-slate-400">Tracked Games</p>
              <p className="text-xl font-extrabold text-white">{games.length}</p>
            </div>
            <div className="card-surface px-4 py-2.5 text-center">
              <p className="text-[11px] text-slate-400">Total Live Players</p>
              <p className="font-mono text-xl font-extrabold text-pulse-emerald">
                {formatNumber(totalPlayers)}
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 pt-2">
          {allGenres.map((g) => (
            <Link
              key={g.slug}
              href={`/games/genre/${g.slug}`}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                g.slug === genre
                  ? 'bg-pulse-emerald text-obsidian-950 font-bold'
                  : 'border border-slate-800 bg-obsidian-900 text-slate-300 hover:border-slate-600'
              }`}
            >
              {g.name} ({g.game_count})
            </Link>
          ))}
        </div>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {games.map((game) => (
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
              <span className="absolute bottom-2.5 left-3 inline-flex items-center gap-1 rounded bg-obsidian-950/85 px-2 py-0.5 font-mono text-xs font-semibold text-pulse-emerald">
                <Users className="h-3 w-3" />
                {formatNumber(game.current_players)}
              </span>
            </div>
            <div className="p-4 flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-white group-hover:text-pulse-emerald truncate">
                {game.title}
              </h2>
              <span className="text-[11px] text-slate-400 shrink-0">
                {game.patch_count} brief{game.patch_count === 1 ? '' : 's'}
              </span>
            </div>
          </Link>
        ))}
      </section>

      {articles.length > 0 && (
        <section className="space-y-4">
          <h2 className="flex items-center gap-2 text-xl font-bold text-white">
            <Zap className="h-5 w-5 text-pulse-emerald" />
            Latest {genreName} Patch Notes
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            {articles.map((article) => {
              const tldr = safeJsonParse<string[]>(article.tldr_json, []);
              return (
                <Link
                  key={article.id}
                  href={`/patches/${article.slug}`}
                  className="card-surface card-hover p-5 space-y-2"
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-pulse-emerald">{article.entity_title}</span>
                    <span className="text-slate-500">{formatUtcDate(article.published_at)}</span>
                  </div>
                  <h3 className="text-sm font-bold text-white line-clamp-2">{article.title}</h3>
                  {tldr[0] && <p className="text-xs text-slate-400 line-clamp-2">{tldr[0]}</p>}
                </Link>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
