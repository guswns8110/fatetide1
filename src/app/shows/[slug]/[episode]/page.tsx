import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight, CalendarClock, ExternalLink, Tv2 } from 'lucide-react';
import { AdSlot } from '@/components/AdSlot';
import { CountdownTimer } from '@/components/CountdownTimer';
import { ShareButtons } from '@/components/ShareButtons';
import { getAdjacentEpisodes, getEpisodeBySlug } from '@/lib/db';
import { formatUtcDateTime, getSiteUrl, slugify } from '@/lib/slug';

export const dynamic = 'force-dynamic';

interface PageProps {
  params: Promise<{ slug: string; episode: string }>;
}

function parseEpisodeParam(param: string): { season: number; episode: number } | null {
  const m = param.match(/^s(\d+)e(\d+)$/i);
  if (!m) return null;
  const season = Number.parseInt(m[1], 10);
  const episode = Number.parseInt(m[2], 10);
  if (!Number.isFinite(season) || !Number.isFinite(episode)) return null;
  return { season, episode };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug, episode } = await params;
  const parsed = parseEpisodeParam(episode);
  if (!parsed) return { title: 'Episode Not Found' };

  const found = getEpisodeBySlug(slug, parsed.season, parsed.episode);
  if (!found) return { title: 'Episode Not Found' };

  const { show, event } = found;
  const code = `S${parsed.season}E${parsed.episode}`;
  const title = `${show.title} ${code} Release Date, Time & Live Countdown`;
  const description = `When does ${show.title} Season ${parsed.season} Episode ${parsed.episode}${event.episode_title ? ` ("${event.episode_title}")` : ''} air on ${event.network_name ?? show.network_name ?? 'TV/streaming'}? Live local countdown included.`;
  const siteUrl = getSiteUrl();
  const canonical = `${siteUrl}/shows/${slug}/s${parsed.season}e${parsed.episode}`;
  const ogParams = new URLSearchParams({
    title,
    badge: `EPISODE DROP · ${code}`,
    subtitle: event.network_name ?? show.network_name ?? 'Streaming / TV',
  });
  if (show.cover_image_url) ogParams.set('image', show.cover_image_url);
  const ogUrl = `${siteUrl}/api/og?${ogParams.toString()}`;

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      type: 'article',
      title,
      description,
      url: canonical,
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

export default async function EpisodeCountdownPage({ params }: PageProps) {
  const { slug, episode } = await params;
  const parsed = parseEpisodeParam(episode);
  if (!parsed) notFound();

  const found = getEpisodeBySlug(slug, parsed.season, parsed.episode);
  if (!found) notFound();

  const { show, event } = found;
  const { prev, next } = getAdjacentEpisodes(show.id, event.release_at_utc);
  const networkName = event.network_name ?? show.network_name ?? 'Streaming / TV';
  const networkSlug = slugify(networkName, 40);
  const code = `S${parsed.season}E${parsed.episode}`;
  const siteUrl = getSiteUrl();

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'TVEpisode',
      name: event.episode_title ?? `${show.title} ${code}`,
      episodeNumber: parsed.episode,
      partOfSeason: {
        '@type': 'TVSeason',
        seasonNumber: parsed.season,
      },
      partOfSeries: {
        '@type': 'TVSeries',
        name: show.title,
        url: `${siteUrl}/shows/${show.slug}`,
      },
      datePublished: event.release_at_utc,
      description: event.summary ?? show.summary ?? undefined,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
        { '@type': 'ListItem', position: 2, name: 'Shows', item: `${siteUrl}/shows` },
        { '@type': 'ListItem', position: 3, name: show.title, item: `${siteUrl}/shows/${show.slug}` },
        { '@type': 'ListItem', position: 4, name: code, item: `${siteUrl}/shows/${show.slug}/${episode}` },
      ],
    },
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 space-y-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
        <Link href="/shows" className="hover:text-white">Shows</Link>
        <span>/</span>
        <Link href={`/shows/${show.slug}`} className="hover:text-pulse-cyan">{show.title}</Link>
        <span>/</span>
        <span className="text-slate-200">{code}</span>
      </div>

      <section className="card-surface p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row gap-6 items-start">
          {show.cover_image_url ? (
            <img
              src={show.cover_image_url}
              alt={show.title}
              className="w-32 sm:w-36 rounded-2xl border border-slate-700/70 object-cover shrink-0"
            />
          ) : (
            <div className="flex h-48 w-32 items-center justify-center rounded-2xl border border-slate-700 bg-obsidian-800 shrink-0">
              <Tv2 className="h-10 w-10 text-slate-600" />
            </div>
          )}

          <div className="space-y-3 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={`/shows/network/${networkSlug}`}
                className="rounded-md bg-pulse-cyan/20 px-2.5 py-1 text-xs font-bold text-pulse-cyan hover:bg-pulse-cyan/30"
              >
                {networkName}
              </Link>
              <span className="rounded-md border border-slate-700 bg-obsidian-950 px-2.5 py-1 text-xs font-mono text-slate-200">
                Season {parsed.season} · Episode {parsed.episode}
              </span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-extrabold text-white leading-tight">
              {show.title} {code} Release Date &amp; Countdown
            </h1>
            {event.episode_title && (
              <p className="text-base font-semibold text-cyan-200">“{event.episode_title}”</p>
            )}

            <div className="rounded-2xl border border-pulse-cyan/30 bg-pulse-cyan/5 p-4 space-y-2">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-pulse-cyan">
                <CalendarClock className="h-4 w-4" />
                Live Local Timezone Countdown
              </p>
              <CountdownTimer releaseAtUtc={event.release_at_utc} />
              <p className="text-xs text-slate-400">
                Official UTC air timestamp: {formatUtcDateTime(event.release_at_utc)}
              </p>
            </div>
          </div>
        </div>

        {(event.summary || show.summary) && (
          <div className="border-t border-slate-800/80 pt-5 space-y-2">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400">
              Episode Synopsis
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              {event.summary || show.summary}
            </p>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-1">
          {event.official_url && (
            <a
              href={event.official_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-pulse-cyan px-4 py-2 text-xs font-bold text-obsidian-950 hover:bg-cyan-300"
            >
              Official Source (TVmaze)
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
          <Link
            href={`/shows/${show.slug}`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-200 hover:border-slate-500"
          >
            All {show.title} Episodes
          </Link>
          <ShareButtons
            url={`${siteUrl}/shows/${show.slug}/${episode}`}
            title={`${show.title} ${code} Release Date & Countdown`}
            compact
          />
        </div>
      </section>

      <AdSlot slot="episode-inline" height={90} />

      <div className="grid gap-3 sm:grid-cols-2">
        {prev ? (
          <Link
            href={prev.season && prev.episode ? `/shows/${show.slug}/s${prev.season}e${prev.episode}` : `/shows/${show.slug}`}
            className="card-surface card-hover p-4 flex items-center gap-3"
          >
            <ArrowLeft className="h-4 w-4 text-slate-400 shrink-0" />
            <div className="min-w-0">
              <p className="text-[11px] text-slate-400">Previous Episode</p>
              <p className="text-sm font-bold text-white truncate">
                S{prev.season}E{prev.episode} {prev.episode_title ? `— ${prev.episode_title}` : ''}
              </p>
            </div>
          </Link>
        ) : (
          <div />
        )}

        {next && (
          <Link
            href={next.season && next.episode ? `/shows/${show.slug}/s${next.season}e${next.episode}` : `/shows/${show.slug}`}
            className="card-surface card-hover p-4 flex items-center justify-end gap-3 text-right"
          >
            <div className="min-w-0">
              <p className="text-[11px] text-slate-400">Next Episode</p>
              <p className="text-sm font-bold text-white truncate">
                S{next.season}E{next.episode} {next.episode_title ? `— ${next.episode_title}` : ''}
              </p>
            </div>
            <ArrowRight className="h-4 w-4 text-slate-400 shrink-0" />
          </Link>
        )}
      </div>
    </div>
  );
}
