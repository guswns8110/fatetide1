import { NextResponse } from 'next/server';
import { getLatestArticles } from '@/lib/db';
import { getSiteUrl } from '@/lib/slug';

export const dynamic = 'force-dynamic';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export async function GET() {
  const siteUrl = getSiteUrl();
  const articles = getLatestArticles(30);
  const lastBuildDate = articles[0]
    ? new Date(articles[0].published_at).toUTCString()
    : new Date().toUTCString();

  const itemsXml = articles
    .map((article) => {
      const url = `${siteUrl}/patches/${article.slug}`;
      const pubDate = new Date(article.published_at).toUTCString();
      const category = article.article_type === 'release_brief' ? 'Official News' : 'Patch Notes';
      return [
        '    <item>',
        `      <title>${escapeXml(article.title)}</title>`,
        `      <link>${escapeXml(url)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(url)}</guid>`,
        `      <pubDate>${pubDate}</pubDate>`,
        `      <category>${escapeXml(category)}</category>`,
        `      <description>${escapeXml(article.seo_description)}</description>`,
        '    </item>',
      ].join('\n');
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>FateTide — Live Gaming Guides, Patch Notes &amp; Official News</title>
    <link>${escapeXml(siteUrl)}</link>
    <description>Automated, fact-verified gaming patch notes, official news briefs, OTT episode countdowns, and PC game deals.</description>
    <language>en-us</language>
    <lastBuildDate>${lastBuildDate}</lastBuildDate>
    <atom:link href="${escapeXml(`${siteUrl}/feed.xml`)}" rel="self" type="application/rss+xml" />
${itemsXml}
  </channel>
</rss>`;

  return new NextResponse(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=900, stale-while-revalidate=1800',
    },
  });
}
