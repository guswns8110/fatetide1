export interface RedeemCodeSeed {
  gameSlug: string;
  gameTitle: string;
  code: string;
  reward: string;
  status: 'active' | 'expired';
  howToRedeem: string;
  sourceUrl: string;
  expiresAt?: string | null;
}

export const REDEEM_CODE_SEEDS: RedeemCodeSeed[] = [
  // Genshin Impact
  {
    gameSlug: 'genshin-impact',
    gameTitle: 'Genshin Impact',
    code: 'GENSHINGIFT',
    reward: '50 Primogems & 3 Hero’s Wit (permanent code for eligible accounts)',
    status: 'active',
    howToRedeem: 'Open genshin.hoyoverse.com/en/gift, sign in, select your server, paste the code, and claim rewards via in-game mail.',
    sourceUrl: 'https://genshin.hoyoverse.com/en/gift',
  },
  {
    gameSlug: 'genshin-impact',
    gameTitle: 'Genshin Impact',
    code: 'GS52XEXAMPLE2026',
    reward: '30,000 Mora & Adventurer’s Experience (archived example)',
    status: 'expired',
    howToRedeem: 'Open genshin.hoyoverse.com/en/gift, sign in, select your server, paste the code, and claim rewards via in-game mail.',
    sourceUrl: 'https://genshin.hoyoverse.com/en/gift',
    expiresAt: '2026-01-31T23:59:59.000Z',
  },

  // Honkai: Star Rail
  {
    gameSlug: 'honkai-star-rail',
    gameTitle: 'Honkai: Star Rail',
    code: 'STARRAILGIFT',
    reward: '50 Stellar Jade, 2 Traveler’s Guide, 5 Bottled Soda & 10,000 Credits',
    status: 'active',
    howToRedeem: 'Visit hsr.hoyoverse.com/gift, log in with your HoYoverse account, select server region, and redeem.',
    sourceUrl: 'https://hsr.hoyoverse.com/gift',
  },

  // Zenless Zone Zero
  {
    gameSlug: 'zenless-zone-zero',
    gameTitle: 'Zenless Zone Zero',
    code: 'ZENLESSGIFT',
    reward: '50 Polychrome, 2 Official Investigator Log, 3 W-Engine Power Supply & 1 Bangboo Algorithm Module',
    status: 'active',
    howToRedeem: 'Visit zenless.hoyoverse.com/redemption or open Menu > More > Redemption Code in-game.',
    sourceUrl: 'https://zenless.hoyoverse.com/redemption',
  },

  // Wuthering Waves
  {
    gameSlug: 'wuthering-waves',
    gameTitle: 'Wuthering Waves',
    code: 'WUTHERINGGIFT',
    reward: '50 Astrite, 2 Premium Resonance Potion, 2 Medium Revival Inhaler & 10,000 Shell Credits',
    status: 'active',
    howToRedeem: 'Open Settings > Other Settings > Redemption Code in-game after reaching Union Level 2.',
    sourceUrl: 'https://wutheringwaves.kurogames.com/',
  },

  // Warframe (matches Steam entity slug 'warframe')
  {
    gameSlug: 'warframe',
    gameTitle: 'Warframe',
    code: 'PARVOS',
    reward: 'Golden Hand Decoration (official promo glyph/item)',
    status: 'active',
    howToRedeem: 'Go to warframe.com/promocode while signed in and enter the code, or redeem inside the in-game Market console.',
    sourceUrl: 'https://www.warframe.com/promocode',
  },
  {
    gameSlug: 'warframe',
    gameTitle: 'Warframe',
    code: 'WARFRAME',
    reward: 'Community promo unlock (check eligibility in account)',
    status: 'expired',
    howToRedeem: 'Go to warframe.com/promocode while signed in and enter the code.',
    sourceUrl: 'https://www.warframe.com/promocode',
    expiresAt: '2025-12-31T23:59:59.000Z',
  },

  // Dead by Daylight (matches Steam entity slug 'dead-by-dbd')
  {
    gameSlug: 'dead-by-dbd',
    gameTitle: 'Dead by Daylight',
    code: 'PRIDE',
    reward: 'Progress Pride Charm',
    status: 'active',
    howToRedeem: 'Launch Dead by Daylight, open the in-game Store, click Redeem Code in the top-right corner, and enter the code.',
    sourceUrl: 'https://deadbydaylight.com/',
  },
  {
    gameSlug: 'dead-by-dbd',
    gameTitle: 'Dead by Daylight',
    code: 'FLAGL',
    reward: 'Rainbow Flag Charm',
    status: 'active',
    howToRedeem: 'Launch Dead by Daylight, open the in-game Store, click Redeem Code in the top-right corner, and enter the code.',
    sourceUrl: 'https://deadbydaylight.com/',
  },

  // Destiny 2 (matches Steam entity slug 'destiny-2')
  {
    gameSlug: 'destiny-2',
    gameTitle: 'Destiny 2',
    code: 'XFV-KHP-N97',
    reward: 'The Visionary Emblem (Bungie.net universal code)',
    status: 'active',
    howToRedeem: 'Visit bungie.net/redeem, sign in with your linked platform account, enter the 9-character code, and restart the game.',
    sourceUrl: 'https://www.bungie.net/7/en/Codes/Redeem',
  },
  {
    gameSlug: 'destiny-2',
    gameTitle: 'Destiny 2',
    code: 'YRC-C3D-YNC',
    reward: 'A Classy Order Emblem',
    status: 'active',
    howToRedeem: 'Visit bungie.net/redeem, sign in with your linked platform account, enter the 9-character code.',
    sourceUrl: 'https://www.bungie.net/7/en/Codes/Redeem',
  },
  {
    gameSlug: 'destiny-2',
    gameTitle: 'Destiny 2',
    code: 'TNN-DKM-6LG',
    reward: 'Cyridiian Banner Emblem',
    status: 'active',
    howToRedeem: 'Visit bungie.net/redeem, sign in with your linked platform account, enter the 9-character code.',
    sourceUrl: 'https://www.bungie.net/7/en/Codes/Redeem',
  },

  // Roblox Blox Fruits
  {
    gameSlug: 'blox-fruits',
    gameTitle: 'Roblox: Blox Fruits',
    code: 'KITT_RESET',
    reward: 'Free Stat Refund',
    status: 'active',
    howToRedeem: 'Launch Blox Fruits on Roblox, click the blue gift/settings icon on the left side, paste the code, and press Redeem.',
    sourceUrl: 'https://www.roblox.com/',
  },
  {
    gameSlug: 'blox-fruits',
    gameTitle: 'Roblox: Blox Fruits',
    code: 'SUB2GAMERROBOT_EXP1',
    reward: '2x EXP Boost (30 minutes)',
    status: 'active',
    howToRedeem: 'Launch Blox Fruits on Roblox, click the blue gift/settings icon on the left side, paste the code, and press Redeem.',
    sourceUrl: 'https://www.roblox.com/',
  },
];
