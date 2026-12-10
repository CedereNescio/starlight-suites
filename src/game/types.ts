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
  | 'Cafe';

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
  | 'neon_bowling';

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
  | 'dolly';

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

export interface GameState {
  version: number;
  cash: number;
  goldBars: number;
  power: number; // 0..100
  ribbonCut: boolean;
  activeView: PropertyId;
  unlockedHotels: Record<HotelId, boolean>;
  rooms: RoomInstance[];
  discoveredVips: VipId[];
  unseenVipIds: VipId[];
  activeVip: ActiveVipVisit | null;
  activeBurglar: ActiveBurglar | null;
  muted: boolean;
  lastSavedAt: number;
  totalRentCollected: number;
  totalVipsServed: number;
}
