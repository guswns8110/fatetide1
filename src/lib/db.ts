import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { safeJsonParse, slugify } from './slug';
import type {
  ArticleImage,
  ArticleSection,
  ArticleStatus,
  ArticleType,
  AutoArticleRow,
  AutoArticleWithEntity,
  CodeGameSummary,
  DashboardStats,
  GameDealRow,
  GenreSummary,
  GroupedGameDeal,
  MediaEntity,
  MediaType,
  NetworkSummary,
  PipelineRunRow,
  RedeemCodeRow,
  ReleaseEventRow,
  ReleaseEventWithEntity,
  SearchResults,
} from './types';

let dbInstance: DatabaseSync | null = null;
let initializedPath: string | null = null;

function resolveDbPath(): string {
  const envPath = process.env.DB_PATH?.trim();
  if (envPath) {
    return path.isAbsolute(envPath) ? envPath : path.resolve(process.cwd(), envPath);
  }
  return path.resolve(process.cwd(), 'data', 'droppulse.sqlite');
}

function initSchema(db: DatabaseSync): void {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS media_entities (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL CHECK (type IN ('game', 'show')),
      slug TEXT NOT NULL UNIQUE,
      locale TEXT NOT NULL DEFAULT 'en',
      title TEXT NOT NULL,
      summary TEXT,
      steam_app_id INTEGER,
      tvmaze_id INTEGER,
      popularity_score INTEGER NOT NULL DEFAULT 50,
      current_players INTEGER,
      cover_image_url TEXT,
      official_url TEXT,
      network_name TEXT,
      genres_json TEXT NOT NULL DEFAULT '[]',
      metadata_json TEXT NOT NULL DEFAULT '{}',
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS auto_articles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      entity_id INTEGER NOT NULL,
      article_type TEXT NOT NULL CHECK (article_type IN ('patch_notes', 'release_brief')),
      locale TEXT NOT NULL DEFAULT 'en',
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      seo_title TEXT NOT NULL,
      seo_description TEXT NOT NULL,
      source_gid TEXT,
      source_url TEXT NOT NULL,
      source_hash TEXT NOT NULL UNIQUE,
      version_label TEXT NOT NULL DEFAULT 'Update',
      tldr_json TEXT NOT NULL DEFAULT '[]',
      highlights_json TEXT NOT NULL DEFAULT '[]',
      player_impact TEXT NOT NULL DEFAULT '',
      faqs_json TEXT NOT NULL DEFAULT '[]',
      raw_excerpt TEXT NOT NULL DEFAULT '',
      ai_mode TEXT NOT NULL DEFAULT 'structured-fallback',
      quality_score INTEGER NOT NULL DEFAULT 0,
      quality_notes TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL CHECK (status IN ('published', 'held')) DEFAULT 'held',
      published_at TEXT NOT NULL,
      verified_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (entity_id) REFERENCES media_entities(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS release_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      entity_id INTEGER NOT NULL,
      event_key TEXT NOT NULL UNIQUE,
      event_type TEXT NOT NULL CHECK (event_type IN ('episode', 'game_release')),
      season INTEGER,
      episode INTEGER,
      episode_title TEXT,
      summary TEXT,
      release_at_utc TEXT NOT NULL,
      network_name TEXT,
      official_url TEXT,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (entity_id) REFERENCES media_entities(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS game_deals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      deal_id TEXT NOT NULL UNIQUE,
      entity_id INTEGER,
      steam_app_id INTEGER,
      game_title TEXT NOT NULL,
      game_slug TEXT NOT NULL,
      store_id TEXT NOT NULL,
      store_name TEXT NOT NULL,
      sale_price REAL NOT NULL,
      normal_price REAL NOT NULL,
      savings_pct REAL NOT NULL,
      steam_rating_pct INTEGER,
      deal_rating REAL NOT NULL DEFAULT 0,
      thumb_url TEXT,
      deal_url TEXT NOT NULL,
      checked_at TEXT NOT NULL,
      FOREIGN KEY (entity_id) REFERENCES media_entities(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS pipeline_runs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      trigger_source TEXT NOT NULL,
      started_at TEXT NOT NULL,
      finished_at TEXT,
      status TEXT NOT NULL,
      items_fetched INTEGER NOT NULL DEFAULT 0,
      articles_published INTEGER NOT NULL DEFAULT 0,
      articles_held INTEGER NOT NULL DEFAULT 0,
      deals_synced INTEGER NOT NULL DEFAULT 0,
      events_synced INTEGER NOT NULL DEFAULT 0,
      notes TEXT
    );

    CREATE TABLE IF NOT EXISTS redeem_codes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      entity_id INTEGER,
      game_slug TEXT NOT NULL,
      game_title TEXT NOT NULL,
      code TEXT NOT NULL,
      reward TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('active', 'expired')) DEFAULT 'active',
      how_to_redeem TEXT NOT NULL DEFAULT '',
      source_url TEXT NOT NULL,
      verified_at TEXT NOT NULL,
      expires_at TEXT,
      UNIQUE(game_slug, code),
      FOREIGN KEY (entity_id) REFERENCES media_entities(id) ON DELETE SET NULL
    );

    CREATE INDEX IF NOT EXISTS idx_media_type_pop ON media_entities(type, popularity_score DESC);
    CREATE UNIQUE INDEX IF NOT EXISTS idx_media_steam_app ON media_entities(steam_app_id) WHERE steam_app_id IS NOT NULL;
    CREATE UNIQUE INDEX IF NOT EXISTS idx_media_tvmaze ON media_entities(tvmaze_id) WHERE tvmaze_id IS NOT NULL;

    CREATE INDEX IF NOT EXISTS idx_articles_status_pub ON auto_articles(status, published_at DESC);
    CREATE INDEX IF NOT EXISTS idx_articles_entity ON auto_articles(entity_id, published_at DESC);
    CREATE INDEX IF NOT EXISTS idx_articles_slug ON auto_articles(slug);

    CREATE INDEX IF NOT EXISTS idx_events_release ON release_events(release_at_utc ASC);
    CREATE INDEX IF NOT EXISTS idx_events_entity ON release_events(entity_id, release_at_utc ASC);

    CREATE INDEX IF NOT EXISTS idx_deals_savings ON game_deals(savings_pct DESC);
    CREATE INDEX IF NOT EXISTS idx_deals_rating ON game_deals(deal_rating DESC);
    CREATE INDEX IF NOT EXISTS idx_deals_steam_app ON game_deals(steam_app_id);

    CREATE INDEX IF NOT EXISTS idx_codes_slug_status ON redeem_codes(game_slug, status);
    CREATE INDEX IF NOT EXISTS idx_codes_status_verified ON redeem_codes(status, verified_at DESC);

    CREATE TABLE IF NOT EXISTS analytics_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ts INTEGER NOT NULL,
      path TEXT NOT NULL,
      page_title TEXT NOT NULL,
      referrer TEXT NOT NULL,
      country TEXT NOT NULL,
      browser TEXT NOT NULL,
      os TEXT NOT NULL,
      device TEXT NOT NULL,
      visitor_id TEXT NOT NULL,
      session_id TEXT NOT NULL,
      is_new_visitor INTEGER NOT NULL DEFAULT 0,
      is_entry INTEGER NOT NULL DEFAULT 0,
      search_keyword TEXT NOT NULL DEFAULT '',
      keyword_source TEXT NOT NULL DEFAULT ''
    );

    CREATE INDEX IF NOT EXISTS idx_analytics_ts ON analytics_events(ts DESC);
  `);

  // Safe non-destructive migration for existing SQLite databases
  const articleCols = db
    .prepare('PRAGMA table_info(auto_articles)')
    .all() as Array<{ name: string }>;
  const colNames = new Set(articleCols.map((c) => c.name));
  if (!colNames.has('hero_image_url')) {
    db.exec('ALTER TABLE auto_articles ADD COLUMN hero_image_url TEXT');
  }
  if (!colNames.has('gallery_images_json')) {
    db.exec("ALTER TABLE auto_articles ADD COLUMN gallery_images_json TEXT NOT NULL DEFAULT '[]'");
  }
  if (!colNames.has('sections_json')) {
    db.exec("ALTER TABLE auto_articles ADD COLUMN sections_json TEXT NOT NULL DEFAULT '[]'");
  }
  if (!colNames.has('reading_time_min')) {
    db.exec('ALTER TABLE auto_articles ADD COLUMN reading_time_min INTEGER NOT NULL DEFAULT 3');
  }
  if (!colNames.has('is_original_editorial')) {
    db.exec('ALTER TABLE auto_articles ADD COLUMN is_original_editorial INTEGER NOT NULL DEFAULT 0');
  }

  const analyticsCols = db
    .prepare('PRAGMA table_info(analytics_events)')
    .all() as Array<{ name: string }>;
  const analyticsColNames = new Set(analyticsCols.map((c) => c.name));
  if (!analyticsColNames.has('search_keyword')) {
    db.exec("ALTER TABLE analytics_events ADD COLUMN search_keyword TEXT NOT NULL DEFAULT ''");
  }
  if (!analyticsColNames.has('keyword_source')) {
    db.exec("ALTER TABLE analytics_events ADD COLUMN keyword_source TEXT NOT NULL DEFAULT ''");
  }
}

export function isReadOnlyRuntime(): boolean {
  return Boolean(process.env.VERCEL || process.env.DB_READONLY === '1');
}

export function getDb(): DatabaseSync {
  const dbPath = resolveDbPath();
  if (dbInstance && initializedPath === dbPath) {
    return dbInstance;
  }

  if (isReadOnlyRuntime()) {
    const db = new DatabaseSync(dbPath, { readOnly: true });
    dbInstance = db;
    initializedPath = dbPath;
    return db;
  }

  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const db = new DatabaseSync(dbPath);
  initSchema(db);
  dbInstance = db;
  initializedPath = dbPath;
  return db;
}

/**
 * Flush SQLite WAL into the single main .sqlite file so git commits and
 * read-only serverless bundles (Vercel) always contain 100% of rows.
 */
export function checkpointDatabase(): void {
  if (isReadOnlyRuntime()) return;
  const db = getDb();
  try {
    db.exec('PRAGMA wal_checkpoint(TRUNCATE);');
    db.exec('PRAGMA journal_mode = DELETE;');
  } catch (err) {
    console.warn('[db] Checkpoint warning:', err instanceof Error ? err.message : String(err));
  }
}

// ============================================================
// Upsert helpers (Pipeline)
// ============================================================

export interface UpsertMediaInput {
  type: MediaType;
  slug: string;
  title: string;
  summary?: string | null;
  steam_app_id?: number | null;
  tvmaze_id?: number | null;
  popularity_score?: number;
  current_players?: number | null;
  cover_image_url?: string | null;
  official_url?: string | null;
  network_name?: string | null;
  genres?: string[];
  metadata?: Record<string, unknown>;
  locale?: string;
}

export function upsertMediaEntity(input: UpsertMediaInput): MediaEntity {
  const db = getDb();
  const now = new Date().toISOString();

  let existing: MediaEntity | undefined;
  if (input.steam_app_id != null) {
    existing = db
      .prepare('SELECT * FROM media_entities WHERE steam_app_id = ?')
      .get(input.steam_app_id) as MediaEntity | undefined;
  }
  if (!existing && input.tvmaze_id != null) {
    existing = db
      .prepare('SELECT * FROM media_entities WHERE tvmaze_id = ?')
      .get(input.tvmaze_id) as MediaEntity | undefined;
  }
  if (!existing) {
    existing = db
      .prepare('SELECT * FROM media_entities WHERE slug = ?')
      .get(input.slug) as MediaEntity | undefined;
  }

  const genresJson = JSON.stringify(input.genres ?? []);
  const metadataJson = JSON.stringify(input.metadata ?? {});

  if (existing) {
    db.prepare(`
      UPDATE media_entities
      SET
        title = ?,
        summary = COALESCE(?, summary),
        steam_app_id = COALESCE(?, steam_app_id),
        tvmaze_id = COALESCE(?, tvmaze_id),
        popularity_score = ?,
        current_players = COALESCE(?, current_players),
        cover_image_url = COALESCE(?, cover_image_url),
        official_url = COALESCE(?, official_url),
        network_name = COALESCE(?, network_name),
        genres_json = CASE WHEN ? != '[]' THEN ? ELSE genres_json END,
        metadata_json = CASE WHEN ? != '{}' THEN ? ELSE metadata_json END,
        updated_at = ?
      WHERE id = ?
    `).run(
      input.title,
      input.summary ?? null,
      input.steam_app_id ?? null,
      input.tvmaze_id ?? null,
      input.popularity_score ?? existing.popularity_score,
      input.current_players ?? null,
      input.cover_image_url ?? null,
      input.official_url ?? null,
      input.network_name ?? null,
      genresJson,
      genresJson,
      metadataJson,
      metadataJson,
      now,
      existing.id
    );
    return db
      .prepare('SELECT * FROM media_entities WHERE id = ?')
      .get(existing.id) as unknown as MediaEntity;
  }

  let candidateSlug = input.slug;
  let suffix = 2;
  while (db.prepare('SELECT 1 FROM media_entities WHERE slug = ?').get(candidateSlug)) {
    candidateSlug = `${input.slug}-${suffix++}`;
  }

  const info = db
    .prepare(`
      INSERT INTO media_entities (
        type, slug, locale, title, summary, steam_app_id, tvmaze_id,
        popularity_score, current_players, cover_image_url, official_url,
        network_name, genres_json, metadata_json, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      input.type,
      candidateSlug,
      input.locale ?? 'en',
      input.title,
      input.summary ?? null,
      input.steam_app_id ?? null,
      input.tvmaze_id ?? null,
      input.popularity_score ?? 50,
      input.current_players ?? null,
      input.cover_image_url ?? null,
      input.official_url ?? null,
      input.network_name ?? null,
      genresJson,
      metadataJson,
      now
    );

  return db
    .prepare('SELECT * FROM media_entities WHERE id = ?')
    .get(Number(info.lastInsertRowid)) as unknown as MediaEntity;
}

export function updateGamePlayerCount(steamAppId: number, players: number): void {
  const db = getDb();
  db.prepare(
    'UPDATE media_entities SET current_players = ?, updated_at = ? WHERE steam_app_id = ?'
  ).run(players, new Date().toISOString(), steamAppId);
}

export function articleHashExists(sourceHash: string): boolean {
  const db = getDb();
  const row = db
    .prepare('SELECT 1 FROM auto_articles WHERE source_hash = ?')
    .get(sourceHash);
  return Boolean(row);
}

export interface InsertArticleInput {
  entity_id: number;
  article_type: ArticleType;
  locale?: string;
  slug: string;
  title: string;
  seo_title: string;
  seo_description: string;
  source_gid?: string | null;
  source_url: string;
  source_hash: string;
  version_label: string;
  tldr: string[];
  highlights: Array<{ category: string; summary: string }>;
  player_impact: string;
  faqs: Array<{ question: string; answer: string }>;
  raw_excerpt: string;
  hero_image_url?: string | null;
  gallery_images?: ArticleImage[];
  sections?: ArticleSection[];
  reading_time_min?: number;
  is_original_editorial?: boolean;
  ai_mode: string;
  quality_score: number;
  quality_notes: string;
  status: ArticleStatus;
  published_at: string;
  verified_at?: string;
}

export function insertAutoArticle(input: InsertArticleInput): AutoArticleRow {
  const db = getDb();
  const now = new Date().toISOString();

  let candidateSlug = input.slug;
  let suffix = 2;
  while (db.prepare('SELECT 1 FROM auto_articles WHERE slug = ?').get(candidateSlug)) {
    candidateSlug = `${input.slug}-${suffix++}`;
  }

  const info = db
    .prepare(`
      INSERT INTO auto_articles (
        entity_id, article_type, locale, slug, title, seo_title, seo_description,
        source_gid, source_url, source_hash, version_label,
        tldr_json, highlights_json, player_impact, faqs_json, raw_excerpt,
        hero_image_url, gallery_images_json,
        sections_json, reading_time_min, is_original_editorial,
        ai_mode, quality_score, quality_notes, status, published_at, verified_at, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      input.entity_id,
      input.article_type,
      input.locale ?? 'en',
      candidateSlug,
      input.title,
      input.seo_title,
      input.seo_description,
      input.source_gid ?? null,
      input.source_url,
      input.source_hash,
      input.version_label,
      JSON.stringify(input.tldr),
      JSON.stringify(input.highlights),
      input.player_impact,
      JSON.stringify(input.faqs),
      input.raw_excerpt,
      input.hero_image_url ?? null,
      JSON.stringify(input.gallery_images ?? []),
      JSON.stringify(input.sections ?? []),
      input.reading_time_min ?? 3,
      input.is_original_editorial ? 1 : 0,
      input.ai_mode,
      input.quality_score,
      input.quality_notes,
      input.status,
      input.published_at,
      input.verified_at ?? now,
      now
    );

  return db
    .prepare('SELECT * FROM auto_articles WHERE id = ?')
    .get(Number(info.lastInsertRowid)) as unknown as AutoArticleRow;
}

export function updateArticleMedia(
  articleId: number,
  heroImageUrl: string | null,
  galleryImages: ArticleImage[]
): void {
  const db = getDb();
  db.prepare(`
    UPDATE auto_articles
    SET hero_image_url = ?, gallery_images_json = ?
    WHERE id = ?
  `).run(heroImageUrl, JSON.stringify(galleryImages), articleId);
}

export interface UpsertReleaseEventInput {
  entity_id: number;
  event_key: string;
  event_type: 'episode' | 'game_release';
  season?: number | null;
  episode?: number | null;
  episode_title?: string | null;
  summary?: string | null;
  release_at_utc: string;
  network_name?: string | null;
  official_url?: string | null;
}

export function upsertReleaseEvent(input: UpsertReleaseEventInput): void {
  const db = getDb();
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO release_events (
      entity_id, event_key, event_type, season, episode, episode_title,
      summary, release_at_utc, network_name, official_url, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(event_key) DO UPDATE SET
      episode_title = excluded.episode_title,
      summary = excluded.summary,
      release_at_utc = excluded.release_at_utc,
      network_name = excluded.network_name,
      official_url = excluded.official_url,
      updated_at = excluded.updated_at
  `).run(
    input.entity_id,
    input.event_key,
    input.event_type,
    input.season ?? null,
    input.episode ?? null,
    input.episode_title ?? null,
    input.summary ?? null,
    input.release_at_utc,
    input.network_name ?? null,
    input.official_url ?? null,
    now
  );
}

export interface UpsertDealInput {
  deal_id: string;
  entity_id?: number | null;
  steam_app_id?: number | null;
  game_title: string;
  game_slug: string;
  store_id: string;
  store_name: string;
  sale_price: number;
  normal_price: number;
  savings_pct: number;
  steam_rating_pct?: number | null;
  deal_rating: number;
  thumb_url?: string | null;
  deal_url: string;
}

export function upsertGameDeal(input: UpsertDealInput): void {
  const db = getDb();
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO game_deals (
      deal_id, entity_id, steam_app_id, game_title, game_slug,
      store_id, store_name, sale_price, normal_price, savings_pct,
      steam_rating_pct, deal_rating, thumb_url, deal_url, checked_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(deal_id) DO UPDATE SET
      entity_id = COALESCE(excluded.entity_id, game_deals.entity_id),
      sale_price = excluded.sale_price,
      normal_price = excluded.normal_price,
      savings_pct = excluded.savings_pct,
      steam_rating_pct = excluded.steam_rating_pct,
      deal_rating = excluded.deal_rating,
      thumb_url = excluded.thumb_url,
      deal_url = excluded.deal_url,
      checked_at = excluded.checked_at
  `).run(
    input.deal_id,
    input.entity_id ?? null,
    input.steam_app_id ?? null,
    input.game_title,
    input.game_slug,
    input.store_id,
    input.store_name,
    input.sale_price,
    input.normal_price,
    input.savings_pct,
    input.steam_rating_pct ?? null,
    input.deal_rating,
    input.thumb_url ?? null,
    input.deal_url,
    now
  );
}

export function findEntityBySteamAppId(steamAppId: number): MediaEntity | undefined {
  const db = getDb();
  return db
    .prepare('SELECT * FROM media_entities WHERE steam_app_id = ?')
    .get(steamAppId) as MediaEntity | undefined;
}

export function createPipelineRun(triggerSource: string): number {
  const db = getDb();
  const info = db
    .prepare(
      'INSERT INTO pipeline_runs (trigger_source, started_at, status) VALUES (?, ?, ?)'
    )
    .run(triggerSource, new Date().toISOString(), 'running');
  return Number(info.lastInsertRowid);
}

export function finishPipelineRun(
  id: number,
  data: {
    status: 'completed' | 'partial' | 'failed';
    items_fetched: number;
    articles_published: number;
    articles_held: number;
    deals_synced: number;
    events_synced: number;
    notes: string;
  }
): void {
  const db = getDb();
  db.prepare(`
    UPDATE pipeline_runs
    SET
      finished_at = ?,
      status = ?,
      items_fetched = ?,
      articles_published = ?,
      articles_held = ?,
      deals_synced = ?,
      events_synced = ?,
      notes = ?
    WHERE id = ?
  `).run(
    new Date().toISOString(),
    data.status,
    data.items_fetched,
    data.articles_published,
    data.articles_held,
    data.deals_synced,
    data.events_synced,
    data.notes,
    id
  );
}

// ============================================================
// Read queries (Web UI & SEO routes)
// Note: node:sqlite returns null-prototype objects; React Server
// Components require plain objects when crossing to Client Components.
// ============================================================

function plainRow<T>(row: unknown): T | undefined {
  if (!row) return undefined;
  return { ...(row as Record<string, unknown>) } as T;
}

function plainRows<T>(rows: unknown[]): T[] {
  return rows.map((row) => ({ ...(row as Record<string, unknown>) }) as T);
}

export function getFeaturedEditorials(limit = 4): AutoArticleWithEntity[] {
  const db = getDb();
  return plainRows<AutoArticleWithEntity>(
    db
      .prepare(`
        SELECT
          a.*,
          e.title AS entity_title,
          e.slug AS entity_slug,
          e.type AS entity_type,
          e.cover_image_url AS entity_cover_image_url,
          e.current_players AS entity_current_players,
          e.steam_app_id AS entity_steam_app_id,
          e.genres_json AS entity_genres_json
        FROM auto_articles a
        INNER JOIN media_entities e ON e.id = a.entity_id
        WHERE a.status = 'published' AND a.is_original_editorial = 1
        ORDER BY a.published_at DESC
        LIMIT ?
      `)
      .all(limit)
  );
}

export function getLatestArticles(limit = 20, status: ArticleStatus = 'published'): AutoArticleWithEntity[] {
  const db = getDb();
  return plainRows<AutoArticleWithEntity>(
    db
      .prepare(`
        SELECT
          a.*,
          e.title AS entity_title,
          e.slug AS entity_slug,
          e.type AS entity_type,
          e.cover_image_url AS entity_cover_image_url,
          e.current_players AS entity_current_players,
          e.steam_app_id AS entity_steam_app_id,
          e.genres_json AS entity_genres_json
        FROM auto_articles a
        INNER JOIN media_entities e ON e.id = a.entity_id
        WHERE a.status = ?
        ORDER BY a.published_at DESC
        LIMIT ?
      `)
      .all(status, limit)
  );
}

export function getRecentAllArticles(limit = 30): AutoArticleWithEntity[] {
  const db = getDb();
  return plainRows<AutoArticleWithEntity>(
    db
      .prepare(`
        SELECT
          a.*,
          e.title AS entity_title,
          e.slug AS entity_slug,
          e.type AS entity_type,
          e.cover_image_url AS entity_cover_image_url,
          e.current_players AS entity_current_players,
          e.steam_app_id AS entity_steam_app_id,
          e.genres_json AS entity_genres_json
        FROM auto_articles a
        INNER JOIN media_entities e ON e.id = a.entity_id
        ORDER BY a.created_at DESC
        LIMIT ?
      `)
      .all(limit)
  );
}

export function getArticleBySlug(slug: string): AutoArticleWithEntity | undefined {
  const db = getDb();
  return plainRow<AutoArticleWithEntity>(
    db
      .prepare(`
        SELECT
          a.*,
          e.title AS entity_title,
          e.slug AS entity_slug,
          e.type AS entity_type,
          e.cover_image_url AS entity_cover_image_url,
          e.current_players AS entity_current_players,
          e.steam_app_id AS entity_steam_app_id,
          e.genres_json AS entity_genres_json
        FROM auto_articles a
        INNER JOIN media_entities e ON e.id = a.entity_id
        WHERE a.slug = ? AND a.status = 'published'
      `)
      .get(slug)
  );
}

export function getArticlesForEntity(entityId: number, limit = 12): AutoArticleWithEntity[] {
  const db = getDb();
  return plainRows<AutoArticleWithEntity>(
    db
      .prepare(`
        SELECT
          a.*,
          e.title AS entity_title,
          e.slug AS entity_slug,
          e.type AS entity_type,
          e.cover_image_url AS entity_cover_image_url,
          e.current_players AS entity_current_players,
          e.steam_app_id AS entity_steam_app_id,
          e.genres_json AS entity_genres_json
        FROM auto_articles a
        INNER JOIN media_entities e ON e.id = a.entity_id
        WHERE a.entity_id = ? AND a.status = 'published'
        ORDER BY a.published_at DESC
        LIMIT ?
      `)
      .all(entityId, limit)
  );
}

export function getRelatedArticles(entityId: number, excludeArticleId: number, limit = 4): AutoArticleWithEntity[] {
  const db = getDb();
  const sameGame = plainRows<AutoArticleWithEntity>(
    db
      .prepare(`
        SELECT
          a.*,
          e.title AS entity_title,
          e.slug AS entity_slug,
          e.type AS entity_type,
          e.cover_image_url AS entity_cover_image_url,
          e.current_players AS entity_current_players,
          e.steam_app_id AS entity_steam_app_id,
          e.genres_json AS entity_genres_json
        FROM auto_articles a
        INNER JOIN media_entities e ON e.id = a.entity_id
        WHERE a.entity_id = ? AND a.id != ? AND a.status = 'published'
        ORDER BY a.published_at DESC
        LIMIT ?
      `)
      .all(entityId, excludeArticleId, limit)
  );

  if (sameGame.length >= limit) return sameGame;

  const needed = limit - sameGame.length;
  const fallback = plainRows<AutoArticleWithEntity>(
    db
      .prepare(`
        SELECT
          a.*,
          e.title AS entity_title,
          e.slug AS entity_slug,
          e.type AS entity_type,
          e.cover_image_url AS entity_cover_image_url,
          e.current_players AS entity_current_players,
          e.steam_app_id AS entity_steam_app_id,
          e.genres_json AS entity_genres_json
        FROM auto_articles a
        INNER JOIN media_entities e ON e.id = a.entity_id
        WHERE a.entity_id != ? AND a.id != ? AND a.status = 'published'
        ORDER BY a.published_at DESC
        LIMIT ?
      `)
      .all(entityId, excludeArticleId, needed)
  );

  return [...sameGame, ...fallback];
}

export function getGames(limit = 50): Array<MediaEntity & { patch_count: number; best_savings: number | null }> {
  const db = getDb();
  return plainRows<MediaEntity & { patch_count: number; best_savings: number | null }>(
    db
      .prepare(`
        SELECT
          e.*,
          (SELECT COUNT(*) FROM auto_articles a WHERE a.entity_id = e.id AND a.status = 'published') AS patch_count,
          (SELECT MAX(d.savings_pct) FROM game_deals d WHERE d.steam_app_id = e.steam_app_id) AS best_savings
        FROM media_entities e
        WHERE e.type = 'game'
        ORDER BY COALESCE(e.current_players, 0) DESC, e.popularity_score DESC
        LIMIT ?
      `)
      .all(limit)
  );
}

export function getGameBySlug(slug: string): MediaEntity | undefined {
  const db = getDb();
  return plainRow<MediaEntity>(
    db
      .prepare("SELECT * FROM media_entities WHERE slug = ? AND type = 'game'")
      .get(slug)
  );
}

export function getShows(limit = 60): Array<MediaEntity & { next_release_utc: string | null; upcoming_count: number }> {
  const db = getDb();
  const cutoff = new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString();
  return plainRows<MediaEntity & { next_release_utc: string | null; upcoming_count: number }>(
    db
      .prepare(`
        SELECT
          e.*,
          (SELECT MIN(ev.release_at_utc) FROM release_events ev WHERE ev.entity_id = e.id AND ev.release_at_utc >= ?) AS next_release_utc,
          (SELECT COUNT(*) FROM release_events ev WHERE ev.entity_id = e.id) AS upcoming_count
        FROM media_entities e
        WHERE e.type = 'show'
        ORDER BY next_release_utc IS NULL ASC, next_release_utc ASC, e.popularity_score DESC
        LIMIT ?
      `)
      .all(cutoff, limit)
  );
}

export function getShowBySlug(slug: string): MediaEntity | undefined {
  const db = getDb();
  return plainRow<MediaEntity>(
    db
      .prepare("SELECT * FROM media_entities WHERE slug = ? AND type = 'show'")
      .get(slug)
  );
}

export function getEventsForEntity(entityId: number, limit = 20): ReleaseEventRow[] {
  const db = getDb();
  return plainRows<ReleaseEventRow>(
    db
      .prepare(`
        SELECT * FROM release_events
        WHERE entity_id = ?
        ORDER BY release_at_utc ASC
        LIMIT ?
      `)
      .all(entityId, limit)
  );
}

export function getUpcomingEvents(limit = 24, includePastHours = 4): ReleaseEventWithEntity[] {
  const db = getDb();
  const cutoff = new Date(Date.now() - includePastHours * 60 * 60 * 1000).toISOString();
  const rows = plainRows<ReleaseEventWithEntity>(
    db
      .prepare(`
        SELECT
          ev.*,
          e.title AS entity_title,
          e.slug AS entity_slug,
          e.cover_image_url AS entity_cover_image_url,
          e.popularity_score AS entity_popularity_score
        FROM release_events ev
        INNER JOIN media_entities e ON e.id = ev.entity_id
        WHERE ev.release_at_utc >= ?
        ORDER BY ev.release_at_utc ASC
        LIMIT ?
      `)
      .all(cutoff, limit)
  );

  if (rows.length > 0) return rows;

  return plainRows<ReleaseEventWithEntity>(
    db
      .prepare(`
        SELECT
          ev.*,
          e.title AS entity_title,
          e.slug AS entity_slug,
          e.cover_image_url AS entity_cover_image_url,
          e.popularity_score AS entity_popularity_score
        FROM release_events ev
        INNER JOIN media_entities e ON e.id = ev.entity_id
        ORDER BY ev.release_at_utc DESC
        LIMIT ?
      `)
      .all(limit)
  );
}

export function getTopDeals(limit = 40): GameDealRow[] {
  const db = getDb();
  return plainRows<GameDealRow>(
    db
      .prepare(`
        SELECT * FROM game_deals
        ORDER BY deal_rating DESC, savings_pct DESC
        LIMIT ?
      `)
      .all(limit)
  );
}

export function getUniqueTopDeals(limit = 60): GroupedGameDeal[] {
  const db = getDb();
  const rows = plainRows<GameDealRow>(
    db
      .prepare(`
        SELECT * FROM game_deals
        ORDER BY sale_price ASC, deal_rating DESC, savings_pct DESC
      `)
      .all()
  );

  const grouped = new Map<string, GroupedGameDeal>();
  for (const row of rows) {
    const existing = grouped.get(row.game_slug);
    if (existing) {
      existing.store_count += 1;
      if (row.steam_app_id && !existing.steam_app_id) {
        existing.steam_app_id = row.steam_app_id;
      }
      if (row.entity_id && !existing.entity_id) {
        existing.entity_id = row.entity_id;
      }
    } else {
      grouped.set(row.game_slug, { ...row, store_count: 1 });
    }
  }

  return Array.from(grouped.values())
    .sort((a, b) => b.deal_rating - a.deal_rating || b.savings_pct - a.savings_pct || a.sale_price - b.sale_price)
    .slice(0, limit);
}

export function getDealsBySlug(gameSlug: string): GameDealRow[] {
  const db = getDb();
  return plainRows<GameDealRow>(
    db
      .prepare(`
        SELECT * FROM game_deals
        WHERE game_slug = ?
        ORDER BY sale_price ASC, savings_pct DESC, deal_rating DESC
      `)
      .all(gameSlug)
  );
}

export function getDealsForGame(steamAppId: number | null, limit = 10): GameDealRow[] {
  if (!steamAppId) return [];
  const db = getDb();
  return plainRows<GameDealRow>(
    db
      .prepare(`
        SELECT * FROM game_deals
        WHERE steam_app_id = ?
        ORDER BY sale_price ASC
        LIMIT ?
      `)
      .all(steamAppId, limit)
  );
}

export function getDashboardStats(): DashboardStats {
  const db = getDb();
  const cutoff = new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString();

  const totalGames = Number(
    (db.prepare("SELECT COUNT(*) AS c FROM media_entities WHERE type = 'game'").get() as { c: number }).c
  );
  const totalShows = Number(
    (db.prepare("SELECT COUNT(*) AS c FROM media_entities WHERE type = 'show'").get() as { c: number }).c
  );
  const publishedArticles = Number(
    (db.prepare("SELECT COUNT(*) AS c FROM auto_articles WHERE status = 'published'").get() as { c: number }).c
  );
  const heldArticles = Number(
    (db.prepare("SELECT COUNT(*) AS c FROM auto_articles WHERE status = 'held'").get() as { c: number }).c
  );
  const activeDeals = Number(
    (db.prepare('SELECT COUNT(*) AS c FROM game_deals').get() as { c: number }).c
  );
  const activeCodes = Number(
    (db.prepare("SELECT COUNT(*) AS c FROM redeem_codes WHERE status = 'active'").get() as { c: number }).c
  );
  const upcomingEvents = Number(
    (db.prepare('SELECT COUNT(*) AS c FROM release_events WHERE release_at_utc >= ?').get(cutoff) as { c: number }).c
  );
  const lastRunRow = db
    .prepare('SELECT finished_at, started_at FROM pipeline_runs ORDER BY id DESC LIMIT 1')
    .get() as { finished_at: string | null; started_at: string } | undefined;

  return {
    totalGames,
    totalShows,
    publishedArticles,
    heldArticles,
    activeDeals,
    activeCodes,
    upcomingEvents,
    lastRunAt: lastRunRow?.finished_at ?? lastRunRow?.started_at ?? null,
  };
}

export function getRecentPipelineRuns(limit = 15): PipelineRunRow[] {
  const db = getDb();
  return plainRows<PipelineRunRow>(
    db
      .prepare('SELECT * FROM pipeline_runs ORDER BY id DESC LIMIT ?')
      .all(limit)
  );
}

// ============================================================
// Redeem Codes helpers
// ============================================================

export interface UpsertRedeemCodeInput {
  entity_id?: number | null;
  game_slug: string;
  game_title: string;
  code: string;
  reward: string;
  status?: 'active' | 'expired';
  how_to_redeem?: string;
  source_url: string;
  expires_at?: string | null;
}

export function upsertRedeemCode(input: UpsertRedeemCodeInput): void {
  const db = getDb();
  const now = new Date().toISOString();
  const normalizedCode = input.code.trim().toUpperCase();
  const entityRow = input.entity_id
    ? { id: input.entity_id }
    : (db
        .prepare('SELECT id FROM media_entities WHERE slug = ? LIMIT 1')
        .get(input.game_slug) as { id: number } | undefined);

  db.prepare(`
    INSERT INTO redeem_codes (
      entity_id, game_slug, game_title, code, reward, status,
      how_to_redeem, source_url, verified_at, expires_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(game_slug, code) DO UPDATE SET
      entity_id = COALESCE(excluded.entity_id, redeem_codes.entity_id),
      reward = excluded.reward,
      status = excluded.status,
      how_to_redeem = CASE WHEN excluded.how_to_redeem != '' THEN excluded.how_to_redeem ELSE redeem_codes.how_to_redeem END,
      source_url = excluded.source_url,
      verified_at = excluded.verified_at,
      expires_at = excluded.expires_at
  `).run(
    entityRow?.id ?? null,
    input.game_slug,
    input.game_title,
    normalizedCode,
    input.reward.trim(),
    input.status ?? 'active',
    input.how_to_redeem?.trim() ?? '',
    input.source_url,
    now,
    input.expires_at ?? null
  );
}

export function expireOutdatedCodes(): number {
  const db = getDb();
  const now = new Date().toISOString();
  const info = db
    .prepare(
      "UPDATE redeem_codes SET status = 'expired', verified_at = ? WHERE status = 'active' AND expires_at IS NOT NULL AND expires_at < ?"
    )
    .run(now, now);
  return Number(info.changes ?? 0);
}

export function getCodeGamesSummary(): CodeGameSummary[] {
  const db = getDb();
  return plainRows<CodeGameSummary>(
    db
      .prepare(`
        SELECT
          c.game_slug,
          MAX(c.game_title) AS game_title,
          SUM(CASE WHEN c.status = 'active' THEN 1 ELSE 0 END) AS active_count,
          SUM(CASE WHEN c.status = 'expired' THEN 1 ELSE 0 END) AS expired_count,
          MAX(c.verified_at) AS last_verified_at,
          MAX(e.cover_image_url) AS cover_image_url
        FROM redeem_codes c
        LEFT JOIN media_entities e ON e.slug = c.game_slug
        GROUP BY c.game_slug
        ORDER BY active_count DESC, game_title ASC
      `)
      .all()
  );
}

export function getRedeemCodesByGameSlug(gameSlug: string): RedeemCodeRow[] {
  const db = getDb();
  return plainRows<RedeemCodeRow>(
    db
      .prepare(`
        SELECT * FROM redeem_codes
        WHERE game_slug = ?
        ORDER BY CASE WHEN status = 'active' THEN 0 ELSE 1 END ASC, verified_at DESC, code ASC
      `)
      .all(gameSlug)
  );
}

export function getAllActiveRedeemCodes(limit = 16): RedeemCodeRow[] {
  const db = getDb();
  return plainRows<RedeemCodeRow>(
    db
      .prepare(`
        SELECT * FROM redeem_codes
        WHERE status = 'active'
        ORDER BY verified_at DESC, game_title ASC
        LIMIT ?
      `)
      .all(limit)
  );
}

// ============================================================
// pSEO Genre & Network Matrix Helpers
// ============================================================

export function getAllGenres(): GenreSummary[] {
  const db = getDb();
  const games = plainRows<MediaEntity>(
    db.prepare("SELECT genres_json, current_players FROM media_entities WHERE type = 'game'").all()
  );

  const map = new Map<string, GenreSummary>();
  for (const g of games) {
    const genres = safeJsonParse<string[]>(g.genres_json, []);
    const players = g.current_players ?? 0;
    for (const rawName of genres) {
      const name = rawName.trim();
      if (!name) continue;
      const slug = slugify(name, 40);
      const existing = map.get(slug);
      if (existing) {
        existing.game_count += 1;
        existing.total_players += players;
      } else {
        map.set(slug, { slug, name, game_count: 1, total_players: players });
      }
    }
  }

  return Array.from(map.values()).sort(
    (a, b) => b.total_players - a.total_players || b.game_count - a.game_count
  );
}

export function getGamesByGenre(genreSlug: string): {
  genreName: string | null;
  games: Array<MediaEntity & { patch_count: number; best_savings: number | null }>;
} {
  const allGames = getGames(200);
  let matchedName: string | null = null;
  const filtered = allGames.filter((g) => {
    const genres = safeJsonParse<string[]>(g.genres_json, []);
    const found = genres.find((name) => slugify(name, 40) === genreSlug);
    if (found && !matchedName) matchedName = found;
    return Boolean(found);
  });
  return { genreName: matchedName, games: filtered };
}

export function getArticlesByGenre(genreSlug: string, limit = 16): AutoArticleWithEntity[] {
  const recent = getLatestArticles(100);
  const results: AutoArticleWithEntity[] = [];
  for (const article of recent) {
    const genres = safeJsonParse<string[]>(article.entity_genres_json, []);
    if (genres.some((name) => slugify(name, 40) === genreSlug)) {
      results.push(article);
      if (results.length >= limit) break;
    }
  }
  return results;
}

export function getAllNetworks(): NetworkSummary[] {
  const db = getDb();
  const cutoff = new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString();
  const rows = plainRows<{ network_name: string; show_count: number; upcoming_episodes: number }>(
    db
      .prepare(`
        SELECT
          e.network_name,
          COUNT(DISTINCT e.id) AS show_count,
          COUNT(DISTINCT CASE WHEN ev.release_at_utc >= ? THEN ev.id END) AS upcoming_episodes
        FROM media_entities e
        LEFT JOIN release_events ev ON ev.entity_id = e.id
        WHERE e.type = 'show' AND e.network_name IS NOT NULL AND TRIM(e.network_name) != ''
        GROUP BY e.network_name
        ORDER BY upcoming_episodes DESC, show_count DESC
      `)
      .all(cutoff)
  );

  const map = new Map<string, NetworkSummary>();
  for (const row of rows) {
    const slug = slugify(row.network_name, 40);
    const existing = map.get(slug);
    if (existing) {
      existing.show_count += Number(row.show_count);
      existing.upcoming_episodes += Number(row.upcoming_episodes);
    } else {
      map.set(slug, {
        slug,
        name: row.network_name,
        show_count: Number(row.show_count),
        upcoming_episodes: Number(row.upcoming_episodes),
      });
    }
  }

  return Array.from(map.values()).sort(
    (a, b) => b.upcoming_episodes - a.upcoming_episodes || b.show_count - a.show_count
  );
}

export function getShowsByNetwork(networkSlug: string): {
  networkName: string | null;
  shows: Array<MediaEntity & { next_release_utc: string | null; upcoming_count: number }>;
} {
  const allShows = getShows(200);
  let networkName: string | null = null;
  const shows = allShows.filter((s) => {
    if (!s.network_name) return false;
    const match = slugify(s.network_name, 40) === networkSlug;
    if (match && !networkName) networkName = s.network_name;
    return match;
  });
  return { networkName, shows };
}

export function getEventsByNetwork(networkSlug: string, limit = 30): ReleaseEventWithEntity[] {
  const allEvents = getUpcomingEvents(120, 24);
  const filtered = allEvents.filter(
    (ev) => ev.network_name && slugify(ev.network_name, 40) === networkSlug
  );
  return filtered.slice(0, limit);
}

// ============================================================
// Episode Long-Tail & Adjacent Links
// ============================================================

export function getEpisodeBySlug(
  showSlug: string,
  season: number,
  episode: number
): { show: MediaEntity; event: ReleaseEventRow } | undefined {
  const show = getShowBySlug(showSlug);
  if (!show) return undefined;
  const db = getDb();
  const event = plainRow<ReleaseEventRow>(
    db
      .prepare(`
        SELECT * FROM release_events
        WHERE entity_id = ? AND season = ? AND episode = ?
        LIMIT 1
      `)
      .get(show.id, season, episode)
  );
  if (!event) return undefined;
  return { show, event };
}

export function getAdjacentEpisodes(
  entityId: number,
  releaseAtUtc: string
): { prev: ReleaseEventRow | null; next: ReleaseEventRow | null } {
  const db = getDb();
  const prev =
    plainRow<ReleaseEventRow>(
      db
        .prepare(`
          SELECT * FROM release_events
          WHERE entity_id = ? AND release_at_utc < ?
          ORDER BY release_at_utc DESC
          LIMIT 1
        `)
        .get(entityId, releaseAtUtc)
    ) ?? null;
  const next =
    plainRow<ReleaseEventRow>(
      db
        .prepare(`
          SELECT * FROM release_events
          WHERE entity_id = ? AND release_at_utc > ?
          ORDER BY release_at_utc ASC
          LIMIT 1
        `)
        .get(entityId, releaseAtUtc)
    ) ?? null;
  return { prev, next };
}

// ============================================================
// Global Search & News Sitemap
// ============================================================

export function globalSearch(rawQuery: string): SearchResults {
  const q = rawQuery.trim();
  if (!q) {
    return { articles: [], games: [], shows: [], deals: [], codes: [] };
  }
  const db = getDb();
  const pattern = `%${q}%`;

  const articles = plainRows<AutoArticleWithEntity>(
    db
      .prepare(`
        SELECT
          a.*,
          e.title AS entity_title,
          e.slug AS entity_slug,
          e.type AS entity_type,
          e.cover_image_url AS entity_cover_image_url,
          e.current_players AS entity_current_players,
          e.steam_app_id AS entity_steam_app_id,
          e.genres_json AS entity_genres_json
        FROM auto_articles a
        INNER JOIN media_entities e ON e.id = a.entity_id
        WHERE a.status = 'published'
          AND (a.title LIKE ? OR a.seo_description LIKE ? OR e.title LIKE ?)
        ORDER BY a.published_at DESC
        LIMIT 16
      `)
      .all(pattern, pattern, pattern)
  );

  const games = plainRows<MediaEntity>(
    db
      .prepare(`
        SELECT * FROM media_entities
        WHERE type = 'game' AND (title LIKE ? OR genres_json LIKE ?)
        ORDER BY COALESCE(current_players, 0) DESC, popularity_score DESC
        LIMIT 12
      `)
      .all(pattern, pattern)
  );

  const shows = plainRows<MediaEntity>(
    db
      .prepare(`
        SELECT * FROM media_entities
        WHERE type = 'show' AND (title LIKE ? OR network_name LIKE ? OR genres_json LIKE ?)
        ORDER BY popularity_score DESC
        LIMIT 12
      `)
      .all(pattern, pattern, pattern)
  );

  const deals = plainRows<GameDealRow>(
    db
      .prepare(`
        SELECT * FROM game_deals
        WHERE game_title LIKE ? OR store_name LIKE ?
        ORDER BY deal_rating DESC, savings_pct DESC
        LIMIT 12
      `)
      .all(pattern, pattern)
  );

  const codes = plainRows<RedeemCodeRow>(
    db
      .prepare(`
        SELECT * FROM redeem_codes
        WHERE game_title LIKE ? OR code LIKE ? OR reward LIKE ?
        ORDER BY CASE WHEN status = 'active' THEN 0 ELSE 1 END ASC, verified_at DESC
        LIMIT 12
      `)
      .all(pattern, pattern, pattern)
  );

  return { articles, games, shows, deals, codes };
}

export function getRecentArticlesForNewsSitemap(hours = 72): AutoArticleWithEntity[] {
  const db = getDb();
  const cutoff = new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
  const rows = plainRows<AutoArticleWithEntity>(
    db
      .prepare(`
        SELECT
          a.*,
          e.title AS entity_title,
          e.slug AS entity_slug,
          e.type AS entity_type,
          e.cover_image_url AS entity_cover_image_url,
          e.current_players AS entity_current_players,
          e.steam_app_id AS entity_steam_app_id,
          e.genres_json AS entity_genres_json
        FROM auto_articles a
        INNER JOIN media_entities e ON e.id = a.entity_id
        WHERE a.status = 'published' AND a.published_at >= ?
        ORDER BY a.published_at DESC
        LIMIT 100
      `)
      .all(cutoff)
  );
  if (rows.length > 0) return rows;
  return getLatestArticles(20);
}

export function getSitemapEntries(): {
  articles: Array<{ slug: string; verified_at: string }>;
  games: Array<{ slug: string; updated_at: string }>;
  shows: Array<{ slug: string; updated_at: string }>;
  genres: Array<{ slug: string }>;
  networks: Array<{ slug: string }>;
  codeGames: Array<{ game_slug: string; last_verified_at: string }>;
  episodes: Array<{ show_slug: string; season: number; episode: number; updated_at: string }>;
  deals: Array<{ game_slug: string; checked_at: string }>;
} {
  const db = getDb();
  const articles = plainRows<{ slug: string; verified_at: string }>(
    db
      .prepare("SELECT slug, verified_at FROM auto_articles WHERE status = 'published' ORDER BY published_at DESC")
      .all()
  );
  const games = plainRows<{ slug: string; updated_at: string }>(
    db
      .prepare("SELECT slug, updated_at FROM media_entities WHERE type = 'game' ORDER BY popularity_score DESC")
      .all()
  );
  const shows = plainRows<{ slug: string; updated_at: string }>(
    db
      .prepare("SELECT slug, updated_at FROM media_entities WHERE type = 'show' ORDER BY popularity_score DESC")
      .all()
  );
  const genres = getAllGenres().map((g) => ({ slug: g.slug }));
  const networks = getAllNetworks().map((n) => ({ slug: n.slug }));
  const codeGames = getCodeGamesSummary().map((c) => ({
    game_slug: c.game_slug,
    last_verified_at: c.last_verified_at,
  }));
  const episodes = plainRows<{
    show_slug: string;
    season: number;
    episode: number;
    updated_at: string;
  }>(
    db
      .prepare(`
        SELECT
          e.slug AS show_slug,
          ev.season,
          ev.episode,
          ev.updated_at
        FROM release_events ev
        INNER JOIN media_entities e ON e.id = ev.entity_id
        WHERE ev.season IS NOT NULL AND ev.episode IS NOT NULL
        ORDER BY ev.release_at_utc DESC
        LIMIT 300
      `)
      .all()
  );

  const deals = plainRows<{ game_slug: string; checked_at: string }>(
    db
      .prepare(`
        SELECT game_slug, MAX(checked_at) AS checked_at
        FROM game_deals
        GROUP BY game_slug
        ORDER BY MAX(deal_rating) DESC
      `)
      .all()
  );

  return { articles, games, shows, genres, networks, codeGames, episodes, deals };
}
