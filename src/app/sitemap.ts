import type { MetadataRoute } from 'next';
import { getSitemapEntries } from '@/lib/db';
import { getSiteUrl } from '@/lib/slug';

export const dynamic = 'force-dynamic';

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = getSiteUrl();
  const now = new Date();
  const { articles, games, shows, genres, networks, codeGames, episodes, deals } = getSitemapEntries();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${siteUrl}/`, lastModified: now, changeFrequency: 'hourly', priority: 1.0 },
    { url: `${siteUrl}/patches`, lastModified: now, changeFrequency: 'hourly', priority: 0.9 },
    { url: `${siteUrl}/codes`, lastModified: now, changeFrequency: 'daily', priority: 0.9 },
    { url: `${siteUrl}/calendar`, lastModified: now, changeFrequency: 'hourly', priority: 0.9 },
    { url: `${siteUrl}/deals`, lastModified: now, changeFrequency: 'hourly', priority: 0.85 },
    { url: `${siteUrl}/games`, lastModified: now, changeFrequency: 'daily', priority: 0.8 },
    { url: `${siteUrl}/shows`, lastModified: now, changeFrequency: 'daily', priority: 0.8 },
    { url: `${siteUrl}/methodology`, lastModified: now, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${siteUrl}/privacy`, lastModified: now, changeFrequency: 'monthly', priority: 0.3 },
  ];

  const articleRoutes: MetadataRoute.Sitemap = articles.map((a) => ({
    url: `${siteUrl}/patches/${a.slug}`,
    lastModified: new Date(a.verified_at || now),
    changeFrequency: 'daily',
    priority: 0.85,
  }));

  const codeRoutes: MetadataRoute.Sitemap = codeGames.map((c) => ({
    url: `${siteUrl}/codes/${c.game_slug}`,
    lastModified: new Date(c.last_verified_at || now),
    changeFrequency: 'daily',
    priority: 0.85,
  }));

  const genreRoutes: MetadataRoute.Sitemap = genres.map((g) => ({
    url: `${siteUrl}/games/genre/${g.slug}`,
    lastModified: now,
    changeFrequency: 'daily',
    priority: 0.75,
  }));

  const networkRoutes: MetadataRoute.Sitemap = networks.map((n) => ({
    url: `${siteUrl}/shows/network/${n.slug}`,
    lastModified: now,
    changeFrequency: 'daily',
    priority: 0.75,
  }));

  const gameRoutes: MetadataRoute.Sitemap = games.map((g) => ({
    url: `${siteUrl}/games/${g.slug}`,
    lastModified: new Date(g.updated_at || now),
    changeFrequency: 'daily',
    priority: 0.75,
  }));

  const showRoutes: MetadataRoute.Sitemap = shows.map((s) => ({
    url: `${siteUrl}/shows/${s.slug}`,
    lastModified: new Date(s.updated_at || now),
    changeFrequency: 'daily',
    priority: 0.75,
  }));

  const episodeRoutes: MetadataRoute.Sitemap = episodes.map((ep) => ({
    url: `${siteUrl}/shows/${ep.show_slug}/s${ep.season}e${ep.episode}`,
    lastModified: new Date(ep.updated_at || now),
    changeFrequency: 'daily',
    priority: 0.7,
  }));

  const dealRoutes: MetadataRoute.Sitemap = deals.map((d) => ({
    url: `${siteUrl}/deals/${d.game_slug}`,
    lastModified: new Date(d.checked_at || now),
    changeFrequency: 'daily',
    priority: 0.75,
  }));

  return [
    ...staticRoutes,
    ...articleRoutes,
    ...codeRoutes,
    ...genreRoutes,
    ...networkRoutes,
    ...gameRoutes,
    ...showRoutes,
    ...episodeRoutes,
    ...dealRoutes,
  ];
}
