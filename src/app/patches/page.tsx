import type { Metadata } from 'next';
import Link from 'next/link';
import { CheckCircle2, Clock, Sparkles, Zap } from 'lucide-react';
import { getLatestArticles } from '@/lib/db';
import { formatUtcDate, safeJsonParse } from '@/lib/slug';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Latest Gaming Patch Notes & Update Briefings',
  description:
    'Browse fact-verified Steam patch notes summaries, balance changes, hotfix highlights, and official update links refreshed automatically.',
};

export default function PatchesIndexPage() {
  const articles = getLatestArticles(48);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-8">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-pulse-emerald/30 bg-pulse-emerald/10 px-3 py-1 text-xs font-semibold text-pulse-emerald">
          <Zap className="h-3.5 w-3.5" />
          Auto-Published Briefings
        </div>
        <h1 className="text-3xl font-extrabold text-white">Latest Gaming Patch Notes</h1>
        <p className="max-w-2xl text-sm text-slate-400">
          Every summary is generated from official Steam announcements, validated by our automated
          quality gate, and linked directly to the primary publisher post.
        </p>
      </div>

      {articles.length === 0 ? (
        <div className="card-surface p-12 text-center text-sm text-slate-400">
          No published patch briefings yet. Run <code className="text-pulse-emerald">npm run pipeline:sync</code> or trigger a sync on <Link href="/admin" className="text-pulse-cyan underline">/admin</Link>.
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {articles.map((article) => {
            const tldr = safeJsonParse<string[]>(article.tldr_json, []);
            const cardImg =
              article.hero_image_url ||
              article.entity_cover_image_url ||
              `/api/og?title=${encodeURIComponent(article.title)}&badge=${encodeURIComponent(article.entity_title)}`;
            return (
              <Link
                key={article.id}
                href={`/patches/${article.slug}`}
                className="card-surface card-hover flex flex-col overflow-hidden group"
              >
                <div className="relative h-40 w-full bg-obsidian-800 overflow-hidden">
                  <img
                    src={cardImg}
                    alt={article.title}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-obsidian-950 via-transparent to-transparent" />
                  {article.is_original_editorial === 1 ? (
                    <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-md bg-gradient-to-r from-violet-500 to-pulse-emerald px-2 py-0.5 text-[11px] font-extrabold text-obsidian-950">
                      <Sparkles className="h-3 w-3" />
                      ORIGINAL GUIDE
                    </span>
                  ) : (
                    <span
                      className={`absolute left-3 top-3 rounded-md px-2 py-0.5 text-[11px] font-bold text-obsidian-950 ${
                        article.article_type === 'release_brief'
                          ? 'bg-pulse-cyan'
                          : 'bg-pulse-emerald'
                      }`}
                    >
                      {article.article_type === 'release_brief' ? 'OFFICIAL NEWS' : article.version_label}
                    </span>
                  )}
                  <span className="absolute bottom-2.5 left-3 rounded bg-obsidian-950/85 px-2 py-0.5 text-[11px] font-semibold text-slate-200">
                    {article.entity_title}
                  </span>
                </div>

                <div className="flex flex-1 flex-col p-4">
                  <h2 className="text-base font-bold text-white group-hover:text-pulse-emerald transition-colors line-clamp-2">
                    {article.title}
                  </h2>
                  {tldr[0] && (
                    <p className="mt-2 text-xs text-slate-400 line-clamp-2 leading-relaxed">
                      {tldr[0]}
                    </p>
                  )}

                  <div className="mt-auto pt-4 flex items-center justify-between text-[11px] text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                      <span>{formatUtcDate(article.published_at)}</span>
                      {article.is_original_editorial === 1 && (
                        <span className="inline-flex items-center gap-0.5 text-cyan-300">
                          · <Clock className="h-3 w-3" /> {article.reading_time_min || 4}m
                        </span>
                      )}
                    </span>
                    <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Score {article.quality_score}
                    </span>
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
