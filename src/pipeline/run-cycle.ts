import {
  articleHashExists,
  checkpointDatabase,
  createPipelineRun,
  finishPipelineRun,
  insertAutoArticle,
} from '@/lib/db';
import { extractExcerpt, slugify } from '@/lib/slug';
import { synthesizePatchArticle } from './ai-synthesizer';
import { syncCheapSharkDeals } from './collectors/cheapshark';
import { syncRedeemCodes } from './collectors/codes';
import { collectOfficialRssCandidates } from './collectors/rss';
import {
  collectSteamPatchCandidates,
  seedSteamEntitiesAndPlayers,
} from './collectors/steam';
import { syncTvMazeSchedule } from './collectors/tvmaze';
import { pingIndexNow } from './indexnow';
import { resolveArticleMedia } from './media-fetcher';
import { evaluateArticleQuality } from './quality-gate';

export type PipelineScope = 'all' | 'steam' | 'rss' | 'deals' | 'shows' | 'codes';

export interface RunCycleOptions {
  limit?: number;
  only?: PipelineScope;
  triggerSource?: string;
}

export interface RunCycleSummary {
  runId: number;
  status: 'completed' | 'partial' | 'failed';
  itemsFetched: number;
  articlesPublished: number;
  articlesHeld: number;
  articlesSkippedDuplicate: number;
  dealsSynced: number;
  eventsSynced: number;
  codesSynced: number;
  publishedSlugs: string[];
  notes: string[];
}

export async function runAutoPublishCycle(
  options: RunCycleOptions = {}
): Promise<RunCycleSummary> {
  const limit = Math.max(1, Math.min(50, options.limit ?? 12));
  const only: PipelineScope = options.only ?? 'all';
  const triggerSource = options.triggerSource ?? 'cli';

  const runId = createPipelineRun(triggerSource);
  let itemsFetched = 0;
  let articlesPublished = 0;
  let articlesHeld = 0;
  let articlesSkippedDuplicate = 0;
  let dealsSynced = 0;
  let eventsSynced = 0;
  let codesSynced = 0;
  const publishedSlugs: string[] = [];
  const notes: string[] = [];
  let hadError = false;

  try {
    // 1. Steam Games (100 seeds) + Live Concurrent Players + Patch Notes Briefs
    if (only === 'all' || only === 'steam') {
      try {
        console.log('[DropPulse] Syncing 100 Steam games & concurrent player counts...');
        const appMap = await seedSteamEntitiesAndPlayers();
        const candidates = await collectSteamPatchCandidates(appMap);
        itemsFetched += candidates.length;
        console.log(`[DropPulse] Found ${candidates.length} Steam announcement candidates.`);

        let generated = 0;
        const steamCap = only === 'all' ? Math.max(4, Math.ceil(limit * 0.65)) : limit;
        for (const candidate of candidates) {
          if (generated >= steamCap) break;
          if (articleHashExists(candidate.sourceHash)) {
            articlesSkippedDuplicate += 1;
            continue;
          }

          const synthesized = await synthesizePatchArticle({
            gameTitle: candidate.seed.title,
            announcementTitle: candidate.title,
            cleanContent: candidate.cleanContent,
            sourceUrl: candidate.url,
            publishedAtIso: candidate.dateIso,
          });

          const quality = evaluateArticleQuality(synthesized, candidate.cleanContent);
          const dateSlugPart = candidate.dateIso.slice(0, 10);
          const slug = slugify(`${candidate.seed.slug}-${candidate.title}-${dateSlugPart}`, 84);
          const media = await resolveArticleMedia({
            articleType: 'patch_notes',
            gameTitle: candidate.seed.title,
            announcementTitle: candidate.title,
            steamAppId: candidate.seed.appId,
            rawContent: candidate.rawContent,
            sourceUrl: candidate.url,
          });

          const inserted = insertAutoArticle({
            entity_id: candidate.entityId,
            article_type: 'patch_notes',
            locale: 'en',
            slug,
            title: synthesized.seoTitle,
            seo_title: synthesized.seoTitle,
            seo_description: synthesized.seoDescription,
            source_gid: candidate.gid,
            source_url: candidate.url,
            source_hash: candidate.sourceHash,
            version_label: synthesized.versionLabel,
            tldr: synthesized.tldr,
            highlights: synthesized.highlights,
            player_impact: synthesized.playerImpact,
            faqs: synthesized.faqs,
            raw_excerpt: extractExcerpt(candidate.cleanContent, 520),
            hero_image_url: media.heroImageUrl,
            gallery_images: media.galleryImages,
            ai_mode: synthesized.aiMode,
            quality_score: quality.score,
            quality_notes: quality.notes,
            status: quality.status,
            published_at: candidate.dateIso,
          });

          generated += 1;
          if (quality.status === 'published') {
            articlesPublished += 1;
            publishedSlugs.push(inserted.slug);
          } else {
            articlesHeld += 1;
          }
        }

        notes.push(
          `steam: candidates=${candidates.length}, new_gen=${generated}, dup_skipped=${articlesSkippedDuplicate}`
        );
      } catch (err) {
        hadError = true;
        const msg = err instanceof Error ? err.message : String(err);
        console.error('[DropPulse] Steam collector error:', msg);
        notes.push(`steam_error: ${msg}`);
      }
    }

    // 2. Official Gaming & Anime RSS Newsrooms
    if (only === 'all' || only === 'rss') {
      try {
        console.log('[DropPulse] Syncing official RSS newsrooms...');
        const rssCandidates = await collectOfficialRssCandidates(3);
        itemsFetched += rssCandidates.length;

        let rssGenerated = 0;
        const rssCap = only === 'all' ? Math.max(3, Math.floor(limit * 0.45)) : limit;
        for (const candidate of rssCandidates) {
          if (rssGenerated >= rssCap) break;
          if (articleHashExists(candidate.sourceHash)) {
            articlesSkippedDuplicate += 1;
            continue;
          }

          const synthesized = await synthesizePatchArticle({
            gameTitle: candidate.source.title,
            announcementTitle: candidate.title,
            cleanContent: candidate.cleanContent,
            sourceUrl: candidate.url,
            publishedAtIso: candidate.dateIso,
          });

          const quality = evaluateArticleQuality(synthesized, candidate.cleanContent);
          const dateSlugPart = candidate.dateIso.slice(0, 10);
          const slug = slugify(`${candidate.source.slug}-${candidate.title}-${dateSlugPart}`, 84);
          const media = await resolveArticleMedia({
            articleType: 'release_brief',
            gameTitle: candidate.source.title,
            announcementTitle: candidate.title,
            sourceUrl: candidate.url,
            rssImages: candidate.rssImages,
          });

          const inserted = insertAutoArticle({
            entity_id: candidate.entityId,
            article_type: 'release_brief',
            locale: 'en',
            slug,
            title: synthesized.seoTitle,
            seo_title: synthesized.seoTitle,
            seo_description: synthesized.seoDescription,
            source_gid: candidate.gid,
            source_url: candidate.url,
            source_hash: candidate.sourceHash,
            version_label: 'Official News',
            tldr: synthesized.tldr,
            highlights: synthesized.highlights,
            player_impact: synthesized.playerImpact,
            faqs: synthesized.faqs,
            raw_excerpt: extractExcerpt(candidate.cleanContent, 520),
            hero_image_url: media.heroImageUrl,
            gallery_images: media.galleryImages,
            ai_mode: synthesized.aiMode,
            quality_score: quality.score,
            quality_notes: quality.notes,
            status: quality.status,
            published_at: candidate.dateIso,
          });

          rssGenerated += 1;
          if (quality.status === 'published') {
            articlesPublished += 1;
            publishedSlugs.push(inserted.slug);
          } else {
            articlesHeld += 1;
          }
        }

        notes.push(`rss: candidates=${rssCandidates.length}, new_gen=${rssGenerated}`);
      } catch (err) {
        hadError = true;
        const msg = err instanceof Error ? err.message : String(err);
        console.error('[DropPulse] RSS collector error:', msg);
        notes.push(`rss_error: ${msg}`);
      }
    }

    // 3. CheapShark PC Game Deals
    if (only === 'all' || only === 'deals') {
      try {
        console.log('[DropPulse] Syncing CheapShark PC game deals...');
        const dealRes = await syncCheapSharkDeals();
        itemsFetched += dealRes.fetched;
        dealsSynced = dealRes.synced;
        notes.push(`deals: fetched=${dealRes.fetched}, synced=${dealRes.synced}`);
      } catch (err) {
        hadError = true;
        const msg = err instanceof Error ? err.message : String(err);
        console.error('[DropPulse] CheapShark collector error:', msg);
        notes.push(`deals_error: ${msg}`);
      }
    }

    // 4. TVMaze Global OTT / TV Airing Schedule
    if (only === 'all' || only === 'shows') {
      try {
        console.log('[DropPulse] Syncing TVMaze 7-day OTT/TV schedule...');
        const showRes = await syncTvMazeSchedule(7);
        itemsFetched += showRes.fetched;
        eventsSynced = showRes.synced;
        notes.push(`shows: fetched=${showRes.fetched}, synced=${showRes.synced}`);
      } catch (err) {
        hadError = true;
        const msg = err instanceof Error ? err.message : String(err);
        console.error('[DropPulse] TVMaze collector error:', msg);
        notes.push(`shows_error: ${msg}`);
      }
    }

    // 5. Redeem Codes Tracker & Auto-Expiry
    if (only === 'all' || only === 'codes') {
      try {
        console.log('[DropPulse] Syncing redeem codes & auto-expiry...');
        const codeRes = syncRedeemCodes();
        codesSynced = codeRes.seeded + codeRes.extracted;
        notes.push(
          `codes: seeded=${codeRes.seeded}, extracted=${codeRes.extracted}, expired=${codeRes.expired}`
        );
      } catch (err) {
        hadError = true;
        const msg = err instanceof Error ? err.message : String(err);
        console.error('[DropPulse] Redeem codes sync error:', msg);
        notes.push(`codes_error: ${msg}`);
      }
    }

    // 6. Optional IndexNow Ping for newly published articles
    if (publishedSlugs.length > 0) {
      const idxResult = await pingIndexNow(publishedSlugs.map((s) => `/patches/${s}`));
      notes.push(`indexnow: ${idxResult.message}`);
    }

    const status: 'completed' | 'partial' | 'failed' = hadError
      ? articlesPublished + dealsSynced + eventsSynced + codesSynced > 0
        ? 'partial'
        : 'failed'
      : 'completed';

    finishPipelineRun(runId, {
      status,
      items_fetched: itemsFetched,
      articles_published: articlesPublished,
      articles_held: articlesHeld,
      deals_synced: dealsSynced,
      events_synced: eventsSynced,
      notes: notes.join(' | '),
    });
    checkpointDatabase();

    console.log(`[DropPulse] Run #${runId} ${status}:`, notes.join(' | '));

    return {
      runId,
      status,
      itemsFetched,
      articlesPublished,
      articlesHeld,
      articlesSkippedDuplicate,
      dealsSynced,
      eventsSynced,
      codesSynced,
      publishedSlugs,
      notes,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    finishPipelineRun(runId, {
      status: 'failed',
      items_fetched: itemsFetched,
      articles_published: articlesPublished,
      articles_held: articlesHeld,
      deals_synced: dealsSynced,
      events_synced: eventsSynced,
      notes: msg,
    });
    throw err;
  }
}

function parseCliArgs(): { limit: number; only: PipelineScope } {
  let limit = 12;
  let only: PipelineScope = 'all';

  for (const arg of process.argv.slice(2)) {
    if (arg.startsWith('--limit=')) {
      const n = Number.parseInt(arg.slice('--limit='.length), 10);
      if (Number.isFinite(n) && n > 0) limit = n;
    } else if (arg.startsWith('--only=')) {
      const v = arg.slice('--only='.length);
      if (
        v === 'all' ||
        v === 'steam' ||
        v === 'rss' ||
        v === 'deals' ||
        v === 'shows' ||
        v === 'codes'
      ) {
        only = v;
      }
    }
  }
  return { limit, only };
}

const isDirectExecution =
  typeof process !== 'undefined' &&
  Array.isArray(process.argv) &&
  typeof process.argv[1] === 'string' &&
  /run-cycle\.(ts|js|mjs|cjs)$/i.test(process.argv[1]);

if (isDirectExecution) {
  const { limit, only } = parseCliArgs();
  runAutoPublishCycle({ limit, only, triggerSource: 'cli' })
    .then((summary) => {
      console.log(JSON.stringify(summary, null, 2));
      process.exit(summary.status === 'failed' ? 1 : 0);
    })
    .catch((err) => {
      console.error('[DropPulse] Fatal pipeline error:', err);
      process.exit(1);
    });
}
