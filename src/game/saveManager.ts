import { CAMEOS, HOTELS, MAX_EXTRA_FLOORS, ROOMS, STREET_EVENTS, VIPS } from './data';
import {
  ActiveStreetEvent,
  CameoId,
  GameState,
  HotelId,
  PropertyId,
  RoomId,
  RoomInstance,
  RoomState,
  StreetEventId,
  VipId,
} from './types';

export const CURRENT_SAVE_VERSION = 4;
export const SAVE_KEY_V4 = 'starlight_suites_save_v4';
export const SAVE_KEY_V3 = 'starlight_suites_save_v3';
export const SAVE_KEY_V2 = 'starlight_suites_save_v2';
export const SAVE_KEY_V1 = 'starlight_suites_save_v1';
export const SAVE_KEY_BACKUP = 'starlight_suites_save_raw_backup';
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
    safeGetItem(SAVE_KEY_V4) ||
    safeGetItem(SAVE_KEY_V3) ||
    safeGetItem(SAVE_KEY_V2) ||
    safeGetItem(SAVE_KEY_V1) ||
    safeGetItem(SAVE_KEY_BACKUP) ||
    ''
  );
}

const VALID_VIEWS = new Set<PropertyId>(['power_co', 'sunset_inn', 'grand_palace']);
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
    },
    extraFloors: {
      sunset_inn: 0,
      grand_palace: 0,
    },
    rooms: [],
    discoveredVips: [],
    unseenVipIds: [],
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

function sanitizeRooms(rawRooms: unknown): RoomInstance[] {
  if (!Array.isArray(rawRooms)) return [];
  const valid: RoomInstance[] = [];
  for (const item of rawRooms) {
    if (!item || typeof item !== 'object') continue;
    const r = item as Record<string, unknown>;
    const roomId = r.roomId as RoomId;
    const hotelId = r.hotelId as HotelId;
    if (!ROOMS[roomId] || !HOTELS[hotelId]) continue;

    const rawState = r.state as RoomState;
    const state: RoomState = VALID_ROOM_STATES.has(rawState) ? rawState : 'open';
    const starVal = r.star === 2 ? 2 : r.star === 3 ? 3 : 1;
    const slotVal: 0 | 1 = ROOMS[roomId].kind === 'attraction' ? 0 : r.slotIndex === 1 ? 1 : 0;
    const floorIndex = Math.max(0, Math.floor(clampNumber(r.floorIndex, 0, 0, 20)));
    const fireTaps = Math.max(0, Math.floor(clampNumber(r.fireTapsRemaining, 0, 0, 10)));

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
  for (const hotelId of ['sunset_inn', 'grand_palace'] as HotelId[]) {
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
 * Non-destructive migrator that upgrades v1.0, v1.1 (v2), and v1.2 (v3) saves
 * without ever wiping existing player progress.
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
    },
    extraFloors: {
      sunset_inn: Math.floor(clampNumber(rawExtra.sunset_inn, 0, 0, MAX_EXTRA_FLOORS)),
      grand_palace: Math.floor(clampNumber(rawExtra.grand_palace, 0, 0, MAX_EXTRA_FLOORS)),
    },
    rooms,
    discoveredVips,
    unseenVipIds,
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
    const rawV4 = safeGetItem(SAVE_KEY_V4);
    if (rawV4) {
      try {
        const parsed = JSON.parse(rawV4);
        const migrated = migrateSaveData(parsed);
        if (migrated) {
          return { state: migrated, migratedFromLegacy: false };
        }
      } catch {
        safeSetItem(SAVE_KEY_BACKUP, rawV4);
      }
    }

    const rawV3 = safeGetItem(SAVE_KEY_V3);
    if (rawV3) {
      safeSetItem(SAVE_KEY_BACKUP, rawV3);
      try {
        const parsed = JSON.parse(rawV3);
        const migrated = migrateSaveData(parsed);
        if (migrated) {
          persistState(migrated);
          return { state: migrated, migratedFromLegacy: true };
        }
      } catch {
        // Fall through to v2
      }
    }

    const rawV2 = safeGetItem(SAVE_KEY_V2);
    if (rawV2) {
      safeSetItem(SAVE_KEY_BACKUP, rawV2);
      try {
        const parsed = JSON.parse(rawV2);
        const migrated = migrateSaveData(parsed);
        if (migrated) {
          persistState(migrated);
          return { state: migrated, migratedFromLegacy: true };
        }
      } catch {
        // Fall through to v1
      }
    }

    const rawV1 = safeGetItem(SAVE_KEY_V1);
    if (rawV1) {
      safeSetItem(SAVE_KEY_BACKUP, rawV1);
      try {
        const parsed = JSON.parse(rawV1);
        const migrated = migrateSaveData(parsed);
        if (migrated) {
          persistState(migrated);
          return { state: migrated, migratedFromLegacy: true };
        }
      } catch {
        // Keep raw backup intact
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
    return safeSetItem(SAVE_KEY_V4, JSON.stringify(payload));
  } catch {
    return false;
  }
}

export function clearAllSaves(): void {
  try {
    if (typeof localStorage === 'undefined') return;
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
  return SAVE_CODE_PREFIX_V4 + btoa(binary);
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

    if (trimmed.startsWith(SAVE_CODE_PREFIX_V4)) {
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
