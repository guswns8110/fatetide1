import { getRecentAllArticles, updateArticleMedia } from '@/lib/db';
import { safeJsonParse } from '@/lib/slug';
import type { ArticleImage } from '@/lib/types';
import { resolveArticleMedia } from './media-fetcher';

async function backfillAllArticleMedia(): Promise<void> {
  const articles = getRecentAllArticles(200);
  console.log(`[backfill-media] Checking ${articles.length} articles...`);

  let updated = 0;
  let skipped = 0;
  let withHero = 0;

  for (const article of articles) {
    const existingGallery = safeJsonParse<ArticleImage[]>(article.gallery_images_json, []);
    if (article.hero_image_url && existingGallery.length > 0) {
      skipped += 1;
      withHero += 1;
      continue;
    }

    const media = await resolveArticleMedia({
      articleType: article.article_type,
      gameTitle: article.entity_title,
      announcementTitle: article.title,
      steamAppId: article.entity_steam_app_id,
      rawContent: article.raw_excerpt,
      sourceUrl: article.source_url,
    });

    updateArticleMedia(article.id, media.heroImageUrl, media.galleryImages);
    updated += 1;
    if (media.heroImageUrl) withHero += 1;

    console.log(
      `  [${updated}] ${article.entity_title} | hero=${media.heroImageUrl ? 'yes' : 'none'} | gallery=${media.galleryImages.length}`
    );

    // Gentle delay between storefront/editorial fetches
    await new Promise((r) => setTimeout(r, 120));
  }

  console.log(
    JSON.stringify(
      {
        totalChecked: articles.length,
        updated,
        skipped,
        withHero,
      },
      null,
      2
    )
  );
}

backfillAllArticleMedia().catch((err) => {
  console.error('[backfill-media] Fatal error:', err);
  process.exit(1);
});
