export interface SteamAppDetails {
  headerImage: string | null;
  shortDescription: string;
  developers: string[];
  publishers: string[];
  releaseDate: string | null;
  genres: string[];
  metacriticScore: number | null;
  metacriticUrl: string | null;
  platforms: {
    windows: boolean;
    mac: boolean;
    linux: boolean;
  };
  screenshots: Array<{
    id: number;
    thumbnail: string;
    full: string;
  }>;
  recommendationsTotal: number | null;
}

interface RawSteamAppResponse {
  [key: string]: {
    success?: boolean;
    data?: {
      header_image?: string;
      short_description?: string;
      developers?: string[];
      publishers?: string[];
      release_date?: { coming_soon?: boolean; date?: string };
      genres?: Array<{ description?: string }>;
      metacritic?: { score?: number; url?: string };
      platforms?: { windows?: boolean; mac?: boolean; linux?: boolean };
      screenshots?: Array<{ id?: number; path_thumbnail?: string; path_full?: string }>;
      recommendations?: { total?: number };
    };
  };
}

function stripHtml(text: string): string {
  return text
    .replace(/<[^>]+>/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function fetchSteamAppDetails(
  steamAppId: number | null
): Promise<SteamAppDetails | null> {
  if (!steamAppId || !Number.isInteger(steamAppId) || steamAppId <= 0) {
    return null;
  }

  try {
    const res = await fetch(
      `https://store.steampowered.com/api/appdetails?appids=${steamAppId}&l=english`,
      {
        headers: {
          'User-Agent': 'FateTide/1.0 (https://fatetide.fun)',
          Accept: 'application/json',
        },
        next: { revalidate: 21600 },
        signal: AbortSignal.timeout(4000),
      }
    );
    if (!res.ok) return null;

    const json = (await res.json()) as RawSteamAppResponse;
    const entry = json[String(steamAppId)];
    if (!entry?.success || !entry.data) return null;

    const d = entry.data;
    const screenshots = (d.screenshots ?? [])
      .slice(0, 4)
      .filter((s) => Boolean(s.path_thumbnail || s.path_full))
      .map((s, idx) => ({
        id: s.id ?? idx,
        thumbnail: s.path_thumbnail ?? s.path_full ?? '',
        full: s.path_full ?? s.path_thumbnail ?? '',
      }));

    return {
      headerImage: d.header_image ?? null,
      shortDescription: d.short_description ? stripHtml(d.short_description) : '',
      developers: Array.isArray(d.developers) ? d.developers.filter(Boolean) : [],
      publishers: Array.isArray(d.publishers) ? d.publishers.filter(Boolean) : [],
      releaseDate: d.release_date?.date ?? null,
      genres: (d.genres ?? []).map((g) => g.description ?? '').filter(Boolean),
      metacriticScore:
        typeof d.metacritic?.score === 'number' && d.metacritic.score > 0
          ? d.metacritic.score
          : null,
      metacriticUrl: d.metacritic?.url ?? null,
      platforms: {
        windows: Boolean(d.platforms?.windows),
        mac: Boolean(d.platforms?.mac),
        linux: Boolean(d.platforms?.linux),
      },
      screenshots,
      recommendationsTotal:
        typeof d.recommendations?.total === 'number' ? d.recommendations.total : null,
    };
  } catch {
    return null;
  }
}
