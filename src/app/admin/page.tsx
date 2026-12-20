import type { Metadata } from 'next';
import Link from 'next/link';
import { Activity, CheckCircle2, Clock, Database, PauseCircle } from 'lucide-react';
import { AdminRunner } from '@/components/AdminRunner';
import {
  getDashboardStats,
  getRecentAllArticles,
  getRecentPipelineRuns,
} from '@/lib/db';
import { formatUtcDateTime } from '@/lib/slug';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Auto-Publish Console',
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  const stats = getDashboardStats();
  const runs = getRecentPipelineRuns(12);
  const recentArticles = getRecentAllArticles(15);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-8">
      <div className="space-y-1">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-pulse-cyan/30 bg-pulse-cyan/10 px-3 py-1 text-xs font-semibold text-pulse-cyan">
          <Activity className="h-3.5 w-3.5" />
          Operations Console (noindex)
        </div>
        <h1 className="text-3xl font-extrabold text-white">Auto-Publish Pipeline Dashboard</h1>
        <p className="text-sm text-slate-400">
          Monitor automated ingestion, quality gate results, and trigger on-demand sync runs.
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Games', value: stats.totalGames, color: 'text-white' },
          { label: 'Shows', value: stats.totalShows, color: 'text-pulse-cyan' },
          { label: 'Published', value: stats.publishedArticles, color: 'text-pulse-emerald' },
          { label: 'Held', value: stats.heldArticles, color: 'text-pulse-amber' },
          { label: 'Deals', value: stats.activeDeals, color: 'text-amber-300' },
          { label: 'Upcoming Drops', value: stats.upcomingEvents, color: 'text-cyan-300' },
        ].map((card) => (
          <div key={card.label} className="card-surface p-4">
            <p className="text-[11px] text-slate-400">{card.label}</p>
            <p className={`mt-1 text-2xl font-extrabold ${card.color}`}>{card.value}</p>
          </div>
        ))}
      </div>

      <AdminRunner />

      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-lg font-bold text-white">
          <Database className="h-5 w-5 text-pulse-cyan" />
          Recent Pipeline Runs
        </h2>
        <div className="card-surface overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-800 bg-obsidian-950/70 uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-3">Run</th>
                <th className="px-4 py-3">Trigger</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Published / Held</th>
                <th className="px-4 py-3">Deals / Events</th>
                <th className="px-4 py-3">Started (UTC)</th>
                <th className="px-4 py-3">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {runs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center text-slate-500">
                    No pipeline runs recorded yet.
                  </td>
                </tr>
              ) : (
                runs.map((run) => (
                  <tr key={run.id} className="hover:bg-obsidian-850/40">
                    <td className="px-4 py-3 font-mono text-slate-300">#{run.id}</td>
                    <td className="px-4 py-3 font-mono text-slate-300">{run.trigger_source}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded px-2 py-0.5 font-semibold ${
                          run.status === 'completed'
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : run.status === 'partial'
                              ? 'bg-amber-500/15 text-amber-300'
                              : run.status === 'running'
                                ? 'bg-cyan-500/15 text-cyan-300'
                                : 'bg-rose-500/15 text-rose-300'
                        }`}
                      >
                        {run.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-200">
                      {run.articles_published} / {run.articles_held}
                    </td>
                    <td className="px-4 py-3 text-slate-200">
                      {run.deals_synced} / {run.events_synced}
                    </td>
                    <td className="px-4 py-3 text-slate-400 whitespace-nowrap">
                      {formatUtcDateTime(run.started_at)}
                    </td>
                    <td className="px-4 py-3 text-slate-400 max-w-xs truncate">{run.notes}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-lg font-bold text-white">
          <Clock className="h-5 w-5 text-pulse-emerald" />
          Recent Quality Gate Queue
        </h2>
        <div className="card-surface overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-800 bg-obsidian-950/70 uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-3">Title</th>
                <th className="px-4 py-3">Game</th>
                <th className="px-4 py-3">Mode</th>
                <th className="px-4 py-3">Score</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {recentArticles.map((article) => (
                <tr key={article.id} className="hover:bg-obsidian-850/40">
                  <td className="px-4 py-3 font-medium text-white max-w-xs truncate">
                    {article.status === 'published' ? (
                      <Link href={`/patches/${article.slug}`} className="hover:text-pulse-emerald">
                        {article.title}
                      </Link>
                    ) : (
                      article.title
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-300">{article.entity_title}</td>
                  <td className="px-4 py-3 font-mono text-slate-400">{article.ai_mode}</td>
                  <td className="px-4 py-3 font-mono text-slate-200">{article.quality_score}/100</td>
                  <td className="px-4 py-3">
                    {article.status === 'published' ? (
                      <span className="inline-flex items-center gap-1 text-emerald-300 font-semibold">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        published
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-amber-300 font-semibold">
                        <PauseCircle className="h-3.5 w-3.5" />
                        held
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-400">{article.quality_notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
