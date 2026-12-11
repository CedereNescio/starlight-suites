export type PropertyId = 'power_co' | 'sunset_inn' | 'grand_palace';
export type HotelId = 'sunset_inn' | 'grand_palace';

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

export type RoomKind = 'suite' | 'attraction';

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
  | 'dragonborn_hall';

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
}

export interface HotelDefinition {
  id: HotelId;
  name: string;
  shortName: string;
  floors: number;
  unlockCost: number;
  unlockVipsRequired: number;
  skyGradient: string;
  lobbyColor: string;
  assetFile: string;
  lobbyAssetFile: string;
  bellhopAssetFile: string;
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
  floorIndex: number; // 0 = bottom buildable floor
  slotIndex: 0 | 1; // 0 = left (or full-width attraction), 1 = right
  star: 1 | 2 | 3;
  state: RoomState;
  progress: number; // 0..1 for building, painting, or rent cycle
  rentReady: boolean;
  fireTapsRemaining?: number; // > 0 when room has a Chance Card fire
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

