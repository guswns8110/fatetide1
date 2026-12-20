export interface SteamGameSeed {
  appId: number;
  title: string;
  slug: string;
  genres: string[];
  popularityScore: number;
}

export const STEAM_GAME_SEEDS: SteamGameSeed[] = [
  // Top 25 live-service & blockbusters
  { appId: 730, title: 'Counter-Strike 2', slug: 'counter-strike-2', genres: ['FPS', 'Tactical', 'Competitive'], popularityScore: 100 },
  { appId: 570, title: 'Dota 2', slug: 'dota-2', genres: ['MOBA', 'Strategy', 'Esports'], popularityScore: 99 },
  { appId: 578080, title: 'PUBG: BATTLEGROUNDS', slug: 'pubg-battlegrounds', genres: ['Battle Royale', 'Shooter'], popularityScore: 97 },
  { appId: 2767030, title: 'Marvel Rivals', slug: 'marvel-rivals', genres: ['Hero Shooter', 'Action', 'Multiplayer'], popularityScore: 96 },
  { appId: 2246340, title: 'Monster Hunter Wilds', slug: 'monster-hunter-wilds', genres: ['Action RPG', 'Co-op'], popularityScore: 96 },
  { appId: 1172470, title: 'Apex Legends', slug: 'apex-legends', genres: ['Battle Royale', 'Hero Shooter'], popularityScore: 95 },
  { appId: 2694490, title: 'Path of Exile 2', slug: 'path-of-exile-2', genres: ['ARPG', 'Hack and Slash'], popularityScore: 95 },
  { appId: 252490, title: 'Rust', slug: 'rust', genres: ['Survival', 'Multiplayer', 'Crafting'], popularityScore: 94 },
  { appId: 271590, title: 'Grand Theft Auto V', slug: 'grand-theft-auto-v', genres: ['Open World', 'Action'], popularityScore: 94 },
  { appId: 1245620, title: 'ELDEN RING', slug: 'elden-ring', genres: ['Action RPG', 'Soulslike'], popularityScore: 94 },
  { appId: 1086940, title: "Baldur's Gate 3", slug: 'baldurs-gate-3', genres: ['RPG', 'Turn-Based'], popularityScore: 93 },
  { appId: 553850, title: 'HELLDIVERS 2', slug: 'helldivers-2', genres: ['Co-op Shooter', 'Action'], popularityScore: 93 },
  { appId: 1623730, title: 'Palworld', slug: 'palworld', genres: ['Survival', 'Open World', 'Creature'], popularityScore: 92 },
  { appId: 1091500, title: 'Cyberpunk 2077', slug: 'cyberpunk-2077', genres: ['RPG', 'Sci-Fi', 'Open World'], popularityScore: 92 },
  { appId: 413150, title: 'Stardew Valley', slug: 'stardew-valley', genres: ['Simulation', 'Farming', 'Indie'], popularityScore: 91 },
  { appId: 2358720, title: 'Black Myth: Wukong', slug: 'black-myth-wukong', genres: ['Action RPG', 'Mythology'], popularityScore: 91 },
  { appId: 1938090, title: 'Call of Duty', slug: 'call-of-duty', genres: ['FPS', 'Multiplayer'], popularityScore: 91 },
  { appId: 230410, title: 'Warframe', slug: 'warframe', genres: ['Looter Shooter', 'Sci-Fi', 'Co-op'], popularityScore: 90 },
  { appId: 359550, title: "Tom Clancy's Rainbow Six Siege", slug: 'rainbow-six-siege', genres: ['Tactical', 'FPS', 'Esports'], popularityScore: 90 },
  { appId: 381210, title: 'Dead by Daylight', slug: 'dead-by-dbd', genres: ['Horror', 'Multiplayer'], popularityScore: 89 },
  { appId: 105600, title: 'Terraria', slug: 'terraria', genres: ['Sandbox', 'Adventure', 'Indie'], popularityScore: 89 },
  { appId: 1422450, title: 'Deadlock', slug: 'deadlock', genres: ['MOBA', 'Hero Shooter'], popularityScore: 89 },
  { appId: 1085660, title: 'Destiny 2', slug: 'destiny-2', genres: ['FPS', 'Looter Shooter', 'MMO'], popularityScore: 88 },
  { appId: 440, title: 'Team Fortress 2', slug: 'team-fortress-2', genres: ['FPS', 'Hero Shooter'], popularityScore: 88 },
  { appId: 1203220, title: 'NARAKA: BLADEPOINT', slug: 'naraka-bladepoint', genres: ['Battle Royale', 'Action'], popularityScore: 87 },

  // 26–50: Major PC hits, shooters, ARPGs, MMOs
  { appId: 236390, title: 'War Thunder', slug: 'war-thunder', genres: ['Simulation', 'Action', 'Multiplayer'], popularityScore: 88 },
  { appId: 238960, title: 'Path of Exile', slug: 'path-of-exile', genres: ['ARPG', 'Hack and Slash'], popularityScore: 87 },
  { appId: 2507950, title: 'Delta Force', slug: 'delta-force', genres: ['FPS', 'Tactical', 'Multiplayer'], popularityScore: 87 },
  { appId: 292030, title: 'The Witcher 3: Wild Hunt', slug: 'the-witcher-3', genres: ['RPG', 'Open World'], popularityScore: 88 },
  { appId: 1174180, title: 'Red Dead Redemption 2', slug: 'red-dead-redemption-2', genres: ['Open World', 'Action', 'Adventure'], popularityScore: 89 },
  { appId: 1599340, title: 'Lost Ark', slug: 'lost-ark', genres: ['MMORPG', 'ARPG'], popularityScore: 84 },
  { appId: 306130, title: 'The Elder Scrolls Online', slug: 'elder-scrolls-online', genres: ['MMORPG', 'RPG'], popularityScore: 84 },
  { appId: 39210, title: 'FINAL FANTASY XIV Online', slug: 'final-fantasy-xiv', genres: ['MMORPG', 'RPG'], popularityScore: 86 },
  { appId: 582010, title: 'Monster Hunter: World', slug: 'monster-hunter-world', genres: ['Action RPG', 'Co-op'], popularityScore: 86 },
  { appId: 1446780, title: 'MONSTER HUNTER RISE', slug: 'monster-hunter-rise', genres: ['Action RPG', 'Co-op'], popularityScore: 84 },
  { appId: 2344520, title: 'Diablo IV', slug: 'diablo-iv', genres: ['ARPG', 'Hack and Slash'], popularityScore: 86 },
  { appId: 899770, title: 'Last Epoch', slug: 'last-epoch', genres: ['ARPG', 'RPG'], popularityScore: 83 },
  { appId: 2073850, title: 'THE FINALS', slug: 'the-finals', genres: ['FPS', 'Competitive', 'Action'], popularityScore: 85 },
  { appId: 1966720, title: 'Lethal Company', slug: 'lethal-company', genres: ['Horror', 'Co-op', 'Indie'], popularityScore: 85 },
  { appId: 739630, title: 'Phasmophobia', slug: 'phasmophobia', genres: ['Horror', 'Co-op', 'Indie'], popularityScore: 85 },
  { appId: 221100, title: 'DayZ', slug: 'dayz', genres: ['Survival', 'Open World', 'FPS'], popularityScore: 85 },
  { appId: 2399830, title: 'ARK: Survival Ascended', slug: 'ark-survival-ascended', genres: ['Survival', 'Open World', 'Crafting'], popularityScore: 84 },
  { appId: 346110, title: 'ARK: Survival Evolved', slug: 'ark-survival-evolved', genres: ['Survival', 'Open World'], popularityScore: 83 },
  { appId: 251570, title: '7 Days to Die', slug: '7-days-to-die', genres: ['Survival', 'Horror', 'Crafting'], popularityScore: 84 },
  { appId: 892970, title: 'Valheim', slug: 'valheim', genres: ['Survival', 'Co-op', 'Crafting'], popularityScore: 86 },
  { appId: 1203620, title: 'Enshrouded', slug: 'enshrouded', genres: ['Survival', 'Action RPG', 'Co-op'], popularityScore: 84 },
  { appId: 1326470, title: 'Sons Of The Forest', slug: 'sons-of-the-forest', genres: ['Survival', 'Horror', 'Co-op'], popularityScore: 83 },
  { appId: 242760, title: 'The Forest', slug: 'the-forest', genres: ['Survival', 'Horror', 'Co-op'], popularityScore: 82 },
  { appId: 1604030, title: 'V Rising', slug: 'v-rising', genres: ['Survival', 'Action RPG', 'Crafting'], popularityScore: 83 },
  { appId: 275850, title: "No Man's Sky", slug: 'no-mans-sky', genres: ['Survival', 'Sci-Fi', 'Open World'], popularityScore: 85 },

  // 51–75: Strategy, management, racing, simulation
  { appId: 289070, title: "Sid Meier's Civilization VI", slug: 'civilization-vi', genres: ['Strategy', 'Turn-Based'], popularityScore: 86 },
  { appId: 1295660, title: "Sid Meier's Civilization VII", slug: 'civilization-vii', genres: ['Strategy', 'Turn-Based'], popularityScore: 86 },
  { appId: 394360, title: 'Hearts of Iron IV', slug: 'hearts-of-iron-iv', genres: ['Strategy', 'Simulation'], popularityScore: 85 },
  { appId: 281990, title: 'Stellaris', slug: 'stellaris', genres: ['Strategy', 'Sci-Fi'], popularityScore: 84 },
  { appId: 1158310, title: 'Crusader Kings III', slug: 'crusader-kings-iii', genres: ['Strategy', 'RPG'], popularityScore: 84 },
  { appId: 236850, title: 'Europa Universalis IV', slug: 'europa-universalis-iv', genres: ['Strategy', 'Simulation'], popularityScore: 82 },
  { appId: 1142710, title: 'Total War: WARHAMMER III', slug: 'total-war-warhammer-iii', genres: ['Strategy', 'Turn-Based'], popularityScore: 84 },
  { appId: 1466860, title: 'Age of Empires IV', slug: 'age-of-empires-iv', genres: ['Strategy', 'Esports'], popularityScore: 82 },
  { appId: 813780, title: 'Age of Empires II: Definitive Edition', slug: 'age-of-empires-ii-de', genres: ['Strategy', 'Esports'], popularityScore: 84 },
  { appId: 294100, title: 'RimWorld', slug: 'rimworld', genres: ['Simulation', 'Strategy', 'Indie'], popularityScore: 86 },
  { appId: 427520, title: 'Factorio', slug: 'factorio', genres: ['Simulation', 'Strategy', 'Indie'], popularityScore: 86 },
  { appId: 526870, title: 'Satisfactory', slug: 'satisfactory', genres: ['Simulation', 'Co-op', 'Crafting'], popularityScore: 85 },
  { appId: 227300, title: 'Euro Truck Simulator 2', slug: 'euro-truck-simulator-2', genres: ['Simulation', 'Racing'], popularityScore: 85 },
  { appId: 270880, title: 'American Truck Simulator', slug: 'american-truck-simulator', genres: ['Simulation', 'Racing'], popularityScore: 82 },
  { appId: 1551360, title: 'Forza Horizon 5', slug: 'forza-horizon-5', genres: ['Racing', 'Open World'], popularityScore: 84 },
  { appId: 244210, title: 'Assetto Corsa', slug: 'assetto-corsa', genres: ['Racing', 'Simulation'], popularityScore: 83 },
  { appId: 252950, title: 'Rocket League', slug: 'rocket-league', genres: ['Racing', 'Esports', 'Multiplayer'], popularityScore: 84 },
  { appId: 2252570, title: 'Football Manager 2024', slug: 'football-manager-2024', genres: ['Simulation', 'Strategy'], popularityScore: 84 },
  { appId: 255710, title: 'Cities: Skylines', slug: 'cities-skylines', genres: ['Simulation', 'Strategy'], popularityScore: 82 },
  { appId: 949230, title: 'Cities: Skylines II', slug: 'cities-skylines-ii', genres: ['Simulation', 'Strategy'], popularityScore: 81 },
  { appId: 1222670, title: 'The Sims 4', slug: 'the-sims-4', genres: ['Simulation', 'Casual'], popularityScore: 85 },
  { appId: 2183900, title: 'Warhammer 40,000: Space Marine 2', slug: 'space-marine-2', genres: ['Action', 'Co-op Shooter'], popularityScore: 85 },
  { appId: 2669320, title: 'EA SPORTS FC 25', slug: 'ea-sports-fc-25', genres: ['Sports', 'Multiplayer'], popularityScore: 84 },
  { appId: 2878980, title: 'NBA 2K25', slug: 'nba-2k25', genres: ['Sports', 'Multiplayer'], popularityScore: 82 },
  { appId: 1771300, title: 'Kingdom Come: Deliverance II', slug: 'kingdom-come-deliverance-2', genres: ['RPG', 'Open World'], popularityScore: 86 },

  // 76–100: Action, fighting, indie, roguelike, sci-fi
  { appId: 1145360, title: 'Hades', slug: 'hades', genres: ['Roguelike', 'Action', 'Indie'], popularityScore: 84 },
  { appId: 1145350, title: 'Hades II', slug: 'hades-ii', genres: ['Roguelike', 'Action', 'Indie'], popularityScore: 85 },
  { appId: 2379780, title: 'Balatro', slug: 'balatro', genres: ['Roguelike', 'Indie', 'Strategy'], popularityScore: 86 },
  { appId: 646570, title: 'Slay the Spire', slug: 'slay-the-spire', genres: ['Roguelike', 'Strategy', 'Indie'], popularityScore: 84 },
  { appId: 250900, title: 'The Binding of Isaac: Rebirth', slug: 'binding-of-isaac-rebirth', genres: ['Roguelike', 'Indie'], popularityScore: 83 },
  { appId: 1794680, title: 'Vampire Survivors', slug: 'vampire-survivors', genres: ['Roguelike', 'Indie', 'Action'], popularityScore: 83 },
  { appId: 632360, title: 'Risk of Rain 2', slug: 'risk-of-rain-2', genres: ['Roguelike', 'Co-op Shooter', 'Indie'], popularityScore: 83 },
  { appId: 367520, title: 'Hollow Knight', slug: 'hollow-knight', genres: ['Indie', 'Action', 'Adventure'], popularityScore: 84 },
  { appId: 548430, title: 'Deep Rock Galactic', slug: 'deep-rock-galactic', genres: ['Co-op Shooter', 'FPS', 'Indie'], popularityScore: 84 },
  { appId: 4000, title: "Garry's Mod", slug: 'garrys-mod', genres: ['Sandbox', 'Multiplayer'], popularityScore: 85 },
  { appId: 322330, title: "Don't Starve Together", slug: 'dont-starve-together', genres: ['Survival', 'Co-op', 'Indie'], popularityScore: 84 },
  { appId: 1364780, title: 'Street Fighter 6', slug: 'street-fighter-6', genres: ['Fighting', 'Esports'], popularityScore: 83 },
  { appId: 1778820, title: 'TEKKEN 8', slug: 'tekken-8', genres: ['Fighting', 'Esports'], popularityScore: 82 },
  { appId: 1384160, title: 'GUILTY GEAR -STRIVE-', slug: 'guilty-gear-strive', genres: ['Fighting', 'Esports'], popularityScore: 80 },
  { appId: 1942280, title: 'Brotato', slug: 'brotato', genres: ['Roguelike', 'Indie', 'Action'], popularityScore: 81 },
  { appId: 1716740, title: 'Starfield', slug: 'starfield', genres: ['RPG', 'Sci-Fi', 'Open World'], popularityScore: 82 },
  { appId: 489830, title: 'The Elder Scrolls V: Skyrim SE', slug: 'skyrim-special-edition', genres: ['RPG', 'Open World'], popularityScore: 85 },
  { appId: 377160, title: 'Fallout 4', slug: 'fallout-4', genres: ['RPG', 'Open World'], popularityScore: 84 },
  { appId: 1151340, title: 'Fallout 76', slug: 'fallout-76', genres: ['MMORPG', 'Survival', 'RPG'], popularityScore: 81 },
  { appId: 2050650, title: 'Resident Evil 4', slug: 'resident-evil-4', genres: ['Horror', 'Action'], popularityScore: 83 },
  { appId: 814380, title: 'Sekiro: Shadows Die Twice', slug: 'sekiro-shadows-die-twice', genres: ['Action RPG', 'Soulslike'], popularityScore: 83 },
  { appId: 374320, title: 'DARK SOULS III', slug: 'dark-souls-iii', genres: ['Action RPG', 'Soulslike'], popularityScore: 83 },
  { appId: 594650, title: 'Hunt: Showdown 1896', slug: 'hunt-showdown-1896', genres: ['FPS', 'Horror', 'Multiplayer'], popularityScore: 82 },
  { appId: 107410, title: 'Arma 3', slug: 'arma-3', genres: ['Tactical', 'Simulation', 'FPS'], popularityScore: 81 },
  { appId: 686810, title: 'Hell Let Loose', slug: 'hell-let-loose', genres: ['FPS', 'Tactical', 'Multiplayer'], popularityScore: 81 },
];

export function getSteamHeaderImage(appId: number): string {
  return `https://cdn.cloudflare.steamstatic.com/steam/apps/${appId}/header.jpg`;
}

export function getSteamStoreUrl(appId: number): string {
  return `https://store.steampowered.com/app/${appId}/`;
}
