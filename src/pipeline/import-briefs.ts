import fs from 'node:fs';
import path from 'node:path';
import {
  articleHashExists,
  checkpointDatabase,
  createPipelineRun,
  finishPipelineRun,
  insertAutoArticle,
} from '@/lib/db';
import { extractExcerpt, slugify } from '@/lib/slug';
import type {
  ArticleFaq,
  ArticleHighlight,
  ArticleImage,
  ArticleSection,
  ArticleType,
  SynthesizedPatch,
} from '@/lib/types';
import { pingIndexNow } from './indexnow';
import { resolveArticleMedia } from './media-fetcher';
import { evaluateArticleQuality } from './quality-gate';

interface AgentBriefInput {
  entityId: number;
  entitySlug: string;
  gameTitle: string;
  articleType: ArticleType;
  steamAppId?: number | null;
  sourceGid?: string | null;
  sourceUrl: string;
  sourceHash: string;
  announcementTitle: string;
  publishedAtIso: string;
  rawExcerpt?: string;
  cleanContent?: string;
  heroImageUrl?: string | null;
  galleryImages?: ArticleImage[];
  sections?: ArticleSection[];
  readingTimeMin?: number;
  isOriginalEditorial?: boolean;
  versionLabel: string;
  seoTitle: string;
  seoDescription: string;
  tldr: string[];
  highlights: ArticleHighlight[];
  playerImpact: string;
  faqs: ArticleFaq[];
}

function estimateReadingTimeMinutes(item: AgentBriefInput): number {
  if (typeof item.readingTimeMin === 'number' && item.readingTimeMin >= 1) {
    return Math.round(item.readingTimeMin);
  }
  const chunks: string[] = [
    ...item.tldr,
    item.playerImpact,
    ...item.highlights.map((h) => h.summary),
    ...item.faqs.map((f) => `${f.question} ${f.answer}`),
  ];
  for (const s of item.sections ?? []) {
    chunks.push(s.heading, ...(s.paragraphs ?? []), ...(s.bullets ?? []));
  }
  const wordCount = chunks.join(' ').trim().split(/\s+/).filter(Boolean).length;
  return Math.max(2, Math.ceil(wordCount / 200));
}

function parseArgs(): { inPath: string; aiMode: string } {
  let inPath = path.resolve(process.cwd(), 'data', 'agent-briefs.json');
  let aiMode = 'antigravity-editorial';

  for (const arg of process.argv.slice(2)) {
    if (arg.startsWith('--in=')) {
      const custom = arg.slice('--in='.length).trim();
      if (custom) inPath = path.isAbsolute(custom) ? custom : path.resolve(process.cwd(), custom);
    } else if (arg.startsWith('--ai-mode=')) {
      const customMode = arg.slice('--ai-mode='.length).trim();
      if (customMode) aiMode = customMode;
    }
  }

  return { inPath, aiMode };
}

async function main(): Promise<void> {
  const { inPath, aiMode } = parseArgs();

  if (!fs.existsSync(inPath)) {
    throw new Error(`Input file not found: ${inPath}`);
  }

  const rawJson = JSON.parse(fs.readFileSync(inPath, 'utf-8')) as
    | AgentBriefInput[]
    | { briefs?: AgentBriefInput[] };
  const items = Array.isArray(rawJson) ? rawJson : (rawJson.briefs ?? []);

  if (items.length === 0) {
    console.log('[import-briefs] No briefs found in input file.');
    return;
  }

  const runId = createPipelineRun(aiMode);
  let articlesPublished = 0;
  let articlesHeld = 0;
  let skippedDuplicates = 0;
  const results: Array<{ slug: string; status: string; score: number; notes: string }> = [];
  const publishedSlugs: string[] = [];

  try {
    for (const item of items) {
      if (!item.sourceHash || !item.sourceUrl || !item.entityId) {
        articlesHeld += 1;
        results.push({
          slug: 'invalid-entry',
          status: 'held',
          score: 0,
          notes: 'missing required fields (entityId/sourceUrl/sourceHash)',
        });
        continue;
      }

      if (articleHashExists(item.sourceHash)) {
        skippedDuplicates += 1;
        continue;
      }

      const synthesized: SynthesizedPatch = {
        versionLabel: item.versionLabel?.trim() || 'Update',
        seoTitle: item.seoTitle.trim(),
        seoDescription: item.seoDescription.trim(),
        tldr: item.tldr.map((t) => t.trim()).filter(Boolean),
        highlights: item.highlights.filter((h) => h && h.summary?.trim()),
        playerImpact: item.playerImpact.trim(),
        faqs: item.faqs.filter((f) => f && f.question?.trim() && f.answer?.trim()),
        aiMode,
      };

      const sourceBodyForCheck = item.cleanContent?.trim() || item.rawExcerpt?.trim() || '';
      const quality = evaluateArticleQuality(synthesized, sourceBodyForCheck);
      const dateSlugPart = (item.publishedAtIso || new Date().toISOString()).slice(0, 10);
      const slug = slugify(`${item.entitySlug}-${item.announcementTitle}-${dateSlugPart}`, 84);

      let heroImageUrl = item.heroImageUrl ?? null;
      let galleryImages = Array.isArray(item.galleryImages) ? item.galleryImages : [];
      if (heroImageUrl && heroImageUrl.startsWith('/')) {
        const localAssetPath = path.join(process.cwd(), 'public', heroImageUrl.replace(/^\/+/, ''));
        if (!fs.existsSync(localAssetPath)) {
          console.warn(`[import-briefs] WARNING: Local hero asset missing: ${localAssetPath}`);
        }
      }
      if (!heroImageUrl && galleryImages.length === 0) {
        const fetched = await resolveArticleMedia({
          articleType: item.articleType === 'release_brief' ? 'release_brief' : 'patch_notes',
          gameTitle: item.gameTitle,
          announcementTitle: item.announcementTitle,
          steamAppId: item.steamAppId,
          rawContent: sourceBodyForCheck,
          sourceUrl: item.sourceUrl,
        });
        heroImageUrl = fetched.heroImageUrl;
        galleryImages = fetched.galleryImages;
      }

      const sections = Array.isArray(item.sections)
        ? item.sections.filter((s) => s && s.heading?.trim() && Array.isArray(s.paragraphs) && s.paragraphs.length > 0)
        : [];
      for (const s of sections) {
        if (s.imageUrl && s.imageUrl.startsWith('/')) {
          const localInlinePath = path.join(process.cwd(), 'public', s.imageUrl.replace(/^\/+/, ''));
          if (!fs.existsSync(localInlinePath)) {
            console.warn(`[import-briefs] WARNING: Local section asset missing: ${localInlinePath}`);
          }
        }
      }
      const isOriginalEditorial = Boolean(item.isOriginalEditorial || sections.length > 0);
      const readingTimeMin = estimateReadingTimeMinutes(item);

      const inserted = insertAutoArticle({
        entity_id: item.entityId,
        article_type: item.articleType === 'release_brief' ? 'release_brief' : 'patch_notes',
        locale: 'en',
        slug,
        title: synthesized.seoTitle,
        seo_title: synthesized.seoTitle,
        seo_description: synthesized.seoDescription,
        source_gid: item.sourceGid ?? null,
        source_url: item.sourceUrl,
        source_hash: item.sourceHash,
        version_label: synthesized.versionLabel,
        tldr: synthesized.tldr,
        highlights: synthesized.highlights,
        player_impact: synthesized.playerImpact,
        faqs: synthesized.faqs,
        raw_excerpt:
          item.rawExcerpt?.trim() || extractExcerpt(item.cleanContent || '', 520),
        hero_image_url: heroImageUrl,
        gallery_images: galleryImages,
        sections,
        reading_time_min: readingTimeMin,
        is_original_editorial: isOriginalEditorial,
        ai_mode: aiMode,
        quality_score: quality.score,
        quality_notes: quality.notes,
        status: quality.status,
        published_at: item.publishedAtIso || new Date().toISOString(),
      });

      results.push({
        slug: inserted.slug,
        status: quality.status,
        score: quality.score,
        notes: quality.notes,
      });

      if (quality.status === 'published') {
        articlesPublished += 1;
        publishedSlugs.push(inserted.slug);
      } else {
        articlesHeld += 1;
      }
    }

    const idxRes =
      publishedSlugs.length > 0
        ? await pingIndexNow(publishedSlugs.map((s) => `/patches/${s}`))
        : { sent: false, message: 'no new URLs' };

    const notes = `${aiMode}: imported=${items.length}, published=${articlesPublished}, held=${articlesHeld}, dup_skipped=${skippedDuplicates} | indexnow: ${idxRes.message}`;

    finishPipelineRun(runId, {
      status: 'completed',
      items_fetched: items.length,
      articles_published: articlesPublished,
      articles_held: articlesHeld,
      deals_synced: 0,
      events_synced: 0,
      notes,
    });
    checkpointDatabase();

    console.log(
      JSON.stringify(
        {
          runId,
          status: 'completed',
          aiMode,
          articlesPublished,
          articlesHeld,
          skippedDuplicates,
          publishedSlugs,
          results,
          indexNow: idxRes.message,
        },
        null,
        2
      )
    );
  } catch (err) {
    finishPipelineRun(runId, {
      status: 'failed',
      items_fetched: items.length,
      articles_published: articlesPublished,
      articles_held: articlesHeld,
      deals_synced: 0,
      events_synced: 0,
      notes: err instanceof Error ? err.message : String(err),
    });
    throw err;
  }
}

main().catch((err) => {
  console.error('[import-briefs] Fatal error:', err);
  process.exit(1);
});
