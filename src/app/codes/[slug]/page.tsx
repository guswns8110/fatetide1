import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, CheckCircle2, Clock, ExternalLink, Gift } from 'lucide-react';
import { AdSlot } from '@/components/AdSlot';
import { CopyCodeButton } from '@/components/CopyCodeButton';
import { ShareButtons } from '@/components/ShareButtons';
import { getGameBySlug, getRedeemCodesByGameSlug } from '@/lib/db';
import { formatUtcDateTime, getSiteUrl } from '@/lib/slug';

export const dynamic = 'force-dynamic';

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const codes = getRedeemCodesByGameSlug(slug);
  if (codes.length === 0) return { title: 'Redeem Codes Not Found' };

  const gameTitle = codes[0].game_title;
  const activeCount = codes.filter((c) => c.status === 'active').length;
  const siteUrl = getSiteUrl();
  const monthLabel = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date());
  const title = `${gameTitle} Codes (${monthLabel}) — ${activeCount} Active Promo Rewards`;
  const description = `Copy ${activeCount} verified working ${gameTitle} redeem codes with step-by-step redemption instructions and official source links.`;
  const gameEntity = getGameBySlug(slug);
  const ogParams = new URLSearchParams({
    title,
    badge: 'REDEEM CODES',
    subtitle: `${gameTitle} · ${activeCount} Active Promo Code${activeCount === 1 ? '' : 's'}`,
  });
  if (gameEntity?.cover_image_url) ogParams.set('image', gameEntity.cover_image_url);
  const ogUrl = `${siteUrl}/api/og?${ogParams.toString()}`;

  return {
    title,
    description,
    alternates: { canonical: `${siteUrl}/codes/${slug}` },
    openGraph: {
      type: 'article',
      title,
      description,
      url: `${siteUrl}/codes/${slug}`,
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

export default async function GameCodesPage({ params }: PageProps) {
  const { slug } = await params;
  const codes = getRedeemCodesByGameSlug(slug);
  if (codes.length === 0) notFound();

  const gameTitle = codes[0].game_title;
  const howToRedeem = codes[0].how_to_redeem;
  const sourceUrl = codes[0].source_url;
  const lastVerified = codes[0].verified_at;
  const activeCodes = codes.filter((c) => c.status === 'active');
  const expiredCodes = codes.filter((c) => c.status === 'expired');
  const siteUrl = getSiteUrl();

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'HowTo',
      name: `How to Redeem ${gameTitle} Promo Codes`,
      step: [
        { '@type': 'HowToStep', name: 'Copy an active code', text: `Use the Copy button on any active ${gameTitle} code listed above.` },
        { '@type': 'HowToStep', name: 'Open the official redemption portal', text: howToRedeem || `Open the official ${gameTitle} redemption page.` },
        { '@type': 'HowToStep', name: 'Claim your reward', text: 'Submit the code and collect your items from in-game mail or inventory.' },
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: [
        {
          '@type': 'Question',
          name: `How many active ${gameTitle} codes are working right now?`,
          acceptedAnswer: {
            '@type': 'Answer',
            text: `There are currently ${activeCodes.length} verified active ${gameTitle} code${activeCodes.length === 1 ? '' : 's'} tracked on FateTide.`,
          },
        },
        {
          '@type': 'Question',
          name: `How do I redeem codes in ${gameTitle}?`,
          acceptedAnswer: {
            '@type': 'Answer',
            text: howToRedeem || `Sign in via the official ${gameTitle} website or in-game store redemption panel and submit the code.`,
          },
        },
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
        { '@type': 'ListItem', position: 2, name: 'Codes', item: `${siteUrl}/codes` },
        { '@type': 'ListItem', position: 3, name: `${gameTitle} Codes`, item: `${siteUrl}/codes/${slug}` },
      ],
    },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 space-y-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <Link href="/codes" className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-white">
        <ArrowLeft className="h-3.5 w-3.5" />
        All Redeem Codes
      </Link>

      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-md bg-pulse-emerald px-2.5 py-1 text-xs font-bold text-obsidian-950">
            <Gift className="h-3.5 w-3.5" />
            {activeCodes.length} Active
          </span>
          <span className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-obsidian-900 px-2.5 py-1 text-xs text-slate-300">
            <Clock className="h-3.5 w-3.5 text-pulse-cyan" />
            Verified {formatUtcDateTime(lastVerified)}
          </span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-white">
          {gameTitle} Redeem Codes
        </h1>
        <p className="text-sm text-slate-300">
          One-click copy for active official {gameTitle} promo codes. Always redeem through official
          publisher links below.
        </p>
        <ShareButtons
          url={`${siteUrl}/codes/${slug}`}
          title={`${gameTitle} Redeem Codes (${activeCodes.length} Active)`}
          summary={`Copy ${activeCodes.length} verified active ${gameTitle} promo codes.`}
        />
      </header>

      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-xl font-bold text-white">
          <CheckCircle2 className="h-5 w-5 text-pulse-emerald" />
          Active Working Codes ({activeCodes.length})
        </h2>

        <div className="card-surface overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-800 bg-obsidian-950/70 text-[11px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Reward</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {activeCodes.map((c) => (
                <tr key={c.id} className="hover:bg-obsidian-850/40">
                  <td className="px-4 py-3.5 font-mono text-sm font-bold text-pulse-emerald whitespace-nowrap">
                    {c.code}
                  </td>
                  <td className="px-4 py-3.5 text-slate-200">{c.reward}</td>
                  <td className="px-4 py-3.5 text-right">
                    <CopyCodeButton code={c.code} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <AdSlot slot="codes-inline" height={90} />

      <section className="card-surface p-6 space-y-3">
        <h2 className="text-lg font-bold text-white">How to Redeem {gameTitle} Codes</h2>
        <p className="text-sm text-slate-300 leading-relaxed">{howToRedeem}</p>
        <div className="flex flex-wrap gap-3 pt-1">
          <a
            href={sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-pulse-cyan px-4 py-2 text-xs font-bold text-obsidian-950 hover:bg-cyan-300"
          >
            Official Redemption Page
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
          {codes[0].entity_id && (
            <Link
              href={`/games/${slug}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-200 hover:border-slate-500"
            >
              Open {gameTitle} Hub
            </Link>
          )}
        </div>
      </section>

      {expiredCodes.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-slate-300">Expired / Archived Codes</h2>
          <div className="card-surface overflow-x-auto opacity-80">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 bg-obsidian-950/70 uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">Code</th>
                  <th className="px-4 py-2.5">Previous Reward</th>
                  <th className="px-4 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {expiredCodes.map((c) => (
                  <tr key={c.id}>
                    <td className="px-4 py-2.5 font-mono text-slate-500 line-through">{c.code}</td>
                    <td className="px-4 py-2.5 text-slate-400">{c.reward}</td>
                    <td className="px-4 py-2.5 text-rose-400 font-semibold">Expired</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
