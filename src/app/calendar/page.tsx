import type { Metadata } from 'next';
import Link from 'next/link';
import { CalendarClock, Tv2, Zap } from 'lucide-react';
import { CountdownTimer } from '@/components/CountdownTimer';
import { getLatestArticles, getUpcomingEvents } from '@/lib/db';
import { formatUtcDate, formatUtcDateTime } from '@/lib/slug';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Drop Calendar — 7-Day Streaming & Gaming Release Schedule',
  description:
    'See upcoming TV and streaming episode drops over the next 7 days alongside the newest verified gaming patch updates.',
};

export default function CalendarPage() {
  const events = getUpcomingEvents(40, 6);
  const recentPatches = getLatestArticles(10);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-10">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-pulse-cyan/30 bg-pulse-cyan/10 px-3 py-1 text-xs font-semibold text-pulse-cyan">
          <CalendarClock className="h-3.5 w-3.5" />
          7-Day Live Schedule
        </div>
        <h1 className="text-3xl font-extrabold text-white">Entertainment &amp; Gaming Drop Calendar</h1>
        <p className="max-w-2xl text-sm text-slate-400">
          All streaming and TV timers convert automatically into your local timezone.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        <section className="lg:col-span-8 space-y-4">
          <h2 className="flex items-center gap-2 text-xl font-bold text-white">
            <Tv2 className="h-5 w-5 text-pulse-cyan" />
            Upcoming TV &amp; OTT Episode Drops
          </h2>
          <div className="card-surface divide-y divide-slate-800/80 overflow-hidden">
            {events.map((ev) => (
              <Link
                key={ev.id}
                href={`/shows/${ev.entity_slug}`}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 hover:bg-obsidian-850/70 transition-colors"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-cyan-300">
                      {ev.network_name ?? 'Streaming'}
                    </span>
                    <span className="text-[11px] text-slate-500">
                      {formatUtcDateTime(ev.release_at_utc)}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-white truncate">
                    {ev.entity_title}
                    {ev.season && ev.episode ? ` · S${ev.season}E${ev.episode}` : ''}
                  </h3>
                  {ev.episode_title && (
                    <p className="text-xs text-slate-400 truncate">{ev.episode_title}</p>
                  )}
                </div>
                <div className="shrink-0">
                  <CountdownTimer releaseAtUtc={ev.release_at_utc} compact />
                </div>
              </Link>
            ))}
          </div>
        </section>

        <section className="lg:col-span-4 space-y-4">
          <h2 className="flex items-center gap-2 text-xl font-bold text-white">
            <Zap className="h-5 w-5 text-pulse-emerald" />
            Recent Patch Drops
          </h2>
          <div className="card-surface divide-y divide-slate-800/80 overflow-hidden">
            {recentPatches.map((article) => (
              <Link
                key={article.id}
                href={`/patches/${article.slug}`}
                className="block p-4 hover:bg-obsidian-850/70 transition-colors space-y-1"
              >
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-pulse-emerald">{article.entity_title}</span>
                  <span className="text-slate-500">{formatUtcDate(article.published_at)}</span>
                </div>
                <p className="text-xs font-semibold text-white line-clamp-2">{article.title}</p>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
