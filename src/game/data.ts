import {
  HotelDefinition,
  HotelId,
  RoomDefinition,
  RoomId,
  StreetEventDefinition,
  StreetEventId,
  VipDefinition,
  VipId,
} from './types';

export function assetUrl(filename: string): string {
  return `${import.meta.env.BASE_URL}assets/${filename}`;
}

export const HOTELS: Record<HotelId, HotelDefinition> = {
  sunset_inn: {
    id: 'sunset_inn',
    name: 'Sunset Strip Inn',
    shortName: 'Sunset Inn',
    floors: 5,
    unlockCost: 0,
    unlockVipsRequired: 0,
    skyGradient: 'from-[#FF9F68] via-[#FFBE7B] to-[#FFE29F]',
    lobbyColor: '#E86A4A',
    assetFile: 'bg-sunset-inn.png',
    lobbyAssetFile: 'lobby-sunset-inn.png',
    bellhopAssetFile: 'npc-bellhop-sunset.png',
  },
  grand_palace: {
    id: 'grand_palace',
    name: 'Grand Boulevard Palace',
    shortName: 'Grand Palace',
    floors: 8,
    unlockCost: 6500,
    unlockVipsRequired: 4,
    skyGradient: 'from-[#3B2E7E] via-[#6D47A6] to-[#E58AB5]',
    lobbyColor: '#D49B35',
    assetFile: 'bg-grand-palace.png',
    lobbyAssetFile: 'lobby-grand-palace.png',
    bellhopAssetFile: 'npc-bellhop-palace.png',
  },
};

export const PROPERTY_ORDER: Array<'power_co' | HotelId> = [
  'power_co',
  'sunset_inn',
  'grand_palace',
];

export const ROOMS: Record<RoomId, RoomDefinition> = {
  classic: {
    id: 'classic',
    name: 'Cozy Classic Suite',
    shortName: 'Cozy Classic',
    kind: 'suite',
    description: 'Sunny yellow wallpaper, gleaming brass bed, and a vintage travel trunk.',
    tags: ['Classic'],
    cost: 180,
    baseRent: 140,
    rentCycleSec: 45,
    buildSec: 15,
    paintSec: 10,
    accentBg: '#FEF08A',
    accentBorder: '#CA8A04',
    emoji: '🛏️',
    assetFile: 'room-classic.png',
    foregroundAssetFile: 'fg-cozy-lounge.png',
  },
  groovy_basement: {
    id: 'groovy_basement',
    name: 'The Groovy Basement',
    shortName: 'Groovy Basement',
    kind: 'suite',
    description: 'Wood paneling, orange shag rug, plaid couch, and a bubbling lava lamp.',
    tags: ['Retro', 'Hangout'],
    cost: 380,
    baseRent: 245,
    rentCycleSec: 55,
    buildSec: 18,
    paintSec: 12,
    accentBg: '#FDBA74',
    accentBorder: '#C2410C',
    emoji: '🪩',
    assetFile: 'room-groovy_basement.png',
    foregroundAssetFile: 'fg-retro-hangout.png',
  },
  bunker_mysteries: {
    id: 'bunker_mysteries',
    name: 'Bunker of Mysteries',
    shortName: 'Bunker Mysteries',
    kind: 'suite',
    description: 'Warm wood library, salt-circle mat, black muscle-car bed, and brass relics.',
    tags: ['Spooky', 'Retro'],
    cost: 580,
    baseRent: 345,
    rentCycleSec: 65,
    buildSec: 21,
    paintSec: 14,
    accentBg: '#C4B5FD',
    accentBorder: '#5B21B6',
    emoji: '🔮',
    assetFile: 'room-bunker_mysteries.png',
    foregroundAssetFile: 'fg-cozy-lounge.png',
  },
  goldrush_saloon: {
    id: 'goldrush_saloon',
    name: 'Goldrush Saloon Suite',
    shortName: 'Goldrush Saloon',
    kind: 'suite',
    description: 'Swinging frontier doors, poker table, brass chandelier, and gold-dust scale.',
    tags: ['Western', 'Luxury'],
    cost: 800,
    baseRent: 470,
    rentCycleSec: 75,
    buildSec: 24,
    paintSec: 16,
    accentBg: '#FCD34D',
    accentBorder: '#92400E',
    emoji: '🤠',
    assetFile: 'room-goldrush_saloon.png',
    foregroundAssetFile: 'fg-bar-counter.png',
  },
  dollhouse_cloud: {
    id: 'dollhouse_cloud',
    name: 'Dollhouse Cloud Suite',
    shortName: 'Dollhouse Cloud',
    kind: 'suite',
    description: 'Pastel bows, checkered floor, fluffy clouds, and a glowing butterfly mobile.',
    tags: ['Whimsical', 'Glam'],
    cost: 1050,
    baseRent: 600,
    rentCycleSec: 82,
    buildSec: 26,
    paintSec: 18,
    accentBg: '#FBCFE8',
    accentBorder: '#BE185D',
    emoji: '🎀',
    assetFile: 'room-dollhouse_cloud.png',
    foregroundAssetFile: 'fg-luxury-suite.png',
  },
  velvet_recording: {
    id: 'velvet_recording',
    name: 'Velvet Recording Suite',
    shortName: 'Velvet Studio',
    kind: 'suite',
    description: 'Gold vinyl records, retro chrome mic, neon guitar sign, and classic jukebox.',
    tags: ['Music', 'Retro'],
    cost: 1300,
    baseRent: 760,
    rentCycleSec: 90,
    buildSec: 28,
    paintSec: 20,
    accentBg: '#FCA5A5',
    accentBorder: '#991B1B',
    emoji: '🎸',
    assetFile: 'room-velvet_recording.png',
    foregroundAssetFile: 'fg-retro-hangout.png',
  },
  test_kitchen: {
    id: 'test_kitchen',
    name: 'Five-Star Test Kitchen',
    shortName: 'Test Kitchen',
    kind: 'suite',
    description: 'Gleaming copper pots, marble island, brick oven, and a roaring chef stove.',
    tags: ['Foodie', 'Luxury'],
    cost: 1650,
    baseRent: 940,
    rentCycleSec: 102,
    buildSec: 31,
    paintSec: 22,
    accentBg: '#FED7AA',
    accentBorder: '#9A3412',
    emoji: '👨‍🍳',
    assetFile: 'room-test_kitchen.png',
    foregroundAssetFile: 'fg-bar-counter.png',
  },
  diamond_vault: {
    id: 'diamond_vault',
    name: 'Diamond Vault Suite',
    shortName: 'Diamond Vault',
    kind: 'suite',
    description: 'Round bank vault door, plush velvet lounge, and gleaming stacks of gold.',
    tags: ['Luxury', 'Glam'],
    cost: 2400,
    baseRent: 1320,
    rentCycleSec: 120,
    buildSec: 35,
    paintSec: 25,
    accentBg: '#A5F3FC',
    accentBorder: '#0E7490',
    emoji: '💎',
    assetFile: 'room-diamond_vault.png',
    foregroundAssetFile: 'fg-luxury-suite.png',
  },
  central_perkup: {
    id: 'central_perkup',
    name: 'Central Perk-Up Lounge',
    shortName: 'Central Perk-Up',
    kind: 'attraction',
    description: 'Plush orange couch, cozy brick wall, steaming giant mugs, and acoustic mic corner.',
    tags: ['Cafe', 'Hangout'],
    cost: 680,
    baseRent: 480,
    rentCycleSec: 70,
    buildSec: 22,
    paintSec: 15,
    accentBg: '#FDBA74',
    accentBorder: '#B45309',
    emoji: '☕',
    assetFile: 'room-central_perkup.png',
    foregroundAssetFile: 'fg-attraction-rail.png',
  },
  neon_bowling: {
    id: 'neon_bowling',
    name: 'Neon Strike Bowling',
    shortName: 'Neon Bowling',
    kind: 'attraction',
    description: 'Colorful retro lanes, glowing pins, and a vintage arcade cabinet.',
    tags: ['Hangout', 'Retro'],
    cost: 1200,
    baseRent: 810,
    rentCycleSec: 88,
    buildSec: 28,
    paintSec: 20,
    accentBg: '#93C5FD',
    accentBorder: '#1D4ED8',
    emoji: '🎳',
    assetFile: 'room-neon_bowling.png',
    foregroundAssetFile: 'fg-attraction-rail.png',
  },
};

export const ROOM_LIST: RoomDefinition[] = Object.values(ROOMS);
export const SUITE_LIST: RoomDefinition[] = ROOM_LIST.filter((r) => r.kind === 'suite');
export const ATTRACTION_LIST: RoomDefinition[] = ROOM_LIST.filter((r) => r.kind === 'attraction');

export const VIPS: Record<VipId, VipDefinition> = {
  pedro: {
    id: 'pedro',
    name: 'Pedro Pastels',
    parodyOf: 'Beloved Prestige Dad',
    bio: 'Always travels with a cozy knit cardigan and a tiny green plushie peeking from his satchel.',
    reviewQuote:
      'Coziest couch in town. My little green travel buddy loved the complimentary mugs.',
    wishlistText: 'Cozy Classic (★2) + Central Perk-Up + 2 unique room types',
    requirements: {
      roomIds: ['classic', 'central_perkup'],
      minRoomStar: { roomId: 'classic', star: 2 },
      minUniqueTypes: 2,
    },
    favoriteRoomIds: ['classic', 'central_perkup'],
    goldBarReward: 2,
    accentColor: '#60A5FA',
    emoji: '🧶',
    assetFile: 'vip-pedro.png',
  },
  sabrina: {
    id: 'sabrina',
    name: 'Sabrina Roofer',
    parodyOf: 'Espresso Pop Sweetheart',
    bio: 'Voluminous blonde blowout, sparkly baby-blue mini-dress, and an iced espresso always in hand.',
    reviewQuote:
      "That's that me espresso! Staying up way too late in the lounge—five sweet stars.",
    wishlistText: 'Central Perk-Up + any Glam room + 3 unique room types',
    requirements: {
      roomIds: ['central_perkup'],
      requiredTag: 'Glam',
      minUniqueTypes: 3,
    },
    favoriteRoomIds: ['central_perkup', 'dollhouse_cloud', 'diamond_vault'],
    goldBarReward: 3,
    accentColor: '#7DD3FC',
    emoji: '☕',
    assetFile: 'vip-sabrina.png',
  },
  keanu: {
    id: 'keanu',
    name: 'Keanu Breezes',
    parodyOf: 'Breathtaking Action Icon',
    bio: 'Leather jacket, polite bow to the bellhop, and a tiny golden puppy perched on his shoulder.',
    reviewQuote:
      "Whoa. The salt circle mat kept the hallway ghosts polite. You're breathtaking.",
    wishlistText: 'Bunker of Mysteries + 3 unique room types',
    requirements: {
      roomIds: ['bunker_mysteries'],
      minUniqueTypes: 3,
    },
    favoriteRoomIds: ['bunker_mysteries'],
    goldBarReward: 3,
    accentColor: '#A78BFA',
    emoji: '🐶',
    assetFile: 'vip-keanu.png',
  },
  snoop: {
    id: 'snoop',
    name: 'Snoop Corgi',
    parodyOf: 'West Coast Chill Legend',
    bio: 'Purple tracksuit, cool shades, gleaming gold chain, and an endless bowl of crispy snacks.',
    reviewQuote:
      "Laid back in the basement, rolling strikes upstairs. Fo' shizzle, five stars.",
    wishlistText: 'The Groovy Basement + Neon Strike Bowling + 3 unique room types',
    requirements: {
      roomIds: ['groovy_basement', 'neon_bowling'],
      minUniqueTypes: 3,
    },
    favoriteRoomIds: ['groovy_basement', 'neon_bowling'],
    goldBarReward: 3,
    accentColor: '#C084FC',
    emoji: '🕶️',
    assetFile: 'vip-snoop.png',
  },
  elvis: {
    id: 'elvis',
    name: 'Pelvis Parsley',
    parodyOf: 'The King of Rock & Roll',
    bio: 'Sky-high jet-black pompadour, rhinestone white jumpsuit, and a fried-banana sandwich.',
    reviewQuote:
      'Thank you, thank you very much! The jukebox acoustics shook the whole third floor.',
    wishlistText: 'Velvet Recording + The Groovy Basement + 4 unique room types',
    requirements: {
      roomIds: ['velvet_recording', 'groovy_basement'],
      minUniqueTypes: 4,
    },
    favoriteRoomIds: ['velvet_recording', 'groovy_basement'],
    goldBarReward: 4,
    accentColor: '#F87171',
    emoji: '🕺',
    assetFile: 'vip-elvis.png',
  },
  dwayne: {
    id: 'dwayne',
    name: 'Dwayne "The Pebble"',
    parodyOf: 'Action Megastar',
    bio: 'Raised eyebrow, crisp black turtleneck, silver chain, and surprisingly tiny pink dumbbells.',
    reviewQuote:
      'Can you smell what the hotel lobby is cooking? Needs heavier bowling balls though.',
    wishlistText: 'Goldrush Saloon + Neon Strike Bowling + 4 unique room types',
    requirements: {
      roomIds: ['goldrush_saloon', 'neon_bowling'],
      minUniqueTypes: 4,
    },
    favoriteRoomIds: ['goldrush_saloon', 'neon_bowling'],
    goldBarReward: 4,
    accentColor: '#FB923C',
    emoji: '💪',
    assetFile: 'vip-dwayne.png',
  },
  taylor: {
    id: 'taylor',
    name: 'Tay-Tay Swifts',
    parodyOf: 'Stadium Songstress',
    bio: 'Sparkly guitar, arms full of friendship bracelets, red lipstick, and a very fluffy cat.',
    reviewQuote:
      'Wrote three breakup anthems on the orange sofa before checkout. Enchanting stay!',
    wishlistText: 'Velvet Recording + Central Perk-Up + 4 unique room types',
    requirements: {
      roomIds: ['velvet_recording', 'central_perkup'],
      minUniqueTypes: 4,
    },
    favoriteRoomIds: ['velvet_recording', 'central_perkup'],
    goldBarReward: 4,
    accentColor: '#F472B6',
    emoji: '✨',
    assetFile: 'vip-taylor.png',
  },
  melanie: {
    id: 'melanie',
    name: 'Melancholy Marzipan',
    parodyOf: 'Pastel Dollhouse Dreamer',
    bio: 'Split pastel-pink/black hair with giant bows, dollhouse-goth outfit, and butterfly wings.',
    reviewQuote:
      'Floating clouds, spooky relics, and pastel tea—my favorite fever dream hotel.',
    wishlistText: 'Dollhouse Cloud + Bunker of Mysteries + 5 unique room types',
    requirements: {
      roomIds: ['dollhouse_cloud', 'bunker_mysteries'],
      minUniqueTypes: 5,
    },
    favoriteRoomIds: ['dollhouse_cloud', 'bunker_mysteries'],
    goldBarReward: 5,
    accentColor: '#F9A8D4',
    emoji: '🦋',
    assetFile: 'vip-melanie.png',
  },
  gordon: {
    id: 'gordon',
    name: 'Gourd-on Yellsay',
    parodyOf: 'Fiery Michelin Chef',
    bio: 'Spiky blonde hair, crisp white chef coat, glowing red pan, and a tiny brass megaphone.',
    reviewQuote:
      "FINALLY, SOME GOOD ROOM SERVICE! The pillows weren't raw. Brilliant.",
    wishlistText: 'Five-Star Test Kitchen + any Luxury room + 5 unique room types',
    requirements: {
      roomIds: ['test_kitchen'],
      requiredTag: 'Luxury',
      minUniqueTypes: 5,
    },
    favoriteRoomIds: ['test_kitchen', 'diamond_vault', 'goldrush_saloon'],
    goldBarReward: 5,
    accentColor: '#EF4444',
    emoji: '🔥',
    assetFile: 'vip-gordon.png',
  },
  dolly: {
    id: 'dolly',
    name: 'Dolly Part-Time',
    parodyOf: 'Country Rhinestone Queen',
    bio: 'Sky-high blonde hair, glittery rhinestone acoustic guitar, butterfly boots, and a giant smile.',
    reviewQuote:
      'It takes a lot of Gold Bars to look this fabulous, honey! Best tower on the strip.',
    wishlistText: 'Goldrush Saloon + Velvet Recording + 6 unique room types',
    requirements: {
      roomIds: ['goldrush_saloon', 'velvet_recording'],
      minUniqueTypes: 6,
    },
    favoriteRoomIds: ['goldrush_saloon', 'velvet_recording'],
    goldBarReward: 5,
    accentColor: '#FBBF24',
    emoji: '🤠',
    assetFile: 'vip-dolly.png',
  },
};

export const VIP_LIST: VipDefinition[] = Object.values(VIPS);

export const STAR_RENT_MULTIPLIER: Record<1 | 2 | 3, number> = {
  1: 1.0,
  2: 1.5,
  3: 2.0,
};

export function getUpgradeCost(roomId: RoomId, currentStar: 1 | 2 | 3): {
  cash: number;
  goldBars: number;
} | null {
  if (currentStar >= 3) return null;
  const def = ROOMS[roomId];
  if (currentStar === 1) {
    return {
      cash: Math.round(def.cost * 2.2),
      goldBars: 0,
    };
  }
  return {
    cash: Math.round(def.cost * 4.0),
    goldBars: 2,
  };
}

export const POWER_SURGE_COST_GOLD = 3;
export const POWER_SURGE_DURATION_MS = 12 * 60 * 1000; // 12 minutes
export const RUSH_BOOST_DURATION_MS = 2 * 60 * 1000; // 2 minutes
export const EXTRA_FLOOR_COSTS = [5, 8, 12] as const;
export const MAX_EXTRA_FLOORS = EXTRA_FLOOR_COSTS.length;

export function getExtraFloorCost(currentExtraFloors: number): number | null {
  if (currentExtraFloors < 0 || currentExtraFloors >= MAX_EXTRA_FLOORS) return null;
  return EXTRA_FLOOR_COSTS[currentExtraFloors];
}

export const GUEST_SPRITE_FILES: string[] = [
  'guest-1.png',
  'guest-2.png',
  'guest-3.png',
  'guest-4.png',
  'guest-5.png',
  'guest-6.png',
];

export const STREET_EVENTS: Record<StreetEventId, StreetEventDefinition> = {
  food_truck: {
    id: 'food_truck',
    name: 'Gourmet Food Truck',
    shortName: 'Food Truck',
    description: 'Sizzling street tacos & artisanal sliders draw hungry hotel guests!',
    benefitBadge: '+30% Rent Payout (10 min)',
    costGold: 3,
    durationMs: 10 * 60 * 1000,
    rentBonusPct: 30,
    vipChanceBonusPct: 0,
    extraTraffic: false,
    assetFile: 'event-food-truck.png',
    accentBg: '#DCFCE7',
  },
  ice_cream: {
    id: 'ice_cream',
    name: 'Retro Ice Cream Stand',
    shortName: 'Ice Cream',
    description: 'Pastel waffle cones and fairy lights bring lively sidewalk crowds!',
    benefitBadge: '+25% Rent + Lively Crowds (10 min)',
    costGold: 3,
    durationMs: 10 * 60 * 1000,
    rentBonusPct: 25,
    vipChanceBonusPct: 0,
    extraTraffic: true,
    assetFile: 'event-ice-cream.png',
    accentBg: '#FCE7F3',
  },
  photo_op: {
    id: 'photo_op',
    name: 'Celebrity Photo Op',
    shortName: 'Photo Op',
    description: 'Red carpet, velvet ropes, and flashbulbs attract famous VIPs!',
    benefitBadge: '+50% VIP Luck + 20% Rent (10 min)',
    costGold: 4,
    durationMs: 10 * 60 * 1000,
    rentBonusPct: 20,
    vipChanceBonusPct: 50,
    extraTraffic: true,
    assetFile: 'event-photo-op.png',
    accentBg: '#FEF3C7',
  },
};

export const STREET_EVENT_LIST: StreetEventDefinition[] = Object.values(STREET_EVENTS);


