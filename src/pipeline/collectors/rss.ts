import { upsertMediaEntity } from '@/lib/db';
import { sha256, stripMarkup } from '@/lib/slug';
import type { MediaType } from '@/lib/types';

export interface RssFeedSource {
  id: string;
  slug: string;
  title: string;
  entityType: MediaType;
  feedUrl: string;
  officialUrl: string;
  networkName: string;
  genres: string[];
  popularityScore: number;
}

export const OFFICIAL_RSS_FEEDS: RssFeedSource[] = [
  {
    id: 'ps-blog',
    slug: 'playstation-blog',
    title: 'PlayStation Blog',
    entityType: 'game',
    feedUrl: 'https://blog.playstation.com/feed/',
    officialUrl: 'https://blog.playstation.com/',
    networkName: 'PlayStation',
    genres: ['Console News', 'PlayStation', 'Official'],
    popularityScore: 88,
  },
  {
    id: 'xbox-wire',
    slug: 'xbox-wire',
    title: 'Xbox Wire',
    entityType: 'game',
    feedUrl: 'https://news.xbox.com/en-us/feed/',
    officialUrl: 'https://news.xbox.com/en-us/',
    networkName: 'Xbox',
    genres: ['Console News', 'Xbox', 'Official'],
    popularityScore: 87,
  },
  {
    id: 'steam-news',
    slug: 'steam-platform-news',
    title: 'Steam Platform News',
    entityType: 'game',
    feedUrl: 'https://store.steampowered.com/feeds/news.xml',
    officialUrl: 'https://store.steampowered.com/news/',
    networkName: 'Steam / PC',
    genres: ['PC Gaming', 'Steam', 'Official'],
    popularityScore: 86,
  },
  {
    id: 'ann-us',
    slug: 'anime-news-wire',
    title: 'Anime News Wire',
    entityType: 'show',
    feedUrl: 'https://www.animenewsnetwork.com/all/rss.xml?ann-edition=us',
    officialUrl: 'https://www.animenewsnetwork.com/',
    networkName: 'Anime / Streaming',
    genres: ['Anime', 'Streaming', 'News'],
    popularityScore: 85,
  },
];

export interface RssNewsCandidate {
  entityId: number;
  source: RssFeedSource;
  gid: string;
  title: string;
  url: string;
  dateIso: string;
  cleanContent: string;
  rssImages: string[];
  sourceHash: string;
}

function decodeXmlEntities(text: string): string {
  return text
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_, num) => {
      const code = Number(num);
      return Number.isFinite(code) && code > 0 && code < 65536 ? String.fromCharCode(code) : ' ';
    })
    .trim();
}

function extractTag(block: string, tagName: string): string {
  const re = new RegExp(`<${tagName}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tagName}>`, 'i');
  const match = block.match(re);
  return match ? decodeXmlEntities(match[1]) : '';
}

function extractLink(block: string): string {
  const textLink = extractTag(block, 'link');
  if (textLink && /^https?:\/\//i.test(textLink)) return textLink;
  const atomHref = block.match(/<link[^>]+href=["'](https?:\/\/[^"']+)["'][^>]*\/?>/i);
  return atomHref ? atomHref[1].trim() : '';
}

function extractRssImages(block: string): string[] {
  const urls: string[] = [];
  for (const m of block.matchAll(/<media:(?:content|thumbnail)[^>]+url=["'](https?:\/\/[^"']+)["']/gi)) {
    urls.push(decodeXmlEntities(m[1]));
  }
  for (const m of block.matchAll(/<enclosure[^>]+url=["'](https?:\/\/[^"']+\.(?:jpg|jpeg|png|webp)[^"']*)["']/gi)) {
    urls.push(decodeXmlEntities(m[1]));
  }
  const decodedBlock = decodeXmlEntities(block);
  for (const m of decodedBlock.matchAll(/<img[^>]+src=["'](https?:\/\/[^"']+\.(?:jpg|jpeg|png|webp)[^"']*)["']/gi)) {
    urls.push(m[1]);
  }
  return Array.from(new Set(urls)).slice(0, 4);
}

function parseRssXml(xml: string): Array<{
  title: string;
  link: string;
  guid: string;
  dateIso: string;
  content: string;
  rssImages: string[];
}> {
  const items: Array<{
    title: string;
    link: string;
    guid: string;
    dateIso: string;
    content: string;
    rssImages: string[];
  }> = [];

  const rssBlocks = xml.match(/<item(?:\s[^>]*)?>[\s\S]*?<\/item>/gi) ?? [];
  const atomBlocks = rssBlocks.length === 0 ? (xml.match(/<entry(?:\s[^>]*)?>[\s\S]*?<\/entry>/gi) ?? []) : [];
  const blocks = rssBlocks.length > 0 ? rssBlocks : atomBlocks;

  for (const block of blocks.slice(0, 8)) {
    const title = stripMarkup(extractTag(block, 'title')).replace(/\s+/g, ' ').trim();
    const link = extractLink(block);
    const guid = extractTag(block, 'guid') || extractTag(block, 'id') || link;
    const rawDate =
      extractTag(block, 'pubDate') ||
      extractTag(block, 'updated') ||
      extractTag(block, 'published') ||
      new Date().toISOString();
    const parsedDate = new Date(rawDate);
    const dateIso = Number.isNaN(parsedDate.getTime())
      ? new Date().toISOString()
      : parsedDate.toISOString();

    const bodyRaw =
      extractTag(block, 'content:encoded') ||
      extractTag(block, 'content') ||
      extractTag(block, 'description') ||
      extractTag(block, 'summary');
    const content = stripMarkup(bodyRaw);
    const rssImages = extractRssImages(block);

    if (!title || !link || content.length < 80) continue;
    items.push({ title, link, guid, dateIso, content, rssImages });
  }

  return items;
}

export async function collectOfficialRssCandidates(maxPerFeed = 3): Promise<RssNewsCandidate[]> {
  const results: RssNewsCandidate[] = [];

  await Promise.all(
    OFFICIAL_RSS_FEEDS.map(async (source) => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      try {
        const res = await fetch(source.feedUrl, {
          headers: {
            'User-Agent': 'DropPulse/1.0 (+https://github.com/droppulse-hub)',
            Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9',
          },
          signal: controller.signal,
          cache: 'no-store',
        });
        if (!res.ok) return;

        const xml = await res.text();
        const items = parseRssXml(xml).slice(0, maxPerFeed);
        if (items.length === 0) return;

        const entity = upsertMediaEntity({
          type: source.entityType,
          slug: source.slug,
          title: source.title,
          summary: `Official release announcements and news wire from ${source.title}.`,
          popularity_score: source.popularityScore,
          official_url: source.officialUrl,
          network_name: source.networkName,
          genres: source.genres,
          metadata: { source: 'official-rss', feedUrl: source.feedUrl },
        });

        for (const item of items) {
          results.push({
            entityId: entity.id,
            source,
            gid: item.guid.slice(0, 120),
            title: item.title,
            url: item.link,
            dateIso: item.dateIso,
            cleanContent: item.content,
            rssImages: item.rssImages,
            sourceHash: sha256(`rss:${source.id}:${item.guid}:${item.title}`),
          });
        }
      } catch (err) {
        console.warn(
          `[RSS] Failed ${source.id}:`,
          err instanceof Error ? err.message : String(err)
        );
      } finally {
        clearTimeout(timer);
      }
    })
  );

  return results.sort((a, b) => b.dateIso.localeCompare(a.dateIso));
}
