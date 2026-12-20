import { NextResponse } from 'next/server';
import { getRecentArticlesForNewsSitemap } from '@/lib/db';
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
  const articles = getRecentArticlesForNewsSitemap(72);

  const urlsXml = articles
    .map((article) => {
      const url = `${siteUrl}/patches/${article.slug}`;
      return [
        '  <url>',
        `    <loc>${escapeXml(url)}</loc>`,
        '    <news:news>',
        '      <news:publication>',
        '        <news:name>FateTide</news:name>',
        '        <news:language>en</news:language>',
        '      </news:publication>',
        `      <news:publication_date>${new Date(article.published_at).toISOString()}</news:publication_date>`,
        `      <news:title>${escapeXml(article.title)}</news:title>`,
        '    </news:news>',
        '  </url>',
      ].join('\n');
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
${urlsXml}
</urlset>`;

  return new NextResponse(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=900, stale-while-revalidate=1800',
    },
  });
}
