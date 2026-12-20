import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ExternalLink,
  Gamepad2,
  Monitor,
  Sparkles,
  Store,
  Tag,
} from 'lucide-react';
import { ShareButtons } from '@/components/ShareButtons';
import { findEntityBySteamAppId, getDealsBySlug, getUniqueTopDeals } from '@/lib/db';
import { formatNumber, formatPrice, formatUtcDate, getSiteUrl } from '@/lib/slug';
import { fetchSteamAppDetails } from '@/lib/steam-store';

export const dynamic = 'force-dynamic';

interface PageProps {
  params: Promise<{ slug: string }>;
}

function getHeroImage(
  steamHeader: string | null | undefined,
  steamAppId: number | null,
  thumbUrl: string | null
): string | null {
  if (steamHeader) return steamHeader;
  if (steamAppId) {
    return `https://cdn.akamai.steamstatic.com/steam/apps/${steamAppId}/header.jpg`;
  }
  return thumbUrl;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const offers = getDealsBySlug(slug);
  if (offers.length === 0) {
    return { title: 'Deal Not Found' };
  }

  const best = offers[0];
  const siteUrl = getSiteUrl();
  const priceLabel = formatPrice(best.sale_price);
  const pct = Math.round(best.savings_pct);
  const title = `${best.game_title} PC Deal: ${priceLabel} (-${pct}%) — Store Price Comparison`;
  const description = `Compare ${offers.length} active PC store offer${offers.length > 1 ? 's' : ''} for ${best.game_title}. Best current price is ${priceLabel} (${pct}% off ${formatPrice(best.normal_price)}) on ${best.store_name}.`;
  const cover = getHeroImage(null, best.steam_app_id, best.thumb_url);
  const ogUrl = `${siteUrl}/api/og?title=${encodeURIComponent(best.game_title)}&badge=${encodeURIComponent(`-${pct}% · ${priceLabel}`)}&subtitle=${encodeURIComponent(`${best.store_name} · ${offers.length} store${offers.length > 1 ? 's' : ''} compared`)}${cover ? `&image=${encodeURIComponent(cover)}` : ''}`;

  return {
    title,
    description,
    alternates: {
      canonical: `/deals/${slug}`,
    },
    openGraph: {
      type: 'website',
      url: `${siteUrl}/deals/${slug}`,
      title,
      description,
      images: [{ url: ogUrl, width: 1200, height: 630, alt: best.game_title }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogUrl],
    },
  };
}

export default async function DealDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const offers = getDealsBySlug(slug);
  if (offers.length === 0) {
    notFound();
  }

  const best = offers[0];
  const highestPrice = Math.max(...offers.map((o) => o.normal_price));
  const lowestPrice = Math.min(...offers.map((o) => o.sale_price));
  const savingsAmount = Math.max(0, best.normal_price - best.sale_price);
  const steamAppId = offers.find((o) => o.steam_app_id)?.steam_app_id ?? null;

  const [steamDetails, relatedAll] = await Promise.all([
    fetchSteamAppDetails(steamAppId),
    Promise.resolve(getUniqueTopDeals(12)),
  ]);

  const entity = steamAppId ? findEntityBySteamAppId(steamAppId) : undefined;
  const relatedDeals = relatedAll.filter((d) => d.game_slug !== slug).slice(0, 6);
  const heroImage = getHeroImage(steamDetails?.headerImage, steamAppId, best.thumb_url);
  const siteUrl = getSiteUrl();
  const pageUrl = `${siteUrl}/deals/${slug}`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: best.game_title,
    image: heroImage ?? undefined,
    description:
      steamDetails?.shortDescription ||
      `Active PC game discount for ${best.game_title} across ${offers.length} verified store(s).`,
    offers: {
      '@type': 'AggregateOffer',
      url: pageUrl,
      priceCurrency: 'USD',
      lowPrice: lowestPrice.toFixed(2),
      highPrice: highestPrice.toFixed(2),
      offerCount: offers.length,
      availability: 'https://schema.org/InStock',
    },
  };

  const platforms = [
    steamDetails?.platforms.windows ? 'Windows' : null,
    steamDetails?.platforms.mac ? 'macOS' : null,
    steamDetails?.platforms.linux ? 'Linux' : null,
  ].filter(Boolean) as string[];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Breadcrumb & Share */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <nav className="flex items-center gap-2 text-xs text-slate-400" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-white">
            Home
          </Link>
          <span>/</span>
          <Link href="/deals" className="hover:text-pulse-amber">
            PC Deals
          </Link>
          <span>/</span>
          <span className="text-slate-200 truncate max-w-[220px] sm:max-w-sm">
            {best.game_title}
          </span>
        </nav>
        <ShareButtons
          url={pageUrl}
          title={`${best.game_title} PC Deal — ${formatPrice(best.sale_price)} (-${Math.round(best.savings_pct)}%)`}
        />
      </div>

      {/* Hero Card */}
      <section className="card-surface overflow-hidden">
        <div className="grid gap-0 lg:grid-cols-12">
          <div className="relative lg:col-span-6 min-h-[220px] bg-obsidian-800">
            {heroImage ? (
              <img
                src={heroImage}
                alt={best.game_title}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center text-slate-600">
                <Tag className="h-12 w-12" />
              </div>
            )}
            <span className="absolute left-4 top-4 rounded-lg bg-pulse-amber px-3 py-1 text-sm font-extrabold text-obsidian-950 shadow-lg">
              -{Math.round(best.savings_pct)}% OFF
            </span>
            {offers.length > 1 && (
              <span className="absolute right-4 top-4 rounded-md bg-obsidian-950/85 px-2.5 py-1 text-xs font-semibold text-pulse-cyan backdrop-blur">
                {offers.length} stores compared
              </span>
            )}
          </div>

          <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-full border border-pulse-amber/30 bg-pulse-amber/10 px-2.5 py-0.5 font-semibold text-pulse-amber">
                  Best on {best.store_name}
                </span>
                <span className="rounded-full bg-slate-800 px-2.5 py-0.5 font-medium text-slate-300">
                  Deal Rating {best.deal_rating.toFixed(1)}/10
                </span>
                {best.steam_rating_pct !== null && (
                  <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-medium text-emerald-300">
                    Steam {best.steam_rating_pct}%
                  </span>
                )}
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                {best.game_title}
              </h1>

              {steamDetails?.shortDescription ? (
                <p className="text-sm text-slate-300 leading-relaxed line-clamp-3">
                  {steamDetails.shortDescription}
                </p>
              ) : (
                <p className="text-sm text-slate-400 leading-relaxed">
                  Verified PC store discount tracked via CheapShark. Compare active offers below
                  before buying.
                </p>
              )}
            </div>

            <div className="space-y-4">
              <div className="flex flex-wrap items-baseline gap-3">
                <span className="text-3xl font-extrabold text-pulse-emerald">
                  {formatPrice(best.sale_price)}
                </span>
                <span className="text-base text-slate-500 line-through">
                  {formatPrice(best.normal_price)}
                </span>
                {savingsAmount > 0 && (
                  <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-xs font-bold text-emerald-300">
                    Save {formatPrice(savingsAmount)}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap gap-2.5">
                <a
                  href={best.deal_url}
                  target="_blank"
                  rel="noopener noreferrer sponsored"
                  className="inline-flex items-center gap-2 rounded-xl bg-pulse-emerald px-5 py-2.5 text-sm font-bold text-obsidian-950 hover:bg-emerald-400 transition-colors"
                >
                  Get Best Deal on {best.store_name}
                  <ExternalLink className="h-4 w-4" />
                </a>

                {steamAppId && (
                  <a
                    href={`https://store.steampowered.com/app/${steamAppId}/`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-obsidian-950/70 px-4 py-2.5 text-sm font-semibold text-slate-200 hover:border-pulse-cyan/60 hover:text-pulse-cyan transition-colors"
                  >
                    <Gamepad2 className="h-4 w-4" />
                    View on Steam
                  </a>
                )}

                {entity && (
                  <Link
                    href={`/games/${entity.slug}`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-obsidian-950/70 px-4 py-2.5 text-sm font-semibold text-slate-200 hover:border-pulse-emerald/60 hover:text-pulse-emerald transition-colors"
                  >
                    Game Hub &amp; Patch Notes
                  </Link>
                )}
              </div>

              <p className="text-[11px] text-slate-500">
                Last verified {formatUtcDate(best.checked_at)} · Store buttons route through
                CheapShark verified redirects.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Store Price Comparison Table */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-2">
          <h2 className="flex items-center gap-2 text-xl font-bold text-white">
            <Store className="h-5 w-5 text-pulse-amber" />
            All Active Store Offers ({offers.length})
          </h2>
          <span className="text-xs text-slate-400">Sorted by lowest price</span>
        </div>

        <div className="card-surface overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-800 text-xs uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-5 py-3.5 font-semibold">Store</th>
                <th className="px-4 py-3.5 font-semibold text-right">Sale Price</th>
                <th className="px-4 py-3.5 font-semibold text-right">Normal Price</th>
                <th className="px-4 py-3.5 font-semibold text-right">Discount</th>
                <th className="px-4 py-3.5 font-semibold text-right">Deal Rating</th>
                <th className="px-5 py-3.5 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {offers.map((offer, idx) => (
                <tr key={offer.deal_id} className="hover:bg-obsidian-800/40">
                  <td className="px-5 py-3.5 font-semibold text-white whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      {offer.store_name}
                      {idx === 0 && (
                        <span className="rounded bg-pulse-emerald/20 px-1.5 py-0.5 text-[10px] font-bold text-pulse-emerald">
                          LOWEST
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-right font-bold text-pulse-emerald tabular-nums whitespace-nowrap">
                    {formatPrice(offer.sale_price)}
                  </td>
                  <td className="px-4 py-3.5 text-right text-slate-500 line-through tabular-nums whitespace-nowrap">
                    {formatPrice(offer.normal_price)}
                  </td>
                  <td className="px-4 py-3.5 text-right font-bold text-pulse-amber tabular-nums whitespace-nowrap">
                    -{Math.round(offer.savings_pct)}%
                  </td>
                  <td className="px-4 py-3.5 text-right text-slate-300 tabular-nums whitespace-nowrap">
                    {offer.deal_rating.toFixed(1)}/10
                  </td>
                  <td className="px-5 py-3.5 text-right whitespace-nowrap">
                    <a
                      href={offer.deal_url}
                      target="_blank"
                      rel="noopener noreferrer sponsored"
                      className="inline-flex items-center gap-1 rounded-lg bg-pulse-emerald px-3 py-1.5 text-xs font-bold text-obsidian-950 hover:bg-emerald-400 transition-colors"
                    >
                      Go to Store
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* About Game & Value Summary */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8 card-surface p-6 space-y-5">
          <h2 className="text-xl font-bold text-white">About {best.game_title}</h2>

          {steamDetails?.shortDescription ? (
            <p className="text-sm text-slate-300 leading-relaxed">{steamDetails.shortDescription}</p>
          ) : (
            <p className="text-sm text-slate-400 leading-relaxed">
              {best.game_title} is currently discounted to {formatPrice(best.sale_price)} (
              {Math.round(best.savings_pct)}% off its regular {formatPrice(best.normal_price)}{' '}
              price) via {best.store_name}.
            </p>
          )}

          {steamDetails && (
            <dl className="grid gap-4 sm:grid-cols-2 border-t border-slate-800/80 pt-5 text-xs">
              {steamDetails.developers.length > 0 && (
                <div>
                  <dt className="text-slate-500 uppercase tracking-wider font-semibold">Developer</dt>
                  <dd className="mt-1 text-slate-200 font-medium">
                    {steamDetails.developers.join(', ')}
                  </dd>
                </div>
              )}
              {steamDetails.publishers.length > 0 && (
                <div>
                  <dt className="text-slate-500 uppercase tracking-wider font-semibold">Publisher</dt>
                  <dd className="mt-1 text-slate-200 font-medium">
                    {steamDetails.publishers.join(', ')}
                  </dd>
                </div>
              )}
              {steamDetails.releaseDate && (
                <div>
                  <dt className="text-slate-500 uppercase tracking-wider font-semibold flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" /> Release Date
                  </dt>
                  <dd className="mt-1 text-slate-200 font-medium">{steamDetails.releaseDate}</dd>
                </div>
              )}
              {platforms.length > 0 && (
                <div>
                  <dt className="text-slate-500 uppercase tracking-wider font-semibold flex items-center gap-1">
                    <Monitor className="h-3.5 w-3.5" /> Platforms
                  </dt>
                  <dd className="mt-1 text-slate-200 font-medium">{platforms.join(' · ')}</dd>
                </div>
              )}
              {steamDetails.metacriticScore && (
                <div>
                  <dt className="text-slate-500 uppercase tracking-wider font-semibold">Metacritic</dt>
                  <dd className="mt-1">
                    {steamDetails.metacriticUrl ? (
                      <a
                        href={steamDetails.metacriticUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded bg-emerald-500/20 px-2 py-0.5 font-bold text-emerald-300 hover:underline"
                      >
                        {steamDetails.metacriticScore} / 100
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : (
                      <span className="inline-block rounded bg-emerald-500/20 px-2 py-0.5 font-bold text-emerald-300">
                        {steamDetails.metacriticScore} / 100
                      </span>
                    )}
                  </dd>
                </div>
              )}
              {steamDetails.recommendationsTotal !== null && (
                <div>
                  <dt className="text-slate-500 uppercase tracking-wider font-semibold">
                    Steam Reviews
                  </dt>
                  <dd className="mt-1 text-slate-200 font-medium">
                    {formatNumber(steamDetails.recommendationsTotal)} recommendations
                  </dd>
                </div>
              )}
            </dl>
          )}

          {steamDetails && steamDetails.genres.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {steamDetails.genres.map((genre) => (
                <span
                  key={genre}
                  className="rounded-lg border border-slate-700/80 bg-obsidian-950/60 px-2.5 py-1 text-xs text-slate-300"
                >
                  {genre}
                </span>
              ))}
            </div>
          )}

          {steamDetails && steamDetails.screenshots.length > 0 && (
            <div className="space-y-3 pt-2">
              <h3 className="text-sm font-bold text-slate-200">Official Screenshots</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                {steamDetails.screenshots.map((shot) => (
                  <a
                    key={shot.id}
                    href={shot.full}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="overflow-hidden rounded-xl border border-slate-800/80 bg-obsidian-950 group"
                  >
                    <img
                      src={shot.thumbnail}
                      alt={`${best.game_title} screenshot`}
                      className="h-40 w-full object-cover group-hover:scale-[1.03] transition-transform"
                      loading="lazy"
                    />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>

        <aside className="lg:col-span-4 space-y-4">
          <div className="card-surface p-6 space-y-4">
            <h2 className="flex items-center gap-2 text-base font-bold text-white">
              <Sparkles className="h-4 w-4 text-pulse-amber" />
              Deal Value Summary
            </h2>
            <ul className="space-y-3 text-xs text-slate-300 leading-relaxed">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-pulse-emerald mt-0.5" />
                <span>
                  Best price is <strong className="text-white">{formatPrice(best.sale_price)}</strong>{' '}
                  at <strong className="text-white">{best.store_name}</strong> ({Math.round(best.savings_pct)}%
                  below {formatPrice(best.normal_price)}).
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-pulse-emerald mt-0.5" />
                <span>
                  CheapShark Deal Rating:{' '}
                  <strong className="text-pulse-amber">{best.deal_rating.toFixed(1)} / 10</strong>
                </span>
              </li>
              {best.steam_rating_pct !== null && (
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-pulse-emerald mt-0.5" />
                  <span>
                    Steam positive rating:{' '}
                    <strong className="text-emerald-300">{best.steam_rating_pct}%</strong>
                  </span>
                </li>
              )}
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-pulse-emerald mt-0.5" />
                <span>
                  Comparing <strong className="text-white">{offers.length}</strong> active store
                  offer{offers.length > 1 ? 's' : ''}. Always double-check region lock and DRM
                  (Steam / Epic / GOG) at checkout.
                </span>
              </li>
            </ul>
          </div>

          <Link
            href="/deals"
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-obsidian-900 px-4 py-2.5 text-xs font-semibold text-slate-200 hover:border-pulse-amber/60 hover:text-pulse-amber transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to All PC Deals
          </Link>
        </aside>
      </section>

      {/* Related Deals */}
      {relatedDeals.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-white">More Top PC Deals</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {relatedDeals.map((deal) => (
              <Link
                key={deal.game_slug}
                href={`/deals/${deal.game_slug}`}
                className="card-surface card-hover overflow-hidden flex flex-col"
              >
                <div className="relative h-32 w-full bg-obsidian-800">
                  {deal.thumb_url && (
                    <img
                      src={
                        deal.steam_app_id
                          ? `https://cdn.akamai.steamstatic.com/steam/apps/${deal.steam_app_id}/header.jpg`
                          : deal.thumb_url
                      }
                      alt={deal.game_title}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  )}
                  <span className="absolute left-2.5 top-2.5 rounded bg-pulse-amber px-2 py-0.5 text-[11px] font-extrabold text-obsidian-950">
                    -{Math.round(deal.savings_pct)}%
                  </span>
                </div>
                <div className="p-3.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white truncate">{deal.game_title}</p>
                    <p className="text-[11px] text-slate-400">
                      {deal.store_name}
                      {deal.store_count > 1 ? ` · ${deal.store_count} stores` : ''}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-extrabold text-pulse-emerald">
                      {formatPrice(deal.sale_price)}
                    </p>
                    <p className="text-[10px] text-slate-500 line-through">
                      {formatPrice(deal.normal_price)}
                    </p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
