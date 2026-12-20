import fs from 'node:fs';
import path from 'node:path';
import { articleHashExists } from '@/lib/db';
import { extractExcerpt } from '@/lib/slug';
import type { ArticleImage, ArticleType } from '@/lib/types';
import { syncCheapSharkDeals } from './collectors/cheapshark';
import { syncRedeemCodes } from './collectors/codes';
import { collectOfficialRssCandidates } from './collectors/rss';
import {
  collectSteamPatchCandidates,
  seedSteamEntitiesAndPlayers,
} from './collectors/steam';
import { syncTvMazeSchedule } from './collectors/tvmaze';
import { resolveArticleMedia } from './media-fetcher';

export interface PendingCandidate {
  entityId: number;
  entitySlug: string;
  gameTitle: string;
  articleType: ArticleType;
  steamAppId?: number | null;
  sourceGid: string;
  sourceUrl: string;
  sourceHash: string;
  announcementTitle: string;
  publishedAtIso: string;
  cleanContent: string;
  rawExcerpt: string;
  heroImageUrl?: string | null;
  galleryImages?: ArticleImage[];
  rssImages?: string[];
  rawContentForMedia?: string;
}

function parseArgs(): { limit: number; outPath: string; skipMeta: boolean } {
  let limit = 3;
  let outPath = path.resolve(process.cwd(), 'data', 'pending-candidates.json');
  let skipMeta = false;

  for (const arg of process.argv.slice(2)) {
    if (arg.startsWith('--limit=')) {
      const n = Number.parseInt(arg.slice('--limit='.length), 10);
      if (Number.isFinite(n) && n > 0 && n <= 20) limit = n;
    } else if (arg.startsWith('--out=')) {
      const custom = arg.slice('--out='.length).trim();
      if (custom) outPath = path.isAbsolute(custom) ? custom : path.resolve(process.cwd(), custom);
    } else if (arg === '--skip-meta') {
      skipMeta = true;
    }
  }

  return { limit, outPath, skipMeta };
}

async function main(): Promise<void> {
  const { limit, outPath, skipMeta } = parseArgs();

  console.log(`[export-pending] Syncing sources (limit=${limit}, skipMeta=${skipMeta})...`);

  const appMap = await seedSteamEntitiesAndPlayers();
  const [steamCandidates, rssCandidates] = await Promise.all([
    collectSteamPatchCandidates(appMap),
    collectOfficialRssCandidates(4),
  ]);

  let dealsSynced = 0;
  let eventsSynced = 0;
  let codesSynced = 0;

  if (!skipMeta) {
    const [dealRes, showRes] = await Promise.all([
      syncCheapSharkDeals().catch((err) => {
        console.warn('[export-pending] Deals sync warning:', err instanceof Error ? err.message : String(err));
        return { fetched: 0, synced: 0 };
      }),
      syncTvMazeSchedule(7).catch((err) => {
        console.warn('[export-pending] TVMaze sync warning:', err instanceof Error ? err.message : String(err));
        return { fetched: 0, synced: 0 };
      }),
    ]);
    const codeRes = syncRedeemCodes();
    dealsSynced = dealRes.synced;
    eventsSynced = showRes.synced;
    codesSynced = codeRes.seeded + codeRes.extracted;
  }

  const unseenSteam: PendingCandidate[] = steamCandidates
    .filter((c) => !articleHashExists(c.sourceHash))
    .map((c) => ({
      entityId: c.entityId,
      entitySlug: c.seed.slug,
      gameTitle: c.seed.title,
      articleType: 'patch_notes',
      steamAppId: c.seed.appId,
      sourceGid: c.gid,
      sourceUrl: c.url,
      sourceHash: c.sourceHash,
      announcementTitle: c.title,
      publishedAtIso: c.dateIso,
      cleanContent: c.cleanContent.slice(0, 5000),
      rawExcerpt: extractExcerpt(c.cleanContent, 520),
      rawContentForMedia: c.rawContent,
    }));

  const unseenRss: PendingCandidate[] = rssCandidates
    .filter((c) => !articleHashExists(c.sourceHash))
    .map((c) => ({
      entityId: c.entityId,
      entitySlug: c.source.slug,
      gameTitle: c.source.title,
      articleType: 'release_brief',
      sourceGid: c.gid,
      sourceUrl: c.url,
      sourceHash: c.sourceHash,
      announcementTitle: c.title,
      publishedAtIso: c.dateIso,
      cleanContent: c.cleanContent.slice(0, 5000),
      rawExcerpt: extractExcerpt(c.cleanContent, 520),
      rssImages: c.rssImages,
    }));

  // Mix Steam patch notes and official RSS news (e.g., for limit=3 => 2 Steam + 1 RSS)
  const selected: PendingCandidate[] = [];
  const rssTarget = limit >= 3 ? Math.max(1, Math.floor(limit / 3)) : 0;
  const steamTarget = Math.max(1, limit - rssTarget);

  for (const item of unseenSteam) {
    if (selected.length >= steamTarget) break;
    selected.push(item);
  }
  for (const item of unseenRss) {
    if (selected.length >= limit) break;
    selected.push(item);
  }
  // Fill remaining slots from Steam if RSS had fewer unseen items
  if (selected.length < limit) {
    const pickedHashes = new Set(selected.map((s) => s.sourceHash));
    for (const item of unseenSteam) {
      if (selected.length >= limit) break;
      if (pickedHashes.has(item.sourceHash)) continue;
      selected.push(item);
    }
  }

  // Attach official hero & gallery images only for the selected candidates
  const enrichedSelected: PendingCandidate[] = [];
  for (const item of selected) {
    const media = await resolveArticleMedia({
      articleType: item.articleType,
      gameTitle: item.gameTitle,
      announcementTitle: item.announcementTitle,
      steamAppId: item.steamAppId,
      rawContent: item.rawContentForMedia ?? item.rawExcerpt,
      sourceUrl: item.sourceUrl,
      rssImages: item.rssImages,
    });
    const { rawContentForMedia: _discard, rssImages: _discardRss, ...cleanItem } = item;
    void _discard;
    void _discardRss;
    enrichedSelected.push({
      ...cleanItem,
      heroImageUrl: media.heroImageUrl,
      galleryImages: media.galleryImages,
    });
  }

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(
    outPath,
    JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        metaSynced: { dealsSynced, eventsSynced, codesSynced },
        unseenCounts: { steam: unseenSteam.length, rss: unseenRss.length },
        candidates: enrichedSelected,
      },
      null,
      2
    ),
    'utf-8'
  );

  console.log(
    JSON.stringify(
      {
        outPath,
        metaSynced: { dealsSynced, eventsSynced, codesSynced },
        unseenCounts: { steam: unseenSteam.length, rss: unseenRss.length },
        exportedCount: enrichedSelected.length,
        candidates: enrichedSelected.map((c) => ({
          gameTitle: c.gameTitle,
          articleType: c.articleType,
          announcementTitle: c.announcementTitle,
          heroImage: Boolean(c.heroImageUrl),
          galleryCount: c.galleryImages?.length ?? 0,
        })),
      },
      null,
      2
    )
  );
}

main().catch((err) => {
  console.error('[export-pending] Fatal error:', err);
  process.exit(1);
});
