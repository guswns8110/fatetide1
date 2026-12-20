import { findEntityBySteamAppId, upsertGameDeal } from '@/lib/db';
import { slugify } from '@/lib/slug';

interface CheapSharkStore {
  storeID: string;
  storeName: string;
  isActive: number;
}

interface CheapSharkDeal {
  dealID: string;
  title: string;
  storeID: string;
  salePrice: string;
  normalPrice: string;
  savings: string;
  steamAppID: string | null;
  steamRatingPercent: string;
  dealRating: string;
  thumb: string;
}

const HEADERS = {
  'User-Agent': 'FateTide/1.0 (https://fatetide.fun)',
  Accept: 'application/json',
};

function buildCheapSharkDealUrl(rawDealId: string): string {
  const trimmed = rawDealId.trim();
  const safeDealId = /%[0-9A-Fa-f]{2}/.test(trimmed) ? trimmed : encodeURIComponent(trimmed);
  return `https://www.cheapshark.com/redirect?dealID=${safeDealId}`;
}

export async function syncCheapSharkDeals(): Promise<{ fetched: number; synced: number }> {
  const storeRes = await fetch('https://www.cheapshark.com/api/1.0/stores', {
    headers: HEADERS,
    cache: 'no-store',
  });

  const storeMap = new Map<string, string>();
  if (storeRes.ok) {
    const stores = (await storeRes.json()) as CheapSharkStore[];
    for (const s of stores) {
      storeMap.set(s.storeID, s.storeName);
    }
  }

  const dealsRes = await fetch(
    'https://www.cheapshark.com/api/1.0/deals?pageSize=60&sortBy=Deal%20Rating&onSale=1',
    {
      headers: HEADERS,
      cache: 'no-store',
    }
  );

  if (!dealsRes.ok) {
    throw new Error(`CheapShark deals API returned HTTP ${dealsRes.status}`);
  }

  const deals = (await dealsRes.json()) as CheapSharkDeal[];
  let synced = 0;

  for (const deal of deals) {
    if (!deal.dealID || !deal.title) continue;

    const steamAppId =
      deal.steamAppID && /^\d+$/.test(deal.steamAppID) ? Number(deal.steamAppID) : null;
    const entity = steamAppId ? findEntityBySteamAppId(steamAppId) : undefined;

    const salePrice = Number.parseFloat(deal.salePrice);
    const normalPrice = Number.parseFloat(deal.normalPrice);
    const savingsPct = Number.parseFloat(deal.savings);
    const dealRating = Number.parseFloat(deal.dealRating);
    const steamRatingPct =
      deal.steamRatingPercent && Number(deal.steamRatingPercent) > 0
        ? Number.parseInt(deal.steamRatingPercent, 10)
        : null;

    if (!Number.isFinite(salePrice) || !Number.isFinite(normalPrice)) continue;

    // Commercial compliance: keep CheapShark's official redirect URL intact without double-encoding.
    const dealUrl = buildCheapSharkDealUrl(deal.dealID);

    upsertGameDeal({
      deal_id: deal.dealID,
      entity_id: entity?.id ?? null,
      steam_app_id: steamAppId,
      game_title: deal.title.trim(),
      game_slug: slugify(deal.title),
      store_id: deal.storeID,
      store_name: storeMap.get(deal.storeID) ?? `Store #${deal.storeID}`,
      sale_price: salePrice,
      normal_price: normalPrice,
      savings_pct: Number.isFinite(savingsPct) ? savingsPct : 0,
      steam_rating_pct: steamRatingPct,
      deal_rating: Number.isFinite(dealRating) ? dealRating : 0,
      thumb_url: deal.thumb || null,
      deal_url: dealUrl,
    });
    synced += 1;
  }

  return { fetched: deals.length, synced };
}
