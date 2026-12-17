import {
  CAMEOS,
  HOTEL_IDS,
  HOTELS,
  MAX_EXTRA_FLOORS,
  PROPERTY_ORDER,
  ROOM_DECORS,
  ROOMS,
  STREET_EVENTS,
  VIPS,
} from './data';
import {
  ActiveStreetEvent,
  CameoId,
  GameState,
  HotelId,
  PropertyId,
  RoomDecorId,
  RoomId,
  RoomInstance,
  RoomState,
  StreetEventId,
  VipId,
} from './types';

export const CURRENT_SAVE_VERSION = 5;
export const SAVE_KEY_V5 = 'starlight_suites_save_v5';
export const SAVE_KEY_V4 = 'starlight_suites_save_v4';
export const SAVE_KEY_V3 = 'starlight_suites_save_v3';
export const SAVE_KEY_V2 = 'starlight_suites_save_v2';
export const SAVE_KEY_V1 = 'starlight_suites_save_v1';
export const SAVE_KEY_BACKUP = 'starlight_suites_save_raw_backup';
const SAVE_CODE_PREFIX_V5 = 'SS5:';
const SAVE_CODE_PREFIX_V4 = 'SS4:';
const SAVE_CODE_PREFIX_V3 = 'SS3:';
const SAVE_CODE_PREFIX_V2 = 'SS2:';

function safeGetItem(key: string): string | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null;
  } catch {
    return null;
  }
}

function safeSetItem(key: string, value: string): boolean {
  try {
    if (typeof localStorage === 'undefined') return false;
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

export function getRawSaveForRecovery(): string {
  return (
    safeGetItem(SAVE_KEY_V5) ||
    safeGetItem(SAVE_KEY_V4) ||
    safeGetItem(SAVE_KEY_V3) ||
    safeGetItem(SAVE_KEY_V2) ||
    safeGetItem(SAVE_KEY_V1) ||
    safeGetItem(SAVE_KEY_BACKUP) ||
    ''
  );
}

const VALID_VIEWS = new Set<PropertyId>(PROPERTY_ORDER);
const VALID_ROOM_STATES = new Set<RoomState>([
  'framing',
  'building',
  'unpainted',
  'painting',
  'ready_to_open',
  'open',
]);

export function createInitialState(): GameState {
  const now = Date.now();
  return {
    saveVersion: CURRENT_SAVE_VERSION,
    version: CURRENT_SAVE_VERSION,
    cash: 0,
    goldBars: 2,
    power: 100,
    ribbonCut: false,
    activeView: 'sunset_inn',
    unlockedHotels: {
      sunset_inn: true,
      grand_palace: false,
      boardwalk_pier: false,
      mega_resort: false,
    },
    extraFloors: {
      sunset_inn: 0,
      grand_palace: 0,
      boardwalk_pier: 0,
      mega_resort: 0,
    },
    rooms: [],
    discoveredVips: [],
    unseenVipIds: [],
    unlockedVipAlts: [],
    equippedVipAlts: [],
    discoveredCombos: [],
    recruitedCameos: [],
    activeSidewalkCameo: null,
    activeVip: null,
    activeBurglar: null,
    activeStreetEvents: {},
    powerSurgeUntil: 0,
    rushBoostUntil: 0,
    chanceCardReady: false,
    nextChanceCardAt: now + 240000 + Math.floor(Math.random() * 120000), // 4-6 minutes
    muted: false,
    lastSavedAt: now,
    totalRentCollected: 0,
    totalVipsServed: 0,
  };
}

function clampNumber(val: unknown, fallback: number, min = 0, max = Number.MAX_SAFE_INTEGER): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.min(max, Math.max(min, val));
}

function sanitizeDecorId(val: unknown): RoomDecorId | undefined {
  if (typeof val === 'string' && val in ROOM_DECORS) {
    return val as RoomDecorId;
  }
  return undefined;
}

function sanitizeRooms(rawRooms: unknown): RoomInstance[] {
  if (!Array.isArray(rawRooms)) return [];
  const valid: RoomInstance[] = [];
  for (const item of rawRooms) {
    if (!item || typeof item !== 'object') continue;
    const r = item as Record<string, unknown>;
    const roomId = r.roomId as RoomId;
    const hotelId = r.hotelId as HotelId;
    const def = ROOMS[roomId];
    const hotel = HOTELS[hotelId];
    if (!def || !hotel) continue;

    const rawState = r.state as RoomState;
    const state: RoomState = VALID_ROOM_STATES.has(rawState) ? rawState : 'open';
    const starVal = r.star === 2 ? 2 : r.star === 3 ? 3 : 1;
    const maxSlot = Math.max(0, hotel.columns - def.width);
    const rawSlot = Math.floor(clampNumber(r.slotIndex, 0, 0, maxSlot));
    const slotVal = def.width === hotel.columns ? 0 : Math.min(maxSlot, Math.max(0, rawSlot));
    const maxFloor = hotel.floors + hotel.maxExtraFloors - def.height;
    const floorIndex = Math.max(0, Math.floor(clampNumber(r.floorIndex, 0, 0, maxFloor)));
    const fireTaps = Math.max(0, Math.floor(clampNumber(r.fireTapsRemaining, 0, 0, 10)));

    const unlockedDecors = Array.isArray(r.unlockedDecors)
      ? Array.from(
          new Set(
            r.unlockedDecors.filter(
              (d): d is RoomDecorId => typeof d === 'string' && d in ROOM_DECORS && d !== 'classic'
            )
          )
        )
      : undefined;
    const rawDecor = sanitizeDecorId(r.decor);
    const decor =
      rawDecor && rawDecor !== 'classic' && unlockedDecors?.includes(rawDecor)
        ? rawDecor
        : undefined;

    valid.push({
      uid:
        typeof r.uid === 'string' && r.uid.length > 0
          ? r.uid
          : `migrated_${Date.now().toString(36)}_${valid.length}`,
      roomId,
      hotelId,
      floorIndex,
      slotIndex: slotVal,
      star: starVal,
      state,
      progress: clampNumber(r.progress, 0, 0, 1),
      rentReady: Boolean(r.rentReady),
      fireTapsRemaining: fireTaps > 0 ? fireTaps : undefined,
      decor,
      unlockedDecors: unlockedDecors && unlockedDecors.length > 0 ? unlockedDecors : undefined,
    });
  }
  return valid;
}

function sanitizeVipList(rawList: unknown): VipId[] {
  if (!Array.isArray(rawList)) return [];
  const unique = new Set<VipId>();
  for (const id of rawList) {
    if (typeof id === 'string' && id in VIPS) {
      unique.add(id as VipId);
    }
  }
  return Array.from(unique);
}

function sanitizeStreetEvents(
  rawEvents: unknown,
  now: number
): Partial<Record<HotelId, ActiveStreetEvent | null>> {
  const result: Partial<Record<HotelId, ActiveStreetEvent | null>> = {};
  if (!rawEvents || typeof rawEvents !== 'object') return result;
  const obj = rawEvents as Record<string, unknown>;
  for (const hotelId of HOTEL_IDS) {
    const ev = obj[hotelId];
    if (!ev || typeof ev !== 'object') continue;
    const rec = ev as Record<string, unknown>;
    const id = rec.id as StreetEventId;
    const endsAt = clampNumber(rec.endsAt, 0, 0);
    if (id in STREET_EVENTS && endsAt > now) {
      result[hotelId] = { id, hotelId, endsAt };
    }
  }
  return result;
}

/**
 * Non-destructive migrator that upgrades v1.0, v1.1 (v2), v1.2 (v3), and v1.3/v1.3.2 (v4)
 * saves cleanly into the v5 generalized grid schema without ever wiping player progress.
 */
export function migrateSaveData(raw: unknown): GameState | null {
  if (!raw || typeof raw !== 'object') return null;
  const parsed = raw as Record<string, unknown>;
  const base = createInitialState();
  const now = Date.now();

  const rawUnlocked =
    parsed.unlockedHotels && typeof parsed.unlockedHotels === 'object'
      ? (parsed.unlockedHotels as Record<string, unknown>)
      : {};

  const rawExtra =
    parsed.extraFloors && typeof parsed.extraFloors === 'object'
      ? (parsed.extraFloors as Record<string, unknown>)
      : {};

  const rooms = sanitizeRooms(parsed.rooms);
  const discoveredVips = sanitizeVipList(parsed.discoveredVips);
  const unseenVipIds = sanitizeVipList(parsed.unseenVipIds);

  const unlockedVipAlts = sanitizeVipList(parsed.unlockedVipAlts).filter(
    (id) => Boolean(VIPS[id].altAssetFile)
  );
  const unlockedAltSet = new Set(unlockedVipAlts);
  const equippedVipAlts = sanitizeVipList(parsed.equippedVipAlts).filter((id) =>
    unlockedAltSet.has(id)
  );

  const discoveredCombosSet = new Set<RoomId>();
  if (Array.isArray(parsed.discoveredCombos)) {
    for (const id of parsed.discoveredCombos) {
      if (typeof id === 'string' && id in ROOMS && ROOMS[id as RoomId].isCombo) {
        discoveredCombosSet.add(id as RoomId);
      }
    }
  }
  // Also auto-register any combo rooms currently placed in the hotel
  for (const r of rooms) {
    if (ROOMS[r.roomId]?.isCombo) {
      discoveredCombosSet.add(r.roomId);
    }
  }

  const recruitedCameos: CameoId[] = Array.isArray(parsed.recruitedCameos)
    ? Array.from(
        new Set(
          parsed.recruitedCameos.filter(
            (c): c is CameoId => typeof c === 'string' && c in CAMEOS
          )
        )
      )
    : [];

  const activeViewCandidate = parsed.activeView as PropertyId;
  const activeView: PropertyId = VALID_VIEWS.has(activeViewCandidate)
    ? activeViewCandidate
    : base.activeView;

  const roomUids = new Set(rooms.map((r) => r.uid));
  const rawVip = parsed.activeVip as GameState['activeVip'] | undefined;
  const activeVip =
    rawVip &&
    typeof rawVip === 'object' &&
    rawVip.vipId in VIPS &&
    roomUids.has(rawVip.roomUid) &&
    typeof rawVip.expiresAt === 'number' &&
    rawVip.expiresAt > now
      ? rawVip
      : null;

  const rawBurglar = parsed.activeBurglar as GameState['activeBurglar'] | undefined;
  const activeBurglar =
    rawBurglar &&
    typeof rawBurglar === 'object' &&
    roomUids.has(rawBurglar.roomUid) &&
    typeof rawBurglar.expiresAt === 'number' &&
    rawBurglar.expiresAt > now
      ? rawBurglar
      : null;

  const activeStreetEvents = sanitizeStreetEvents(parsed.activeStreetEvents, now);
  const powerSurgeUntil = clampNumber(parsed.powerSurgeUntil, 0, 0);
  const rushBoostUntil = clampNumber(parsed.rushBoostUntil, 0, 0);
  const nextChanceCardAt =
    typeof parsed.nextChanceCardAt === 'number' && Number.isFinite(parsed.nextChanceCardAt)
      ? parsed.nextChanceCardAt
      : base.nextChanceCardAt;

  return {
    saveVersion: CURRENT_SAVE_VERSION,
    version: CURRENT_SAVE_VERSION,
    cash: Math.floor(clampNumber(parsed.cash, base.cash, 0)),
    goldBars: Math.floor(clampNumber(parsed.goldBars, base.goldBars, 0)),
    power: clampNumber(parsed.power, base.power, 0, 100),
    ribbonCut: Boolean(parsed.ribbonCut),
    activeView,
    unlockedHotels: {
      sunset_inn: rawUnlocked.sunset_inn !== undefined ? Boolean(rawUnlocked.sunset_inn) : true,
      grand_palace: Boolean(rawUnlocked.grand_palace),
      boardwalk_pier: Boolean(rawUnlocked.boardwalk_pier),
      mega_resort: Boolean(rawUnlocked.mega_resort),
    },
    extraFloors: {
      sunset_inn: Math.floor(clampNumber(rawExtra.sunset_inn, 0, 0, MAX_EXTRA_FLOORS)),
      grand_palace: Math.floor(clampNumber(rawExtra.grand_palace, 0, 0, MAX_EXTRA_FLOORS)),
      boardwalk_pier: Math.floor(clampNumber(rawExtra.boardwalk_pier, 0, 0, MAX_EXTRA_FLOORS)),
      mega_resort: Math.floor(clampNumber(rawExtra.mega_resort, 0, 0, MAX_EXTRA_FLOORS)),
    },
    rooms,
    discoveredVips,
    unseenVipIds,
    unlockedVipAlts,
    equippedVipAlts,
    discoveredCombos: Array.from(discoveredCombosSet),
    recruitedCameos,
    activeSidewalkCameo: null,
    activeVip,
    activeBurglar,
    activeStreetEvents,
    powerSurgeUntil: powerSurgeUntil > now ? powerSurgeUntil : 0,
    rushBoostUntil: rushBoostUntil > now ? rushBoostUntil : 0,
    chanceCardReady: Boolean(parsed.chanceCardReady),
    nextChanceCardAt,
    muted: Boolean(parsed.muted),
    lastSavedAt: clampNumber(parsed.lastSavedAt, now, 0),
    totalRentCollected: Math.floor(clampNumber(parsed.totalRentCollected, 0, 0)),
    totalVipsServed: Math.floor(clampNumber(parsed.totalVipsServed, 0, 0)),
  };
}

export function loadSavedState(): { state: GameState; migratedFromLegacy: boolean } {
  try {
    const rawV5 = safeGetItem(SAVE_KEY_V5);
    if (rawV5) {
      try {
        const parsed = JSON.parse(rawV5);
        const migrated = migrateSaveData(parsed);
        if (migrated) {
          return { state: migrated, migratedFromLegacy: false };
        }
      } catch {
        safeSetItem(SAVE_KEY_BACKUP, rawV5);
      }
    }

    for (const legacyKey of [SAVE_KEY_V4, SAVE_KEY_V3, SAVE_KEY_V2, SAVE_KEY_V1]) {
      const rawLegacy = safeGetItem(legacyKey);
      if (rawLegacy) {
        safeSetItem(SAVE_KEY_BACKUP, rawLegacy);
        try {
          const parsed = JSON.parse(rawLegacy);
          const migrated = migrateSaveData(parsed);
          if (migrated) {
            persistState(migrated);
            return { state: migrated, migratedFromLegacy: true };
          }
        } catch {
          // Try next older save key
        }
      }
    }
  } catch {
    // Fall through cleanly
  }
  return { state: createInitialState(), migratedFromLegacy: false };
}

export function persistState(state: GameState): boolean {
  try {
    const payload: GameState = {
      ...state,
      saveVersion: CURRENT_SAVE_VERSION,
      version: CURRENT_SAVE_VERSION,
      lastSavedAt: Date.now(),
    };
    return safeSetItem(SAVE_KEY_V5, JSON.stringify(payload));
  } catch {
    return false;
  }
}

export function clearAllSaves(): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.removeItem(SAVE_KEY_V5);
    localStorage.removeItem(SAVE_KEY_V4);
    localStorage.removeItem(SAVE_KEY_V3);
    localStorage.removeItem(SAVE_KEY_V2);
    localStorage.removeItem(SAVE_KEY_V1);
    localStorage.removeItem(SAVE_KEY_BACKUP);
  } catch {
    // Ignore storage errors
  }
}

export function exportSaveCode(state: GameState): string {
  const payload: GameState = {
    ...state,
    saveVersion: CURRENT_SAVE_VERSION,
    version: CURRENT_SAVE_VERSION,
    lastSavedAt: Date.now(),
  };
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return SAVE_CODE_PREFIX_V5 + btoa(binary);
}

export function importSaveCode(
  code: string
): { ok: true; state: GameState } | { ok: false; error: string } {
  const trimmed = code.trim();
  if (!trimmed) {
    return { ok: false, error: 'Please paste a save code first.' };
  }
  try {
    let jsonStr: string;
    const decodeBase64 = (b64: string): string => {
      const binary = atob(b64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      return new TextDecoder().decode(bytes);
    };

    if (trimmed.startsWith(SAVE_CODE_PREFIX_V5)) {
      jsonStr = decodeBase64(trimmed.slice(SAVE_CODE_PREFIX_V5.length));
    } else if (trimmed.startsWith(SAVE_CODE_PREFIX_V4)) {
      jsonStr = decodeBase64(trimmed.slice(SAVE_CODE_PREFIX_V4.length));
    } else if (trimmed.startsWith(SAVE_CODE_PREFIX_V3)) {
      jsonStr = decodeBase64(trimmed.slice(SAVE_CODE_PREFIX_V3.length));
    } else if (trimmed.startsWith(SAVE_CODE_PREFIX_V2)) {
      jsonStr = decodeBase64(trimmed.slice(SAVE_CODE_PREFIX_V2.length));
    } else if (trimmed.startsWith('{')) {
      jsonStr = trimmed;
    } else {
      jsonStr = decodeBase64(trimmed);
    }

    const parsed = JSON.parse(jsonStr);
    if (!parsed || typeof parsed !== 'object' || !('cash' in parsed || 'rooms' in parsed)) {
      return { ok: false, error: 'That does not look like a valid Starlight Suites save.' };
    }
    const migrated = migrateSaveData(parsed);
    if (!migrated) {
      return { ok: false, error: 'Could not read save data.' };
    }
    return { ok: true, state: migrated };
  } catch {
    return { ok: false, error: 'Invalid save code. Make sure you copied the entire code.' };
  }
}
