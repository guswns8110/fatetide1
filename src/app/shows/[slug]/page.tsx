import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, CalendarClock, ExternalLink, Tv2 } from 'lucide-react';
import { CountdownTimer } from '@/components/CountdownTimer';
import { ShareButtons } from '@/components/ShareButtons';
import { getEventsForEntity, getShowBySlug } from '@/lib/db';
import { formatUtcDateTime, getSiteUrl, safeJsonParse, slugify } from '@/lib/slug';

export const dynamic = 'force-dynamic';

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const show = getShowBySlug(slug);
  if (!show) return { title: 'Show Not Found' };

  const siteUrl = getSiteUrl();
  const canonicalUrl = `${siteUrl}/shows/${show.slug}`;
  const title = `${show.title} Episode Release Dates & Live Countdown`;
  const description = `Check when the next episode of ${show.title} airs on ${show.network_name ?? 'streaming'} in your local timezone.`;
  const ogParams = new URLSearchParams({
    title: show.title,
    badge: 'SHOW COUNTDOWN',
    subtitle: `${show.network_name ?? 'Streaming / TV'} · Episode Schedule`,
  });
  if (show.cover_image_url) ogParams.set('image', show.cover_image_url);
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

export default async function ShowDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const show = getShowBySlug(slug);
  if (!show) notFound();

  const events = getEventsForEntity(show.id, 20);
  const genres = safeJsonParse<string[]>(show.genres_json, []);
  const metadata = safeJsonParse<{ tvmazeUrl?: string; rating?: number | null }>(show.metadata_json, {});
  const nextEvent =
    events.find((ev) => new Date(ev.release_at_utc).getTime() >= Date.now() - 3600_000) ??
    events[events.length - 1];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'TVSeries',
    name: show.title,
    description: show.summary ?? undefined,
    image: show.cover_image_url ?? undefined,
    genre: genres,
    url: `${getSiteUrl()}/shows/${show.slug}`,
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 space-y-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <Link href="/shows" className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-white">
        <ArrowLeft className="h-3.5 w-3.5" />
        All Streaming &amp; TV Shows
      </Link>

      <section className="card-surface p-6 grid gap-6 md:grid-cols-12 items-start">
        <div className="md:col-span-4">
          {show.cover_image_url ? (
            <img
              src={show.cover_image_url}
              alt={show.title}
              className="w-full max-w-[260px] rounded-2xl border border-slate-700/70 object-cover mx-auto"
            />
          ) : (
            <div className="flex aspect-[2/3] w-full max-w-[240px] mx-auto items-center justify-center rounded-2xl border border-slate-700 bg-obsidian-800 text-slate-600">
              <Tv2 className="h-12 w-12" />
            </div>
          )}
        </div>

        <div className="md:col-span-8 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/shows/network/${slugify(show.network_name ?? 'streaming', 40)}`}
              className="rounded-md bg-pulse-cyan/20 px-2.5 py-1 text-xs font-bold text-pulse-cyan hover:bg-pulse-cyan/30"
            >
              {show.network_name ?? 'Streaming / TV'}
            </Link>
            {metadata.rating != null && (
              <span className="rounded-md bg-amber-500/15 px-2.5 py-1 text-xs font-semibold text-amber-300">
                Rating {metadata.rating.toFixed(1)}/10
              </span>
            )}
            {genres.map((g) => (
              <span
                key={g}
                className="rounded border border-slate-700 bg-obsidian-950 px-2 py-0.5 text-[11px] text-slate-300"
              >
                {g}
              </span>
            ))}
          </div>

          <h1 className="text-3xl font-extrabold text-white">{show.title}</h1>
          {show.summary && (
            <p className="text-sm text-slate-300 leading-relaxed">{show.summary}</p>
          )}

          {nextEvent && (
            <div className="rounded-2xl border border-pulse-cyan/30 bg-pulse-cyan/5 p-4 space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-pulse-cyan">
                Featured Episode Countdown
              </p>
              <p className="text-sm font-bold text-white">
                {nextEvent.season && nextEvent.episode
                  ? `Season ${nextEvent.season}, Episode ${nextEvent.episode}`
                  : 'Upcoming Episode'}
                {nextEvent.episode_title ? ` — ${nextEvent.episode_title}` : ''}
              </p>
              <CountdownTimer releaseAtUtc={nextEvent.release_at_utc} />
              <p className="text-[11px] text-slate-400">
                UTC Air Time: {formatUtcDateTime(nextEvent.release_at_utc)}
              </p>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            {show.official_url && (
              <a
                href={show.official_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-pulse-cyan px-4 py-2 text-xs font-bold text-obsidian-950 hover:bg-cyan-300"
              >
                Official Page
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
            {metadata.tvmazeUrl && (
              <a
                href={metadata.tvmazeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-200 hover:border-slate-500"
              >
                Source: TVmaze
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
            <ShareButtons
              url={`${getSiteUrl()}/shows/${show.slug}`}
              title={`${show.title} Release Dates & Live Countdown`}
              compact
            />
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="flex items-center gap-2 text-xl font-bold text-white">
          <CalendarClock className="h-5 w-5 text-pulse-cyan" />
          Tracked Episode Schedule
        </h2>

        <div className="space-y-3">
          {events.map((ev) => {
            const epHref =
              ev.season && ev.episode ? `/shows/${show.slug}/s${ev.season}e${ev.episode}` : null;
            return (
              <div key={ev.id} className="card-surface p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  {epHref ? (
                    <Link href={epHref} className="text-sm font-bold text-white hover:text-pulse-cyan transition-colors">
                      {`S${ev.season}E${ev.episode}`}
                      {ev.episode_title ? ` — ${ev.episode_title}` : ''}
                    </Link>
                  ) : (
                    <p className="text-sm font-bold text-white">
                      Episode{ev.episode_title ? ` — ${ev.episode_title}` : ''}
                    </p>
                  )}
                  <p className="text-xs text-slate-400">
                    {ev.network_name ?? show.network_name} · {formatUtcDateTime(ev.release_at_utc)}
                  </p>
                  {ev.summary && <p className="text-xs text-slate-300 leading-relaxed pt-1">{ev.summary}</p>}
                </div>
                <div className="shrink-0">
                  <CountdownTimer releaseAtUtc={ev.release_at_utc} compact />
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
