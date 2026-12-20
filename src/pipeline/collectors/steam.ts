import { updateGamePlayerCount, upsertMediaEntity } from '@/lib/db';
import { sha256, stripMarkup } from '@/lib/slug';
import {
  getSteamHeaderImage,
  getSteamStoreUrl,
  STEAM_GAME_SEEDS,
  type SteamGameSeed,
} from '../seeds/steam-games';

export interface SteamNewsCandidate {
  entityId: number;
  seed: SteamGameSeed;
  gid: string;
  title: string;
  url: string;
  author: string;
  feedLabel: string;
  feedType: number;
  dateIso: string;
  rawContent: string;
  cleanContent: string;
  sourceHash: string;
}

const PATCH_KEYWORD_RE =
  /\b(patch|update|hotfix|release notes|changelog|season|expansion|balance|maintenance|bug ?fix|version|v?\d+\.\d+)\b/i;

const FETCH_HEADERS = {
  'User-Agent': 'DropPulse/1.0 (+https://github.com/droppulse-hub)',
  Accept: 'application/json',
};

async function fetchJson<T>(url: string, timeoutMs = 7000): Promise<T | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      headers: FETCH_HEADERS,
      signal: controller.signal,
      cache: 'no-store',
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

interface SteamNewsApiResponse {
  appnews?: {
    appid: number;
    newsitems?: Array<{
      gid: string;
      title: string;
      url: string;
      author?: string;
      contents: string;
      feedlabel?: string;
      feed_type?: number;
      date: number;
    }>;
  };
}

interface SteamPlayersApiResponse {
  response?: {
    player_count?: number;
    result?: number;
  };
}

export async function seedSteamEntitiesAndPlayers(): Promise<Map<number, number>> {
  const appToEntityId = new Map<number, number>();

  for (const seed of STEAM_GAME_SEEDS) {
    const entity = upsertMediaEntity({
      type: 'game',
      slug: seed.slug,
      title: seed.title,
      steam_app_id: seed.appId,
      popularity_score: seed.popularityScore,
      cover_image_url: getSteamHeaderImage(seed.appId),
      official_url: getSteamStoreUrl(seed.appId),
      genres: seed.genres,
      network_name: 'Steam / PC',
      metadata: { source: 'steam-web-api', appId: seed.appId },
    });
    appToEntityId.set(seed.appId, entity.id);
  }

  // Concurrent player count batching (8 concurrent requests, 6s timeout)
  const batchSize = 8;
  for (let i = 0; i < STEAM_GAME_SEEDS.length; i += batchSize) {
    const slice = STEAM_GAME_SEEDS.slice(i, i + batchSize);
    await Promise.all(
      slice.map(async (seed) => {
        const data = await fetchJson<SteamPlayersApiResponse>(
          `https://api.steampowered.com/ISteamUserStats/GetNumberOfCurrentPlayers/v1/?appid=${seed.appId}`,
          6000
        );
        const count = data?.response?.player_count;
        if (typeof count === 'number' && count >= 0) {
          updateGamePlayerCount(seed.appId, count);
        }
      })
    );
  }

  return appToEntityId;
}

export async function collectSteamPatchCandidates(
  appToEntityId: Map<number, number>,
  maxGames = STEAM_GAME_SEEDS.length
): Promise<SteamNewsCandidate[]> {
  const candidates: SteamNewsCandidate[] = [];
  const seeds = STEAM_GAME_SEEDS.slice(0, maxGames);

  const batchSize = 8;
  for (let i = 0; i < seeds.length; i += batchSize) {
    const slice = seeds.slice(i, i + batchSize);
    await Promise.all(
      slice.map(async (seed) => {
        const entityId = appToEntityId.get(seed.appId);
        if (!entityId) return;

        const apiUrl = `https://api.steampowered.com/ISteamNews/GetNewsForApp/v2/?appid=${seed.appId}&count=3&maxlength=4200&format=json`;
        const data = await fetchJson<SteamNewsApiResponse>(apiUrl, 7000);
        const items = data?.appnews?.newsitems ?? [];

        for (const item of items) {
          const isOfficial = item.feed_type === 1;
          const isPatchLike = PATCH_KEYWORD_RE.test(item.title) || isOfficial;
          if (!isPatchLike) continue;

          const cleanContent = stripMarkup(item.contents || '');
          if (cleanContent.length < 100) continue;

          const sourceHash = sha256(`${seed.appId}:${item.gid}:${item.title}`);
          const dateIso = new Date(item.date * 1000).toISOString();

          candidates.push({
            entityId,
            seed,
            gid: item.gid,
            title: item.title.trim(),
            url: item.url || getSteamStoreUrl(seed.appId),
            author: item.author || seed.title,
            feedLabel: item.feedlabel || 'Community Announcements',
            feedType: item.feed_type ?? 0,
            dateIso,
            rawContent: item.contents || '',
            cleanContent,
            sourceHash,
          });
        }
      })
    );
  }

  candidates.sort((a, b) => {
    const scoreA = (a.feedType === 1 ? 3 : 0) + (PATCH_KEYWORD_RE.test(a.title) ? 2 : 0) + a.seed.popularityScore / 100;
    const scoreB = (b.feedType === 1 ? 3 : 0) + (PATCH_KEYWORD_RE.test(b.title) ? 2 : 0) + b.seed.popularityScore / 100;
    if (scoreB !== scoreA) return scoreB - scoreA;
    return b.dateIso.localeCompare(a.dateIso);
  });

  return candidates;
}
