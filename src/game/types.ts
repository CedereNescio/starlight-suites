export type HotelId = 'sunset_inn' | 'grand_palace' | 'boardwalk_pier' | 'mega_resort';
export type PropertyId = 'power_co' | HotelId;

export type VibeTag =
  | 'Classic'
  | 'Retro'
  | 'Hangout'
  | 'Spooky'
  | 'Western'
  | 'Luxury'
  | 'Whimsical'
  | 'Glam'
  | 'Music'
  | 'Foodie'
  | 'Cafe'
  | 'Cozy'
  | 'Quirky'
  | 'SciFi'
  | 'Fantasy';

export type RoomKind = 'suite' | 'brand' | 'attraction' | 'combo';

export type RoomDecorId = 'classic' | 'fairy_lights' | 'neon_trim' | 'royal_velvet';

export interface RoomDecorDefinition {
  id: RoomDecorId;
  name: string;
  description: string;
  costGold: number;
  rentBonusPct: number;
  previewGradient: string;
}

export type RoomId =
  | 'classic'
  | 'groovy_basement'
  | 'bunker_mysteries'
  | 'goldrush_saloon'
  | 'dollhouse_cloud'
  | 'velvet_recording'
  | 'test_kitchen'
  | 'diamond_vault'
  | 'central_perkup'
  | 'neon_bowling'
  | 'almonds_cat_cafe'
  | 'pops_junk_room'
  | 'greendale_study'
  | 'vault_shelter'
  | 'outlaw_camp'
  | 'mustang_canyon'
  | 'dragonborn_hall'
  // v1.4 2-Floor-Tall Vertical Attractions
  | 'trampoline_park'
  | 'mega_aquarium'
  | 'grand_theater'
  // v1.4 Parody Brand Venues
  | 'bucks_roastery'
  | 'bricktopia_shop'
  | 'wacdonalds_bar'
  | 'ikeyuh_lounge'
  // v1.4 Merged Combo Venues
  | 'combo_bistro'
  | 'combo_cat_bakery'
  | 'combo_rock_lanes'
  | 'combo_frontier_saloon';

export interface ComboRecipe {
  resultRoomId: RoomId;
  ingredients: [RoomId, RoomId];
}

export type VipId =
  | 'pedro'
  | 'sabrina'
  | 'keanu'
  | 'snoop'
  | 'elvis'
  | 'dwayne'
  | 'taylor'
  | 'melanie'
  | 'gordon'
  | 'dolly'
  | 'pops'
  | 'willyham'
  | 'mj'
  | 'spooderman'
  | 'redmo'
  | 'donnie'
  | 'kim'
  | 'kanyay'
  | 'gambingo'
  | 'rachael'
  | 'adam'
  | 'piggish'
  | 'markipillar';

export type CameoId =
  | 'almond'
  | 'perkup_barista'
  | 'perkup_guitar'
  | 'greendale_pal'
  | 'bunker_angel'
  | 'groovy_pal';

export interface CameoDefinition {
  id: CameoId;
  name: string;
  shortTitle: string;
  roomId: RoomId;
  assetFile: string;
  rentBonusPct: number;
  blurb: string;
  isPet?: boolean;
}

export interface ActiveSidewalkCameo {
  cameoId: CameoId;
  hotelId: HotelId;
  spawnedAt: number;
  expiresAt: number;
}

export interface RoomDefinition {
  id: RoomId;
  name: string;
  shortName: string;
  kind: RoomKind;
  width: 1 | 2;
  height: 1 | 2;
  description: string;
  tags: VibeTag[];
  cost: number;
  baseRent: number;
  rentCycleSec: number;
  buildSec: number;
  paintSec: number;
  accentBg: string;
  accentBorder: string;
  emoji: string;
  assetFile: string;
  foregroundAssetFile: string;
  isCombo?: boolean;
  sourceRoomIds?: [RoomId, RoomId];
  preservedCameos?: CameoId[];
}

export interface HotelDefinition {
  id: HotelId;
  name: string;
  shortName: string;
  columns: 2 | 3 | 4;
  floors: number;
  maxExtraFloors: number;
  unlockCost: number;
  unlockVipsRequired: number;
  skyGradient: string;
  lobbyColor: string;
  assetFile: string;
  lobbyAssetFile: string;
  bellhopAssetFile: string;
  tagline: string;
}

export interface VipRequirement {
  roomIds?: RoomId[];
  minRoomStar?: { roomId: RoomId; star: number };
  requiredTag?: VibeTag;
  minUniqueTypes: number;
}

export interface VipDefinition {
  id: VipId;
  name: string;
  parodyOf: string;
  bio: string;
  reviewQuote: string;
  wishlistText: string;
  requirements: VipRequirement;
  favoriteRoomIds: RoomId[];
  goldBarReward: number;
  accentColor: string;
  emoji: string;
  assetFile: string;
  altAssetFile?: string;
  altOutfitName?: string;
}

export type RoomState =
  | 'framing'
  | 'building'
  | 'unpainted'
  | 'painting'
  | 'ready_to_open'
  | 'open';

export interface RoomInstance {
  uid: string;
  roomId: RoomId;
  hotelId: HotelId;
  floorIndex: number; // 0 = bottom buildable floor (bottom-most occupied floor for height=2)
  slotIndex: number; // 0 .. columns-1 (left-most occupied column for width=2)
  star: 1 | 2 | 3;
  state: RoomState;
  progress: number; // 0..1 for building, painting, or rent cycle
  rentReady: boolean;
  fireTapsRemaining?: number; // > 0 when room has a Chance Card fire
  decor?: RoomDecorId; // active equipped Gold cosmetic trim
  unlockedDecors?: RoomDecorId[]; // unlocked Gold cosmetic trims on this room
}

export interface ActiveVipVisit {
  vipId: VipId;
  roomUid: string;
  hotelId: HotelId;
  arrivedAt: number;
  expiresAt: number;
}

export interface ActiveBurglar {
  roomUid: string;
  hotelId: HotelId;
  spawnedAt: number;
  expiresAt: number;
}

export type ChanceCardType =
  | 'room_fire'
  | 'gold_windfall'
  | 'rush_boost'
  | 'vip_buzz'
  | 'grand_tip'
  | 'plumbing_bill';

export interface ChanceCardOutcome {
  type: ChanceCardType;
  title: string;
  subtitle: string;
  isPositive: boolean;
  cashDelta?: number;
  goldDelta?: number;
  roomUid?: string;
  vipId?: VipId;
}

export type BannerKind = 'vip' | 'burglar' | 'chance' | 'unlock';

export interface QueuedBanner {
  id: string;
  kind: BannerKind;
  title: string;
  subtitle: string;
  urgent?: boolean;
  hotelId?: HotelId;
  createdAt: number;
}

export interface FloatingText {
  id: string;
  text: string;
  color: string;
  x: number; // percentage 0..100 or viewport px
  y: number;
}

export interface OfflineEarningsReport {
  secondsAway: number;
  cashEarned: number;
}

export type StreetEventId = 'food_truck' | 'ice_cream' | 'photo_op';

export interface StreetEventDefinition {
  id: StreetEventId;
  name: string;
  shortName: string;
  description: string;
  benefitBadge: string;
  costGold: number;
  durationMs: number;
  rentBonusPct: number; // e.g., 30 for +30%
  vipChanceBonusPct: number; // e.g., 50 for +50%
  extraTraffic: boolean;
  assetFile: string;
  accentBg: string;
}

export interface ActiveStreetEvent {
  id: StreetEventId;
  hotelId: HotelId;
  endsAt: number;
}

export interface GameState {
  saveVersion: number;
  version: number; // kept in sync with saveVersion for backward compatibility
  cash: number;
  goldBars: number;
  power: number; // 0..100
  ribbonCut: boolean;
  activeView: PropertyId;
  unlockedHotels: Record<HotelId, boolean>;
  extraFloors: Record<HotelId, number>;
  rooms: RoomInstance[];
  discoveredVips: VipId[];
  unseenVipIds: VipId[];
  unlockedVipAlts: VipId[];
  equippedVipAlts: VipId[];
  discoveredCombos: RoomId[];
  recruitedCameos: CameoId[];
  activeSidewalkCameo: ActiveSidewalkCameo | null;
  activeVip: ActiveVipVisit | null;
  activeBurglar: ActiveBurglar | null;
  activeStreetEvents: Partial<Record<HotelId, ActiveStreetEvent | null>>;
  powerSurgeUntil: number; // epoch ms, 0 if inactive
  rushBoostUntil: number; // epoch ms, 0 if inactive
  chanceCardReady: boolean;
  nextChanceCardAt: number; // epoch ms
  muted: boolean;
  lastSavedAt: number;
  totalRentCollected: number;
  totalVipsServed: number;
}
