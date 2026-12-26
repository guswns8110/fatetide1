import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Clock,
  ExternalLink,
  Gamepad2,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { AdSlot } from '@/components/AdSlot';
import { ShareButtons } from '@/components/ShareButtons';
import { getArticleBySlug, getDealsForGame, getRelatedArticles } from '@/lib/db';
import {
  formatNumber,
  formatPrice,
  formatUtcDateTime,
  getSiteUrl,
  safeJsonParse,
} from '@/lib/slug';
import type {
  ArticleFaq,
  ArticleHighlight,
  ArticleImage,
  ArticleSection,
  HighlightCategory,
} from '@/lib/types';

export const dynamic = 'force-dynamic';

interface PageProps {
  params: Promise<{ slug: string }>;
}

const CATEGORY_STYLE: Record<HighlightCategory, string> = {
  New: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  Balance: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  Fixes: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
  System: 'bg-slate-700/50 text-slate-200 border-slate-600/50',
};

function buildArticleOgUrl(
  siteUrl: string,
  title: string,
  badge: string,
  subtitle: string,
  image: string | null
): string {
  const params = new URLSearchParams({ title, badge, subtitle });
  if (image) params.set('image', image);
  return `${siteUrl}/api/og?${params.toString()}`;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const article = getArticleBySlug(slug);
  if (!article) {
    return { title: 'Patch Briefing Not Found' };
  }

  const siteUrl = getSiteUrl();
  const canonicalUrl = `${siteUrl}/patches/${article.slug}`;
  const isOriginal = article.is_original_editorial === 1;
  const badge = isOriginal
    ? 'ORIGINAL GUIDE'
    : article.article_type === 'release_brief'
      ? 'OFFICIAL NEWS'
      : 'PATCH NOTES';
  const subtitle = isOriginal
    ? `${article.entity_title} · ${article.version_label}`
    : article.entity_title;
  const rawHero = article.hero_image_url || article.entity_cover_image_url;
  const ogUrl = buildArticleOgUrl(siteUrl, article.seo_title, badge, subtitle, rawHero);
  const shortTitle =
    article.seo_title.length > 52
      ? article.seo_title.slice(0, 51).replace(/\s+\S*$/, '')
      : article.seo_title;

  return {
    title: shortTitle,
    description: article.seo_description,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      type: 'article',
      url: canonicalUrl,
      title: article.seo_title,
      description: article.seo_description,
      publishedTime: article.published_at,
      modifiedTime: article.verified_at,
      images: [{ url: ogUrl, width: 1200, height: 630, alt: article.title }],
    },
    twitter: {
      card: 'summary_large_image',
      title: article.seo_title,
      description: article.seo_description,
      images: [ogUrl],
    },
  };
}

export default async function PatchDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const article = getArticleBySlug(slug);
  if (!article) notFound();

  const tldr = safeJsonParse<string[]>(article.tldr_json, []);
  const highlights = safeJsonParse<ArticleHighlight[]>(article.highlights_json, []);
  const faqs = safeJsonParse<ArticleFaq[]>(article.faqs_json, []);
  const sections = safeJsonParse<ArticleSection[]>(article.sections_json, []);
  const galleryImages = safeJsonParse<ArticleImage[]>(article.gallery_images_json, []);
  const isOriginal = article.is_original_editorial === 1 || sections.length > 0;
  const readingTimeMin = article.reading_time_min || 3;
  const heroImageUrl = article.hero_image_url || article.entity_cover_image_url;
  const usedInSections = new Set(
    sections.map((s) => s.imageUrl).filter((u): u is string => Boolean(u))
  );
  if (heroImageUrl) usedInSections.add(heroImageUrl);
  const extraGalleryImages = galleryImages.filter((img) => !usedInSections.has(img.url));
  const isOfficialRss = article.article_type === 'release_brief';
  const primarySourceLabel = isOfficialRss ? 'Official RSS Feed' : 'Steam Official Feed';
  const sourceLinkLabel = isOfficialRss ? 'Open official article' : 'Open full Steam post';
  const related = getRelatedArticles(article.entity_id, article.id, 4);
  const deals = getDealsForGame(article.entity_steam_app_id, 3);
  const siteUrl = getSiteUrl();
  const canonicalUrl = `${siteUrl}/patches/${article.slug}`;
  const ogUrl = buildArticleOgUrl(
    siteUrl,
    article.title,
    isOriginal ? 'ORIGINAL GUIDE' : isOfficialRss ? 'OFFICIAL NEWS' : 'PATCH NOTES',
    article.entity_title,
    heroImageUrl
  );

  const toAbsoluteUrl = (u: string) => (u.startsWith('http') ? u : `${siteUrl}${u}`);
  const schemaImages = Array.from(
    new Set(
      [
        heroImageUrl,
        ...sections.map((s) => s.imageUrl),
        ...galleryImages.map((img) => img.url),
        ogUrl,
      ]
        .filter((u): u is string => Boolean(u))
        .map(toAbsoluteUrl)
    )
  );

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'NewsArticle',
      headline: article.title,
      description: article.seo_description,
      datePublished: article.published_at,
      dateModified: article.verified_at,
      mainEntityOfPage: canonicalUrl,
      image: schemaImages,
      author: {
        '@type': 'Organization',
        name: 'FateTide Editorial Desk',
        url: `${siteUrl}/methodology`,
      },
      publisher: {
        '@type': 'Organization',
        name: 'FateTide',
        url: siteUrl,
      },
    },
    ...(faqs.length > 0
      ? [
          {
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: faqs.map((faq) => ({
              '@type': 'Question',
              name: faq.question,
              acceptedAnswer: {
                '@type': 'Answer',
                text: faq.answer,
              },
            })),
          },
        ]
      : []),
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
        { '@type': 'ListItem', position: 2, name: 'Patch Notes', item: `${siteUrl}/patches` },
        {
          '@type': 'ListItem',
          position: 3,
          name: article.entity_title,
          item: `${siteUrl}/games/${article.entity_slug}`,
        },
        { '@type': 'ListItem', position: 4, name: article.title, item: canonicalUrl },
      ],
    },
  ];

  return (
    <article className="mx-auto max-w-5xl px-4 py-8 sm:px-6 space-y-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
        <Link href="/patches" className="inline-flex items-center gap-1 hover:text-white">
          <ArrowLeft className="h-3.5 w-3.5" />
          Patch Notes
        </Link>
        <span>/</span>
        <Link href={`/games/${article.entity_slug}`} className="hover:text-pulse-emerald">
          {article.entity_title}
        </Link>
        <span>/</span>
        <span className="text-slate-300">{article.version_label}</span>
      </div>

      {/* Header */}
      <header className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          {isOriginal ? (
            <span className="inline-flex items-center gap-1 rounded-md bg-gradient-to-r from-violet-500 to-pulse-emerald px-2.5 py-1 text-xs font-extrabold text-obsidian-950 shadow">
              <Sparkles className="h-3.5 w-3.5" />
              ORIGINAL GUIDE
            </span>
          ) : (
            <span
              className={`rounded-md px-2.5 py-1 text-xs font-bold text-obsidian-950 ${
                article.article_type === 'release_brief' ? 'bg-pulse-cyan' : 'bg-pulse-emerald'
              }`}
            >
              {article.article_type === 'release_brief' ? 'OFFICIAL NEWS' : article.version_label}
            </span>
          )}
          <Link
            href={`/games/${article.entity_slug}`}
            className="rounded-md border border-slate-700 bg-obsidian-900 px-2.5 py-1 text-xs font-semibold text-slate-200 hover:border-pulse-emerald"
          >
            {article.entity_title}
          </Link>
          <span className="inline-flex items-center gap-1 rounded-md border border-slate-700/80 bg-obsidian-900 px-2.5 py-1 text-xs text-slate-300">
            <Clock className="h-3.5 w-3.5 text-pulse-cyan" />
            {readingTimeMin} min read
          </span>
          <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            Quality Score {article.quality_score}/100
          </span>
        </div>

        <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white leading-tight">
          {article.title}
        </h1>

        <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
          {article.seo_description}
        </p>

        <ShareButtons
          url={canonicalUrl}
          title={article.title}
          summary={article.seo_description}
        />

        {heroImageUrl && (
          <div className="relative h-60 sm:h-80 w-full overflow-hidden rounded-2xl border border-slate-800 bg-obsidian-900">
            <img
              src={heroImageUrl}
              alt={article.title}
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-obsidian-950/90 via-transparent to-transparent" />
            <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-200">
              <span>Published: {formatUtcDateTime(article.published_at)}</span>
              <span>Verified: {formatUtcDateTime(article.verified_at)}</span>
            </div>
          </div>
        )}
      </header>

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8 space-y-8">
          {/* TL;DR Card */}
          <section className="rounded-2xl border border-pulse-emerald/30 bg-pulse-emerald/5 p-5 sm:p-6 space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-pulse-emerald">
              TL;DR — Key Takeaways
            </h2>
            <ul className="space-y-2.5">
              {tldr.map((bullet, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-100 leading-relaxed">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-pulse-emerald" />
                  <span>{bullet}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* Table of Contents (Original Guides) */}
          {sections.length >= 2 && (
            <nav aria-label="Article table of contents" className="card-surface p-5 space-y-2.5">
              <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-pulse-cyan">
                <BookOpen className="h-3.5 w-3.5" />
                In This Article
              </h2>
              <ol className="grid gap-1.5 sm:grid-cols-2 text-xs text-slate-300">
                {sections.map((sec, idx) => (
                  <li key={idx}>
                    <a
                      href={`#section-${idx}`}
                      className="inline-flex items-center gap-1.5 hover:text-pulse-emerald transition-colors"
                    >
                      <span className="font-mono text-[11px] text-slate-500">0{idx + 1}.</span>
                      <span>{sec.heading}</span>
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          )}

          {/* Original Editorial Long-Form Sections */}
          {sections.length > 0 && (
            <div className="space-y-8">
              {sections.map((section, idx) => (
                <section
                  key={idx}
                  id={`section-${idx}`}
                  className="scroll-mt-24 space-y-4 border-b border-slate-800/60 pb-8 last:border-b-0 last:pb-0"
                >
                  <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white">
                    {section.heading}
                  </h2>

                  <div className="space-y-4">
                    {section.paragraphs.map((p, pIdx) => (
                      <p key={pIdx} className="text-[15px] leading-7 text-slate-200">
                        {p}
                      </p>
                    ))}
                  </div>

                  {section.bullets && section.bullets.length > 0 && (
                    <ul className="rounded-xl border border-slate-800/80 bg-obsidian-900/70 p-4 sm:p-5 space-y-2.5">
                      {section.bullets.map((bullet, bIdx) => (
                        <li
                          key={bIdx}
                          className="flex items-start gap-2.5 text-sm text-slate-200 leading-relaxed"
                        >
                          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-pulse-emerald" />
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {section.imageUrl && (
                    <figure className="card-surface overflow-hidden">
                      <div className="aspect-video w-full bg-obsidian-950 overflow-hidden">
                        <img
                          src={section.imageUrl}
                          alt={section.imageAlt || section.heading}
                          className="h-full w-full object-cover"
                          loading="lazy"
                        />
                      </div>
                      {section.imageCaption && (
                        <figcaption className="px-4 py-2.5 text-xs text-slate-400">
                          {section.imageCaption}
                        </figcaption>
                      )}
                    </figure>
                  )}

                  {idx === 1 && <AdSlot slot="editorial-mid" height={90} />}
                </section>
              ))}
            </div>
          )}

          {/* Extra Official Visuals & Screenshots Gallery (non-duplicated) */}
          {extraGalleryImages.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xl font-bold text-white">Official Visuals &amp; Screenshots</h2>
              <div
                className={`grid gap-4 ${
                  extraGalleryImages.length === 1 ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'
                }`}
              >
                {extraGalleryImages.map((img, idx) => (
                  <figure
                    key={`${img.url}-${idx}`}
                    className={`card-surface overflow-hidden ${
                      extraGalleryImages.length === 3 && idx === 0 ? 'sm:col-span-2' : ''
                    }`}
                  >
                    <div className="aspect-video w-full bg-obsidian-950 overflow-hidden">
                      <img
                        src={img.url}
                        alt={img.alt || article.title}
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                    </div>
                    {img.caption && (
                      <figcaption className="px-3.5 py-2 text-[11px] text-slate-400">
                        {img.caption}
                      </figcaption>
                    )}
                  </figure>
                ))}
              </div>
            </section>
          )}

          {/* Categorized Highlights Table */}
          <section className="space-y-3">
            <h2 className="text-xl font-bold text-white">Categorized Patch Highlights</h2>
            <div className="card-surface overflow-hidden">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-800 bg-obsidian-950/70 text-[11px] uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-4 py-3 w-28">Category</th>
                    <th className="px-4 py-3">Change Summary</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {highlights.map((h, idx) => (
                    <tr key={idx} className="hover:bg-obsidian-850/50">
                      <td className="px-4 py-3 align-top">
                        <span
                          className={`inline-block rounded-md border px-2 py-0.5 text-[11px] font-semibold ${CATEGORY_STYLE[h.category] ?? CATEGORY_STYLE.System}`}
                        >
                          {h.category}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-200 leading-relaxed">{h.summary}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Player Impact */}
          <section className="card-surface p-5 sm:p-6 space-y-2">
            <h2 className="text-lg font-bold text-white">What This Means for Players</h2>
            <p className="text-sm text-slate-300 leading-relaxed">{article.player_impact}</p>
          </section>

          <AdSlot slot="patch-inline" height={90} />

          {/* Primary Source Excerpt */}
          {article.raw_excerpt && (
            <section className="card-surface p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-slate-200">Official Source Excerpt</h2>
                <a
                  href={article.source_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-pulse-cyan hover:text-cyan-300"
                >
                  {sourceLinkLabel}
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
              <blockquote className="border-l-2 border-slate-700 pl-4 text-xs text-slate-400 leading-relaxed">
                {article.raw_excerpt}
              </blockquote>
            </section>
          )}

          {/* FAQs */}
          {faqs.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xl font-bold text-white">Frequently Asked Questions</h2>
              <div className="space-y-2.5">
                {faqs.map((faq, idx) => (
                  <details
                    key={idx}
                    open={idx === 0}
                    className="group card-surface overflow-hidden"
                  >
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-sm font-semibold text-white">
                      <span>{faq.question}</span>
                      <ChevronDown className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-open:rotate-180" />
                    </summary>
                    <div className="border-t border-slate-800/70 px-5 py-3.5 text-sm text-slate-300 leading-relaxed">
                      {faq.answer}
                    </div>
                  </details>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Fact-Locked Sidebar */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="card-surface p-5 space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Fact-Locked Verification
            </h2>
            <dl className="space-y-3 text-xs">
              <div className="flex items-center justify-between gap-2 border-b border-slate-800/70 pb-2">
                <dt className="text-slate-400">Primary Source</dt>
                <dd className="font-semibold text-slate-100">{primarySourceLabel}</dd>
              </div>
              <div className="flex items-center justify-between gap-2 border-b border-slate-800/70 pb-2">
                <dt className="text-slate-400">Concurrent Players</dt>
                <dd className="inline-flex items-center gap-1 font-mono font-semibold text-pulse-emerald">
                  <Users className="h-3.5 w-3.5" />
                  {formatNumber(article.entity_current_players)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2 border-b border-slate-800/70 pb-2">
                <dt className="text-slate-400">Generation Mode</dt>
                <dd className="font-mono text-[11px] text-slate-300">{article.ai_mode}</dd>
              </div>
              <div className="flex items-center justify-between gap-2 border-b border-slate-800/70 pb-2">
                <dt className="text-slate-400">Last Verified</dt>
                <dd className="text-slate-200">{formatUtcDateTime(article.verified_at)}</dd>
              </div>
            </dl>
            <a
              href={article.source_url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-pulse-cyan px-4 py-2.5 text-xs font-bold text-obsidian-950 hover:bg-cyan-300 transition-colors"
            >
              Read Official Announcement
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <Link
              href={`/games/${article.entity_slug}`}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-200 hover:border-slate-500"
            >
              <Gamepad2 className="h-3.5 w-3.5" />
              Open {article.entity_title} Hub
            </Link>
          </div>

          {deals.length > 0 && (
            <div className="card-surface p-5 space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-pulse-amber">
                Live PC Deals for {article.entity_title}
              </h2>
              <div className="space-y-2">
                {deals.map((d) => (
                  <a
                    key={d.deal_id}
                    href={d.deal_url}
                    target="_blank"
                    rel="noopener noreferrer sponsored"
                    className="flex items-center justify-between rounded-xl border border-slate-800 bg-obsidian-950/70 p-3 hover:border-pulse-amber/60"
                  >
                    <div>
                      <p className="text-xs font-semibold text-white">{d.store_name}</p>
                      <p className="text-[11px] text-pulse-amber">-{Math.round(d.savings_pct)}%</p>
                    </div>
                    <span className="text-sm font-bold text-pulse-emerald">
                      {formatPrice(d.sale_price)}
                    </span>
                  </a>
                ))}
              </div>
            </div>
          )}

          {related.length > 0 && (
            <div className="card-surface p-5 space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                More Verified Briefings
              </h2>
              <ul className="space-y-2.5">
                {related.map((item) => (
                  <li key={item.id}>
                    <Link
                      href={`/patches/${item.slug}`}
                      className="block rounded-xl border border-slate-800/70 bg-obsidian-950/50 p-3 hover:border-pulse-emerald/50"
                    >
                      <span className="text-[10px] font-semibold uppercase text-pulse-emerald">
                        {item.entity_title} · {item.version_label}
                      </span>
                      <p className="mt-1 text-xs font-semibold text-white line-clamp-2">
                        {item.title}
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>
    </article>
  );
}
