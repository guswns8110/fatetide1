import { upsertMediaEntity, upsertReleaseEvent } from '@/lib/db';
import { slugify, stripMarkup } from '@/lib/slug';

interface TvMazeShow {
  id: number;
  url: string;
  name: string;
  type?: string;
  language?: string;
  genres?: string[];
  weight?: number;
  rating?: { average: number | null };
  network?: { name: string } | null;
  webChannel?: { name: string } | null;
  image?: { medium?: string; original?: string } | null;
  summary?: string | null;
  officialSite?: string | null;
}

interface TvMazeScheduleItem {
  id: number;
  url?: string;
  name?: string;
  season?: number | null;
  number?: number | null;
  airstamp?: string | null;
  summary?: string | null;
  show?: TvMazeShow;
  _embedded?: {
    show?: TvMazeShow;
  };
}

const MAJOR_PLATFORMS_RE =
  /\b(Netflix|Disney\+|Apple TV\+|Prime Video|Amazon|Max|HBO|Hulu|Crunchyroll|Paramount\+|Peacock|FX|AMC|Showtime|Starz|BBC|ABC|NBC|CBS|FOX|Syfy|Adult Swim|Cartoon Network|Anime)\b/i;

const HEADERS = {
  'User-Agent': 'DropPulse/1.0 (https://github.com/droppulse-hub)',
  Accept: 'application/json',
};

function formatIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

async function fetchSchedule(url: string): Promise<TvMazeScheduleItem[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  try {
    const res = await fetch(url, {
      headers: HEADERS,
      signal: controller.signal,
      cache: 'no-store',
    });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? (data as TvMazeScheduleItem[]) : [];
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

export async function syncTvMazeSchedule(daysAhead = 7): Promise<{ fetched: number; synced: number }> {
  const collected: TvMazeScheduleItem[] = [];
  const today = new Date();

  for (let offset = 0; offset < daysAhead; offset += 1) {
    const d = new Date(today.getTime() + offset * 24 * 60 * 60 * 1000);
    const dateStr = formatIsoDate(d);
    const [webItems, usItems] = await Promise.all([
      fetchSchedule(`https://api.tvmaze.com/schedule/web?date=${dateStr}`),
      fetchSchedule(`https://api.tvmaze.com/schedule?country=US&date=${dateStr}`),
    ]);
    collected.push(...webItems, ...usItems);
  }

  // Filter for English / major streaming or high-weight releases to keep database high-signal
  const candidates = collected
    .map((item) => {
      const show = item._embedded?.show ?? item.show;
      if (!show || !item.airstamp) return null;
      const platform = show.webChannel?.name ?? show.network?.name ?? '';
      const isMajorPlatform = MAJOR_PLATFORMS_RE.test(platform);
      const weight = show.weight ?? 0;
      const rating = show.rating?.average ?? 0;
      const isEnglish = !show.language || show.language === 'English' || show.language === 'Japanese';

      if (!isEnglish) return null;
      if (!isMajorPlatform && weight < 80) return null;
      if (show.type === 'News' || show.type === 'Sports' || show.type === 'Talk Show') return null;

      const score = weight + rating * 5 + (isMajorPlatform ? 25 : 0);
      return { item, show, platform, score };
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null)
    .sort((a, b) => b.score - a.score);

  const seenEventKeys = new Set<string>();
  let synced = 0;
  const maxEvents = 45;

  for (const entry of candidates) {
    if (synced >= maxEvents) break;
    const { item, show, platform, score } = entry;
    const eventKey = `tvmaze-ep-${item.id}`;
    if (seenEventKeys.has(eventKey)) continue;
    seenEventKeys.add(eventKey);

    const parsedDate = new Date(item.airstamp!);
    if (Number.isNaN(parsedDate.getTime())) continue;

    const cleanShowSummary = show.summary ? stripMarkup(show.summary).slice(0, 500) : null;
    const cleanEpSummary = item.summary ? stripMarkup(item.summary).slice(0, 400) : null;
    const showSlug = slugify(`${show.name}`);

    const entity = upsertMediaEntity({
      type: 'show',
      slug: showSlug,
      title: show.name,
      summary: cleanShowSummary,
      tvmaze_id: show.id,
      popularity_score: Math.min(100, Math.max(40, Math.round(score / 1.4))),
      cover_image_url: show.image?.original ?? show.image?.medium ?? null,
      official_url: show.officialSite ?? show.url,
      network_name: platform || 'Streaming / TV',
      genres: show.genres ?? [],
      metadata: {
        source: 'tvmaze-cc-by-sa-4.0',
        tvmazeId: show.id,
        tvmazeUrl: show.url,
        language: show.language ?? 'English',
        rating: show.rating?.average ?? null,
      },
    });

    upsertReleaseEvent({
      entity_id: entity.id,
      event_key: eventKey,
      event_type: 'episode',
      season: item.season ?? null,
      episode: item.number ?? null,
      episode_title: item.name?.trim() || null,
      summary: cleanEpSummary,
      release_at_utc: parsedDate.toISOString(),
      network_name: platform || 'Streaming / TV',
      official_url: item.url ?? show.officialSite ?? show.url,
    });

    synced += 1;
  }

  return { fetched: collected.length, synced };
}
