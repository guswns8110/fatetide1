-- DropPulse PostgreSQL / Supabase / Neon migration schema
-- Equivalent to src/lib/db.ts SQLite tables for multi-instance cloud hosting.

CREATE TABLE IF NOT EXISTS media_entities (
  id BIGSERIAL PRIMARY KEY,
  type TEXT NOT NULL CHECK (type IN ('game', 'show')),
  slug TEXT NOT NULL UNIQUE,
  locale TEXT NOT NULL DEFAULT 'en',
  title TEXT NOT NULL,
  summary TEXT,
  steam_app_id INTEGER UNIQUE,
  tvmaze_id INTEGER UNIQUE,
  popularity_score INTEGER NOT NULL DEFAULT 50,
  current_players INTEGER,
  cover_image_url TEXT,
  official_url TEXT,
  network_name TEXT,
  genres_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS auto_articles (
  id BIGSERIAL PRIMARY KEY,
  entity_id BIGINT NOT NULL REFERENCES media_entities(id) ON DELETE CASCADE,
  article_type TEXT NOT NULL CHECK (article_type IN ('patch_notes', 'release_brief', 'news_brief')),
  locale TEXT NOT NULL DEFAULT 'en',
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  seo_title TEXT NOT NULL,
  seo_description TEXT NOT NULL,
  source_gid TEXT,
  source_url TEXT NOT NULL,
  source_hash TEXT NOT NULL UNIQUE,
  version_label TEXT NOT NULL DEFAULT 'Update',
  tldr_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  highlights_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  player_impact TEXT NOT NULL DEFAULT '',
  faqs_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  raw_excerpt TEXT NOT NULL DEFAULT '',
  hero_image_url TEXT,
  gallery_images_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  sections_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  reading_time_min INTEGER NOT NULL DEFAULT 3,
  is_original_editorial BOOLEAN NOT NULL DEFAULT FALSE,
  ai_mode TEXT NOT NULL DEFAULT 'structured-fallback',
  quality_score INTEGER NOT NULL DEFAULT 0,
  quality_notes TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL CHECK (status IN ('published', 'held')) DEFAULT 'held',
  published_at TIMESTAMPTZ NOT NULL,
  verified_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS release_events (
  id BIGSERIAL PRIMARY KEY,
  entity_id BIGINT NOT NULL REFERENCES media_entities(id) ON DELETE CASCADE,
  event_key TEXT NOT NULL UNIQUE,
  event_type TEXT NOT NULL CHECK (event_type IN ('episode', 'game_release')),
  season INTEGER,
  episode INTEGER,
  episode_title TEXT,
  summary TEXT,
  release_at_utc TIMESTAMPTZ NOT NULL,
  network_name TEXT,
  official_url TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS game_deals (
  id BIGSERIAL PRIMARY KEY,
  deal_id TEXT NOT NULL UNIQUE,
  entity_id BIGINT REFERENCES media_entities(id) ON DELETE SET NULL,
  steam_app_id INTEGER,
  game_title TEXT NOT NULL,
  game_slug TEXT NOT NULL,
  store_id TEXT NOT NULL,
  store_name TEXT NOT NULL,
  sale_price NUMERIC(10, 2) NOT NULL,
  normal_price NUMERIC(10, 2) NOT NULL,
  savings_pct NUMERIC(6, 2) NOT NULL,
  steam_rating_pct INTEGER,
  deal_rating NUMERIC(4, 2) NOT NULL DEFAULT 0,
  thumb_url TEXT,
  deal_url TEXT NOT NULL,
  checked_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS redeem_codes (
  id BIGSERIAL PRIMARY KEY,
  entity_id BIGINT REFERENCES media_entities(id) ON DELETE SET NULL,
  game_slug TEXT NOT NULL,
  game_title TEXT NOT NULL,
  code TEXT NOT NULL,
  reward TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('active', 'expired')) DEFAULT 'active',
  how_to_redeem TEXT NOT NULL DEFAULT '',
  source_url TEXT NOT NULL,
  verified_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ,
  UNIQUE (game_slug, code)
);

CREATE TABLE IF NOT EXISTS pipeline_runs (
  id BIGSERIAL PRIMARY KEY,
  trigger_source TEXT NOT NULL,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  finished_at TIMESTAMPTZ,
  status TEXT NOT NULL,
  items_fetched INTEGER NOT NULL DEFAULT 0,
  articles_published INTEGER NOT NULL DEFAULT 0,
  articles_held INTEGER NOT NULL DEFAULT 0,
  deals_synced INTEGER NOT NULL DEFAULT 0,
  events_synced INTEGER NOT NULL DEFAULT 0,
  notes TEXT
);

CREATE INDEX IF NOT EXISTS idx_media_type_pop ON media_entities(type, popularity_score DESC);
CREATE INDEX IF NOT EXISTS idx_articles_status_pub ON auto_articles(status, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_events_release ON release_events(release_at_utc ASC);
CREATE INDEX IF NOT EXISTS idx_deals_rating ON game_deals(deal_rating DESC, savings_pct DESC);
CREATE INDEX IF NOT EXISTS idx_codes_slug_status ON redeem_codes(game_slug, status);
