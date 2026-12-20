export type MediaType = 'game' | 'show';
export type ArticleType = 'patch_notes' | 'release_brief' | 'news_brief';
export type ArticleStatus = 'published' | 'held';
export type HighlightCategory = 'New' | 'Balance' | 'Fixes' | 'System';

export interface ArticleHighlight {
  category: HighlightCategory;
  summary: string;
}

export interface ArticleFaq {
  question: string;
  answer: string;
}

export interface ArticleImage {
  url: string;
  caption: string;
  alt: string;
}

export interface ArticleSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
  imageUrl?: string;
  imageCaption?: string;
  imageAlt?: string;
}

export interface SynthesizedPatch {
  versionLabel: string;
  seoTitle: string;
  seoDescription: string;
  tldr: string[];
  highlights: ArticleHighlight[];
  playerImpact: string;
  faqs: ArticleFaq[];
  aiMode: string;
}

export interface MediaEntity {
  id: number;
  type: MediaType;
  slug: string;
  locale: string;
  title: string;
  summary: string | null;
  steam_app_id: number | null;
  tvmaze_id: number | null;
  popularity_score: number;
  current_players: number | null;
  cover_image_url: string | null;
  official_url: string | null;
  network_name: string | null;
  genres_json: string;
  metadata_json: string;
  updated_at: string;
}

export interface AutoArticleRow {
  id: number;
  entity_id: number;
  article_type: ArticleType;
  locale: string;
  slug: string;
  title: string;
  seo_title: string;
  seo_description: string;
  source_gid: string | null;
  source_url: string;
  source_hash: string;
  version_label: string;
  tldr_json: string;
  highlights_json: string;
  player_impact: string;
  faqs_json: string;
  raw_excerpt: string;
  hero_image_url: string | null;
  gallery_images_json: string;
  sections_json: string;
  reading_time_min: number;
  is_original_editorial: number;
  ai_mode: string;
  quality_score: number;
  quality_notes: string;
  status: ArticleStatus;
  published_at: string;
  verified_at: string;
  created_at: string;
}

export interface AutoArticleWithEntity extends AutoArticleRow {
  entity_title: string;
  entity_slug: string;
  entity_type: MediaType;
  entity_cover_image_url: string | null;
  entity_current_players: number | null;
  entity_steam_app_id: number | null;
  entity_genres_json: string;
}

export interface ReleaseEventRow {
  id: number;
  entity_id: number;
  event_key: string;
  event_type: 'episode' | 'game_release';
  season: number | null;
  episode: number | null;
  episode_title: string | null;
  summary: string | null;
  release_at_utc: string;
  network_name: string | null;
  official_url: string | null;
  updated_at: string;
}

export interface ReleaseEventWithEntity extends ReleaseEventRow {
  entity_title: string;
  entity_slug: string;
  entity_cover_image_url: string | null;
  entity_popularity_score: number;
}

export interface GameDealRow {
  id: number;
  deal_id: string;
  entity_id: number | null;
  steam_app_id: number | null;
  game_title: string;
  game_slug: string;
  store_id: string;
  store_name: string;
  sale_price: number;
  normal_price: number;
  savings_pct: number;
  steam_rating_pct: number | null;
  deal_rating: number;
  thumb_url: string | null;
  deal_url: string;
  checked_at: string;
}

export interface GroupedGameDeal extends GameDealRow {
  store_count: number;
}

export interface RedeemCodeRow {
  id: number;
  entity_id: number | null;
  game_slug: string;
  game_title: string;
  code: string;
  reward: string;
  status: 'active' | 'expired';
  how_to_redeem: string;
  source_url: string;
  verified_at: string;
  expires_at: string | null;
}

export interface CodeGameSummary {
  game_slug: string;
  game_title: string;
  active_count: number;
  expired_count: number;
  last_verified_at: string;
  cover_image_url: string | null;
}

export interface GenreSummary {
  slug: string;
  name: string;
  game_count: number;
  total_players: number;
}

export interface NetworkSummary {
  slug: string;
  name: string;
  show_count: number;
  upcoming_episodes: number;
}

export interface SearchResults {
  articles: AutoArticleWithEntity[];
  games: MediaEntity[];
  shows: MediaEntity[];
  deals: GameDealRow[];
  codes: RedeemCodeRow[];
}

export interface PipelineRunRow {
  id: number;
  trigger_source: string;
  started_at: string;
  finished_at: string | null;
  status: string;
  items_fetched: number;
  articles_published: number;
  articles_held: number;
  deals_synced: number;
  events_synced: number;
  notes: string | null;
}

export interface DashboardStats {
  totalGames: number;
  totalShows: number;
  publishedArticles: number;
  heldArticles: number;
  activeDeals: number;
  activeCodes: number;
  upcomingEvents: number;
  lastRunAt: string | null;
}
