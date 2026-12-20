import { expireOutdatedCodes, getLatestArticles, upsertRedeemCode } from '@/lib/db';
import { REDEEM_CODE_SEEDS } from '../seeds/redeem-codes';

// Conservative pattern matching for explicit hyphenated promo codes in official announcements
const EXPLICIT_CODE_RE =
  /(?:redeem|promo|gift)\s+code[:\s]+([A-Z0-9]{3,6}-[A-Z0-9]{3,6}-[A-Z0-9]{3,6})/gi;

export function syncRedeemCodes(): { seeded: number; extracted: number; expired: number } {
  let seeded = 0;
  for (const seed of REDEEM_CODE_SEEDS) {
    upsertRedeemCode({
      game_slug: seed.gameSlug,
      game_title: seed.gameTitle,
      code: seed.code,
      reward: seed.reward,
      status: seed.status,
      how_to_redeem: seed.howToRedeem,
      source_url: seed.sourceUrl,
      expires_at: seed.expiresAt ?? null,
    });
    seeded += 1;
  }

  // Scan recent published official patch excerpts for explicit promo codes
  let extracted = 0;
  const recentArticles = getLatestArticles(40);
  for (const article of recentArticles) {
    const text = `${article.raw_excerpt} ${article.player_impact}`;
    EXPLICIT_CODE_RE.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = EXPLICIT_CODE_RE.exec(text)) !== null) {
      const code = match[1].toUpperCase();
      upsertRedeemCode({
        entity_id: article.entity_id,
        game_slug: article.entity_slug,
        game_title: article.entity_title,
        code,
        reward: `Official promo reward referenced in "${article.version_label}" announcement`,
        status: 'active',
        how_to_redeem: `Check the linked official ${article.entity_title} announcement for platform redemption steps.`,
        source_url: article.source_url,
      });
      extracted += 1;
    }
  }

  const expired = expireOutdatedCodes();
  return { seeded, extracted, expired };
}
