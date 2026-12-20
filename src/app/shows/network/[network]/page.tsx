import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, CalendarClock, Tv2 } from 'lucide-react';
import { CountdownTimer } from '@/components/CountdownTimer';
import { getAllNetworks, getEventsByNetwork, getShowsByNetwork } from '@/lib/db';
import { formatUtcDateTime, getSiteUrl } from '@/lib/slug';

export const dynamic = 'force-dynamic';

interface PageProps {
  params: Promise<{ network: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { network } = await params;
  const { networkName, shows } = getShowsByNetwork(network);
  if (!networkName || shows.length === 0) return { title: 'Network Not Found' };

  const siteUrl = getSiteUrl();
  const title = `${networkName} Release Schedule & Upcoming Episode Countdowns`;
  const description = `Live episode countdowns for ${shows.length} tracked series airing on ${networkName}, converted automatically to your local timezone.`;

  return {
    title,
    description,
    alternates: { canonical: `${siteUrl}/shows/network/${network}` },
  };
}

export default async function NetworkHubPage({ params }: PageProps) {
  const { network } = await params;
  const { networkName, shows } = getShowsByNetwork(network);
  if (!networkName || shows.length === 0) notFound();

  const events = getEventsByNetwork(network, 24);
  const allNetworks = getAllNetworks().slice(0, 14);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-10">
      <div className="space-y-3">
        <Link href="/shows" className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-white">
          <ArrowLeft className="h-3.5 w-3.5" />
          All Streaming &amp; TV Shows
        </Link>

        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-pulse-cyan/30 bg-pulse-cyan/10 px-3 py-1 text-xs font-semibold text-pulse-cyan">
            <Tv2 className="h-3.5 w-3.5" />
            Platform Schedule Hub
          </span>
          <h1 className="text-3xl font-extrabold text-white">{networkName} Shows &amp; Drops</h1>
          <p className="text-sm text-slate-400">
            Tracking {shows.length} series and {events.length} scheduled episodes on {networkName}.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 pt-2">
          {allNetworks.map((n) => (
            <Link
              key={n.slug}
              href={`/shows/network/${n.slug}`}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                n.slug === network
                  ? 'bg-pulse-cyan text-obsidian-950 font-bold'
                  : 'border border-slate-800 bg-obsidian-900 text-slate-300 hover:border-slate-600'
              }`}
            >
              {n.name} ({n.show_count})
            </Link>
          ))}
        </div>
      </div>

      {events.length > 0 && (
        <section className="space-y-4">
          <h2 className="flex items-center gap-2 text-xl font-bold text-white">
            <CalendarClock className="h-5 w-5 text-pulse-cyan" />
            Upcoming {networkName} Episode Drops
          </h2>
          <div className="card-surface divide-y divide-slate-800/80 overflow-hidden">
            {events.map((ev) => {
              const epPath =
                ev.season && ev.episode
                  ? `/shows/${ev.entity_slug}/s${ev.season}e${ev.episode}`
                  : `/shows/${ev.entity_slug}`;
              return (
                <Link
                  key={ev.id}
                  href={epPath}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 hover:bg-obsidian-850/70"
                >
                  <div>
                    <h3 className="text-sm font-bold text-white">
                      {ev.entity_title}
                      {ev.season && ev.episode ? ` · S${ev.season}E${ev.episode}` : ''}
                      {ev.episode_title ? ` — ${ev.episode_title}` : ''}
                    </h3>
                    <p className="text-xs text-slate-400">{formatUtcDateTime(ev.release_at_utc)}</p>
                  </div>
                  <CountdownTimer releaseAtUtc={ev.release_at_utc} compact />
                </Link>
              );
            })}
          </div>
        </section>
      )}

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-white">Tracked Series on {networkName}</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shows.map((show) => (
            <Link
              key={show.id}
              href={`/shows/${show.slug}`}
              className="card-surface card-hover p-4 flex gap-3 items-center"
            >
              {show.cover_image_url && (
                <img
                  src={show.cover_image_url}
                  alt={show.title}
                  className="h-20 w-14 rounded-lg object-cover shrink-0 border border-slate-700/70"
                  loading="lazy"
                />
              )}
              <div className="min-w-0 space-y-1">
                <h3 className="text-sm font-bold text-white truncate">{show.title}</h3>
                {show.next_release_utc && <CountdownTimer releaseAtUtc={show.next_release_utc} compact />}
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
