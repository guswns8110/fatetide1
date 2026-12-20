import type { ArticleImage, ArticleType } from '@/lib/types';
import { getSteamHeaderImage } from './seeds/steam-games';

const STEAM_CLAN_IMAGE_BASE = 'https://clan.fastly.steamstatic.com/images';
const BAD_IMAGE_RE =
  /(?:uhf\.microsoft\.com|logo|icon|avatar|emoji|badge|pixel|spacer|1x1|sprite|button|nexus_grn|favicon|gravatar|doubleclick|tracking|wp-smiley|blank\.(?:gif|png))/i;

const FETCH_HEADERS = {
  'User-Agent': 'DropPulse/1.0 (+https://github.com/droppulse-hub)',
  Accept: 'text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8',
};

const steamScreenshotsCache = new Map<number, string[]>();

function isValidImageUrl(url: string | null | undefined): url is string {
  if (!url) return false;
  const trimmed = url.trim();
  if (!/^https?:\/\//i.test(trimmed)) return false;
  if (BAD_IMAGE_RE.test(trimmed)) return false;
  if (/\.svg(?:[?#]|$)/i.test(trimmed)) return false;
  if (/(?:-\d{1,3}x\d{1,3}|_\d{1,3}x\d{1,3})\.(?:jpg|jpeg|png|webp)/i.test(trimmed)) {
    return false;
  }
  return true;
}

function dedupeUrls(urls: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of urls) {
    const clean = raw.trim().replace(/&amp;/g, '&');
    if (!isValidImageUrl(clean)) continue;
    // Normalize query-less key to avoid picking resized duplicates
    const baseKey = clean.split('?')[0].replace(/-\d+x\d+(?=\.(?:jpg|jpeg|png|webp)$)/i, '').toLowerCase();
    if (seen.has(baseKey)) continue;
    seen.add(baseKey);
    out.push(clean);
  }
  return out;
}

export function extractSteamAnnouncementImages(rawContent: string): string[] {
  if (!rawContent) return [];
  const matches: string[] = [];

  for (const m of rawContent.matchAll(/\{STEAM_CLAN_IMAGE\}(\/[^\s\[\]"'<>]+)/gi)) {
    matches.push(`${STEAM_CLAN_IMAGE_BASE}${m[1]}`);
  }
  for (const m of rawContent.matchAll(/\[img\](https?:\/\/[^\[]+)\[\/img\]/gi)) {
    matches.push(m[1]);
  }
  for (const m of rawContent.matchAll(/<img[^>]+src=["'](https?:\/\/[^"']+)["']/gi)) {
    matches.push(m[1]);
  }

  return dedupeUrls(matches).slice(0, 4);
}

export async function fetchSteamOfficialScreenshots(appId: number): Promise<string[]> {
  if (steamScreenshotsCache.has(appId)) {
    return steamScreenshotsCache.get(appId)!;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
  try {
    const res = await fetch(`https://store.steampowered.com/api/appdetails?appids=${appId}`, {
      headers: { ...FETCH_HEADERS, Accept: 'application/json' },
      signal: controller.signal,
      cache: 'no-store',
    });
    if (!res.ok) {
      steamScreenshotsCache.set(appId, []);
      return [];
    }
    const data = (await res.json()) as Record<
      string,
      { success?: boolean; data?: { screenshots?: Array<{ path_full?: string }> } }
    >;
    const shots = (data[String(appId)]?.data?.screenshots ?? [])
      .map((s) => s.path_full ?? '')
      .filter((u) => isValidImageUrl(u))
      .slice(0, 4);

    steamScreenshotsCache.set(appId, shots);
    return shots;
  } catch {
    steamScreenshotsCache.set(appId, []);
    return [];
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchArticlePageImages(url: string): Promise<string[]> {
  if (!url || !/^https?:\/\//i.test(url)) return [];

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6500);
  try {
    const res = await fetch(url, {
      headers: FETCH_HEADERS,
      signal: controller.signal,
      redirect: 'follow',
      cache: 'no-store',
    });
    if (!res.ok) return [];
    const html = await res.text();
    const candidates: string[] = [];

    const ogMatch =
      html.match(/<meta[^>]+property=["']og:image(?::secure_url)?["'][^>]+content=["']([^"']+)["']/i) ??
      html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image(?::secure_url)?["']/i);
    if (ogMatch?.[1]) candidates.push(ogMatch[1]);

    const twitterMatch =
      html.match(/<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["']/i) ??
      html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+name=["']twitter:image["']/i);
    if (twitterMatch?.[1]) candidates.push(twitterMatch[1]);

    // Extract prominent editorial photos from common official CDNs
    for (const m of html.matchAll(
      /<img[^>]+src=["'](https?:\/\/[^"']+\.(?:jpg|jpeg|png|webp)(?:\?[^"']*)?)["']/gi
    )) {
      candidates.push(m[1]);
      if (candidates.length >= 16) break;
    }

    return dedupeUrls(candidates).slice(0, 4);
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

export interface ResolveMediaInput {
  articleType: ArticleType;
  gameTitle: string;
  announcementTitle: string;
  steamAppId?: number | null;
  rawContent?: string;
  sourceUrl: string;
  rssImages?: string[];
}

export interface ResolvedMedia {
  heroImageUrl: string | null;
  galleryImages: ArticleImage[];
}

export async function resolveArticleMedia(input: ResolveMediaInput): Promise<ResolvedMedia> {
  const safeGame = input.gameTitle.trim();
  const safeTitle = input.announcementTitle.trim();

  if (input.steamAppId && input.articleType === 'patch_notes') {
    const inlineImages = extractSteamAnnouncementImages(input.rawContent ?? '');
    const screenshots = await fetchSteamOfficialScreenshots(input.steamAppId);
    const headerFallback = getSteamHeaderImage(input.steamAppId);

    const heroImageUrl = inlineImages[0] ?? headerFallback;
    const pool = dedupeUrls([...inlineImages, ...screenshots]);
    const galleryImages: ArticleImage[] = pool.slice(0, 3).map((url, idx) => ({
      url,
      caption:
        idx === 0 && inlineImages.length > 0
          ? `Official ${safeGame} announcement visual`
          : `${safeGame} official gameplay screenshot #${idx + 1}`,
      alt: `${safeGame} — ${safeTitle} visual ${idx + 1}`,
    }));

    return { heroImageUrl, galleryImages };
  }

  // Official RSS / external article path
  const rssPool = dedupeUrls(input.rssImages ?? []);
  const pageImages = rssPool.length >= 2 ? [] : await fetchArticlePageImages(input.sourceUrl);
  const combined = dedupeUrls([...pageImages, ...rssPool]);

  // If RSS had a Steam-linked article with zero images, check nothing risky — return null cleanly
  const heroImageUrl = combined[0] ?? null;
  const galleryImages: ArticleImage[] = combined.slice(0, 3).map((url, idx) => ({
    url,
    caption:
      idx === 0
        ? `Featured artwork from ${safeGame}`
        : `Official press visual #${idx + 1} (${safeGame})`,
    alt: `${safeTitle} — official image ${idx + 1}`,
  }));

  return { heroImageUrl, galleryImages };
}
