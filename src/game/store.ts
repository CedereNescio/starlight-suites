import { useSyncExternalStore } from 'react';
import {
  CAMEO_LIST,
  CAMEOS,
  COMBO_RECIPES,
  HOTEL_IDS,
  HOTELS,
  MAX_EXTRA_FLOORS,
  POWER_SURGE_COST_GOLD,
  POWER_SURGE_DURATION_MS,
  PROPERTY_ORDER,
  ROOM_DECORS,
  ROOMS,
  RUSH_BOOST_DURATION_MS,
  STAR_RENT_MULTIPLIER,
  STREET_EVENTS,
  VIP_ALT_OUTFIT_COST_GOLD,
  VIP_ALT_TIP_BONUS_PCT,
  VIP_RENT_BONUS_PCT,
  VIPS,
  getExtraFloorCost,
  getUpgradeCost,
} from './data';
import {
  clearAllSaves,
  createInitialState,
  exportSaveCode,
  importSaveCode,
  loadSavedState,
  persistState,
} from './saveManager';
import { pickWeightedVipAndRoom } from './vipLogic';
import { guestTurnover } from './guestTurnover';
import {
  ActiveStreetEvent,
  CameoDefinition,
  CameoId,
  ChanceCardOutcome,
  ComboRecipe,
  GameState,
  HotelId,
  OfflineEarningsReport,
  PropertyId,
  RoomDecorId,
  RoomId,
  RoomInstance,
  StreetEventId,
  VipId,
} from './types';

const MAX_OFFLINE_SEC = 6 * 60 * 60; // 6 hours cap
const AUTOSAVE_INTERVAL_MS = 3000; // 3-second backup autosave

export type GameEffectEvent =
  | { type: 'confetti'; x?: number; y?: number }
  | { type: 'coins'; x?: number; y?: number; amount?: number }
  | { type: 'paint'; x?: number; y?: number; color?: string }
  | { type: 'hammer'; x?: number; y?: number }
  | { type: 'power'; x?: number; y?: number }
  | { type: 'vip'; vipId: VipId; x?: number; y?: number }
  | { type: 'burglar_caught'; x?: number; y?: number }
  | { type: 'water'; x?: number; y?: number }
  | { type: 'elevator_trip'; hotelId: HotelId; floorIndex: number };

type Listener = () => void;
type EffectListener = (event: GameEffectEvent) => void;
type SaveListener = (savedAt: number) => void;

function makeUid(): string {
  return `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function getHotelFloorCount(state: GameState, hotelId: HotelId): number {
  return HOTELS[hotelId].floors + (state.extraFloors?.[hotelId] ?? 0);
}

export function getHotelColumnCount(hotelId: HotelId): number {
  return HOTELS[hotelId].columns;
}

export function isPowerSurgeActive(state: GameState, now = Date.now()): boolean {
  return (state.powerSurgeUntil ?? 0) > now;
}

export function isRushBoostActive(state: GameState, now = Date.now()): boolean {
  return (state.rushBoostUntil ?? 0) > now;
}

export function getActiveStreetEvent(
  state: GameState,
  hotelId: HotelId,
  now = Date.now()
): ActiveStreetEvent | null {
  const ev = state.activeStreetEvents?.[hotelId] ?? null;
  if (!ev || ev.endsAt <= now) return null;
  return ev;
}

export function getStreetEventRentMult(
  state: GameState,
  hotelId: HotelId,
  now = Date.now()
): number {
  const ev = getActiveStreetEvent(state, hotelId, now);
  if (!ev) return 1;
  const def = STREET_EVENTS[ev.id];
  return def ? 1 + def.rentBonusPct / 100 : 1;
}

export function hasPhotoOpActive(state: GameState, now = Date.now()): boolean {
  for (const hotelId of HOTEL_IDS) {
    const ev = getActiveStreetEvent(state, hotelId, now);
    if (ev && ev.id === 'photo_op') return true;
  }
  return false;
}

export function getUniqueOpenRoomTypes(state: GameState): Set<RoomId> {
  const set = new Set<RoomId>();
  for (const r of state.rooms) {
    if (r.state === 'open') {
      const def = ROOMS[r.roomId];
      if (def?.sourceRoomIds) {
        for (const src of def.sourceRoomIds) set.add(src);
      } else {
        set.add(r.roomId);
      }
    }
  }
  return set;
}

export function getRecruitedCameosForRoom(state: GameState, roomId: RoomId): CameoDefinition[] {
  const recruited = state.recruitedCameos ?? [];
  const def = ROOMS[roomId];
  return recruited
    .map((id) => CAMEOS[id])
    .filter(
      (c): c is CameoDefinition =>
        Boolean(c) && (c.roomId === roomId || Boolean(def?.preservedCameos?.includes(c.id)))
    );
}

export function getRoomCameoBonusPct(state: GameState, roomId: RoomId): number {
  return getRecruitedCameosForRoom(state, roomId).reduce((sum, c) => sum + c.rentBonusPct, 0);
}

export function getRoomDecorBonusPct(room: RoomInstance): number {
  const decorId = room.decor ?? 'classic';
  return ROOM_DECORS[decorId]?.rentBonusPct ?? 0;
}

export function getRoomRentPayout(state: GameState, room: RoomInstance): number {
  const def = ROOMS[room.roomId];
  const starMult = STAR_RENT_MULTIPLIER[room.star];
  const vipMult = 1 + state.discoveredVips.length * (VIP_RENT_BONUS_PCT / 100);
  const cameoMult = 1 + getRoomCameoBonusPct(state, room.roomId) / 100;
  const decorMult = 1 + getRoomDecorBonusPct(room) / 100;
  const eventMult = getStreetEventRentMult(state, room.hotelId);
  return Math.round(def.baseRent * starMult * vipMult * cameoMult * decorMult * eventMult);
}

export function getOpenRooms(state: GameState): RoomInstance[] {
  return state.rooms.filter((r) => r.state === 'open');
}

export function getReadyRentRooms(state: GameState): RoomInstance[] {
  return state.rooms.filter(
    (r) => r.state === 'open' && r.rentReady && !(r.fireTapsRemaining && r.fireTapsRemaining > 0)
  );
}

export function getRoomAtCell(
  state: GameState,
  hotelId: HotelId,
  floorIndex: number,
  colIndex: number,
  excludeUid?: string
): RoomInstance | null {
  for (const r of state.rooms) {
    if (r.uid === excludeUid) continue;
    if (r.hotelId !== hotelId) continue;
    const def = ROOMS[r.roomId];
    if (!def) continue;
    const inFloor = floorIndex >= r.floorIndex && floorIndex < r.floorIndex + def.height;
    const inCol = colIndex >= r.slotIndex && colIndex < r.slotIndex + def.width;
    if (inFloor && inCol) return r;
  }
  return null;
}

export function isSlotOccupied(
  state: GameState,
  hotelId: HotelId,
  floorIndex: number,
  slotIndex: number,
  excludeUid?: string
): boolean {
  return getRoomAtCell(state, hotelId, floorIndex, slotIndex, excludeUid) !== null;
}

export function isFloorEmpty(
  state: GameState,
  hotelId: HotelId,
  floorIndex: number,
  excludeUid?: string
): boolean {
  const cols = HOTELS[hotelId].columns;
  for (let c = 0; c < cols; c++) {
    if (isSlotOccupied(state, hotelId, floorIndex, c, excludeUid)) return false;
  }
  return true;
}

export function canPlaceRoomAt(
  state: GameState,
  hotelId: HotelId,
  floorIndex: number,
  slotIndex: number,
  roomId: RoomId,
  excludeUid?: string
): boolean {
  const def = ROOMS[roomId];
  const hotel = HOTELS[hotelId];
  if (!def || !hotel) return false;
  const totalFloors = getHotelFloorCount(state, hotelId);
  if (slotIndex < 0 || slotIndex + def.width > hotel.columns) return false;
  if (floorIndex < 0 || floorIndex + def.height > totalFloors) return false;

  for (let df = 0; df < def.height; df++) {
    for (let dc = 0; dc < def.width; dc++) {
      if (isSlotOccupied(state, hotelId, floorIndex + df, slotIndex + dc, excludeUid)) {
        return false;
      }
    }
  }
  return true;
}

/**
 * Resolves a valid placement origin covering the tapped (floorIndex, slotIndex),
 * automatically shifting left by 1 for 2-wide rooms or down by 1 for 2-tall rooms
 * when tapped near a wall/roof or adjacent room.
 */
export function resolvePlacementOrigin(
  state: GameState,
  hotelId: HotelId,
  floorIndex: number,
  slotIndex: number,
  roomId: RoomId,
  excludeUid?: string
): { floorIndex: number; slotIndex: number } | null {
  const def = ROOMS[roomId];
  if (!def) return null;

  if (canPlaceRoomAt(state, hotelId, floorIndex, slotIndex, roomId, excludeUid)) {
    return { floorIndex, slotIndex };
  }
  if (def.width === 2 && slotIndex > 0) {
    if (canPlaceRoomAt(state, hotelId, floorIndex, slotIndex - 1, roomId, excludeUid)) {
      return { floorIndex, slotIndex: slotIndex - 1 };
    }
  }
  if (def.height === 2 && floorIndex > 0) {
    if (canPlaceRoomAt(state, hotelId, floorIndex - 1, slotIndex, roomId, excludeUid)) {
      return { floorIndex: floorIndex - 1, slotIndex };
    }
  }
  return null;
}

/**
 * Finds an adjacent same-floor ★3 room that can merge with `room` into a Combo Venue.
 */
export function findMergeablePartner(
  state: GameState,
  room: RoomInstance
): { partner: RoomInstance; recipe: ComboRecipe } | null {
  if (room.state !== 'open' || room.star !== 3) return null;
  if (room.fireTapsRemaining && room.fireTapsRemaining > 0) return null;
  const defA = ROOMS[room.roomId];
  if (!defA || defA.height !== 1 || defA.isCombo) return null;

  for (const candidate of state.rooms) {
    if (candidate.uid === room.uid) continue;
    if (candidate.hotelId !== room.hotelId || candidate.floorIndex !== room.floorIndex) continue;
    if (candidate.state !== 'open' || candidate.star !== 3) continue;
    if (candidate.fireTapsRemaining && candidate.fireTapsRemaining > 0) continue;

    const defB = ROOMS[candidate.roomId];
    if (!defB || defB.height !== 1 || defB.isCombo) continue;

    // Directly side-by-side on the same floor
    const adjacent =
      room.slotIndex + defA.width === candidate.slotIndex ||
      candidate.slotIndex + defB.width === room.slotIndex;
    if (!adjacent) continue;

    const recipe = COMBO_RECIPES.find(
      (rec) =>
        (rec.ingredients[0] === room.roomId && rec.ingredients[1] === candidate.roomId) ||
        (rec.ingredients[1] === room.roomId && rec.ingredients[0] === candidate.roomId)
    );
    if (recipe) {
      return { partner: candidate, recipe };
    }
  }
  return null;
}

class GameStore {
  private state: GameState;
  private offlineReport: OfflineEarningsReport | null = null;
  private listeners = new Set<Listener>();
  private effectListeners = new Set<EffectListener>();
  private saveListeners = new Set<SaveListener>();
  private powerDrainAccumulator = 0;
  private lastAutoSave = Date.now();
  // Slower, cozier ambient event intervals
  private nextVipCheckAt = Date.now() + 45000;
  private nextBurglarCheckAt = Date.now() + 140000;
  private nextCameoCheckAt = Date.now() + 28000;

  constructor() {
    const loaded = this.initFromStorage();
    this.state = loaded.state;
    this.offlineReport = loaded.offlineReport;
  }

  private initFromStorage(): {
    state: GameState;
    offlineReport: OfflineEarningsReport | null;
  } {
    try {
      const { state: merged } = loadSavedState();
      let offlineReport: OfflineEarningsReport | null = null;
      const now = Date.now();
      const elapsedSec = Math.floor((now - (merged.lastSavedAt || now)) / 1000);

      if (merged.ribbonCut && elapsedSec >= 30) {
        const cappedSec = Math.min(elapsedSec, MAX_OFFLINE_SEC);
        const openRooms = (merged.rooms ?? []).filter(
          (r) => r.state === 'open' && !(r.fireTapsRemaining && r.fireTapsRemaining > 0)
        );
        if (openRooms.length > 0 && (merged.power > 0 || (merged.powerSurgeUntil ?? 0) > now)) {
          let totalOfflineCash = 0;
          for (const room of openRooms) {
            const def = ROOMS[room.roomId];
            if (!def) continue;
            const cycles = Math.floor(cappedSec / def.rentCycleSec);
            const payout = getRoomRentPayout(merged, room);
            totalOfflineCash += Math.round(cycles * payout * 0.5);
          }
          if (totalOfflineCash > 0) {
            merged.cash += totalOfflineCash;
            offlineReport = {
              secondsAway: cappedSec,
              cashEarned: totalOfflineCash,
            };
          }
        }
      }
      merged.lastSavedAt = now;
      return { state: merged, offlineReport };
    } catch {
      return { state: createInitialState(), offlineReport: null };
    }
  }

  private emit(): void {
    for (const l of this.listeners) {
      l();
    }
  }

  public emitEffect(event: GameEffectEvent): void {
    for (const l of this.effectListeners) {
      l(event);
    }
  }

  private emitSaved(savedAt: number): void {
    for (const l of this.saveListeners) {
      l(savedAt);
    }
  }

  public subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  public subscribeEffects = (listener: EffectListener): (() => void) => {
    this.effectListeners.add(listener);
    return () => this.effectListeners.delete(listener);
  };

  public subscribeSaves = (listener: SaveListener): (() => void) => {
    this.saveListeners.add(listener);
    return () => this.saveListeners.delete(listener);
  };

  public getState = (): GameState => this.state;

  public getOfflineReport = (): OfflineEarningsReport | null => this.offlineReport;

  public dismissOfflineReport(): void {
    if (!this.offlineReport) return;
    this.offlineReport = null;
    this.saveNow(true);
    this.emit();
  }

  public saveNow(notifyIndicator = false): number {
    const now = Date.now();
    const snapshot: GameState = {
      ...this.state,
      lastSavedAt: now,
    };
    const ok = persistState(snapshot);
    this.lastAutoSave = now;
    if (ok && notifyIndicator) {
      this.state = snapshot;
      this.emitSaved(now);
      this.emit();
    }
    return now;
  }

  public exportCode(): string {
    this.saveNow(false);
    return exportSaveCode(this.state);
  }

  public restoreFromSaveCode(code: string): { ok: true } | { ok: false; error: string } {
    const result = importSaveCode(code);
    if (!result.ok) {
      return result;
    }
    this.state = {
      ...result.state,
      lastSavedAt: Date.now(),
    };
    this.offlineReport = null;
    persistState(this.state);
    this.lastAutoSave = Date.now();
    this.emitSaved(this.lastAutoSave);
    this.emit();
    return { ok: true };
  }

  public updateState(updater: (prev: GameState) => GameState, persist = false): void {
    this.state = updater(this.state);
    if (persist) {
      this.saveNow(true);
    }
    this.emit();
  }

  public tick(dtSec: number): void {
    const s = this.state;
    if (!s.ribbonCut) return;

    const now = Date.now();
    let changed = false;
    let nextPower = s.power;
    const surgeActive = s.powerSurgeUntil > now;
    const rushActive = s.rushBoostUntil > now;

    // Clear expired boost timestamps cleanly
    let nextSurgeUntil = s.powerSurgeUntil;
    if (nextSurgeUntil > 0 && now >= nextSurgeUntil) {
      nextSurgeUntil = 0;
      changed = true;
    }

    let nextRushUntil = s.rushBoostUntil;
    if (nextRushUntil > 0 && now >= nextRushUntil) {
      nextRushUntil = 0;
      changed = true;
    }

    // Power drains ~1% every 10 seconds while playing (0% drain during Power Surge!)
    if (surgeActive) {
      if (nextPower < 100) {
        nextPower = 100;
        changed = true;
      }
      this.powerDrainAccumulator = 0;
    } else if (nextPower > 0) {
      this.powerDrainAccumulator += dtSec;
      if (this.powerDrainAccumulator >= 10) {
        const drop = Math.floor(this.powerDrainAccumulator / 10);
        this.powerDrainAccumulator -= drop * 10;
        nextPower = Math.max(0, nextPower - drop);
        changed = true;
      }
    }

    // Expire ended street events cleanly
    let nextStreetEvents = s.activeStreetEvents ?? {};
    let streetEventsChanged = false;
    for (const hid of HOTEL_IDS) {
      const ev = nextStreetEvents[hid];
      if (ev && now >= ev.endsAt) {
        if (!streetEventsChanged) {
          nextStreetEvents = { ...nextStreetEvents };
          streetEventsChanged = true;
        }
        nextStreetEvents[hid] = null;
        changed = true;
      }
    }

    // Rent speed multipliers: Power (>50% = 1.2x), Power Surge (+25%), 2-Min Rush Boost (2x)
    let speedMult = nextPower <= 0 && !surgeActive ? 0 : nextPower > 50 || surgeActive ? 1.2 : 1.0;
    if (surgeActive) speedMult *= 1.25;
    if (rushActive) speedMult *= 2.0;

    let roomsChanged = false;
    const nextRooms = s.rooms.map((room) => {
      const def = ROOMS[room.roomId];
      if (!def) return room;
      if (room.state === 'building') {
        const nextProg = room.progress + dtSec / def.buildSec;
        roomsChanged = true;
        if (nextProg >= 1) {
          return { ...room, state: 'unpainted' as const, progress: 0 };
        }
        return { ...room, progress: nextProg };
      }

      if (room.state === 'painting') {
        const nextProg = room.progress + dtSec / def.paintSec;
        roomsChanged = true;
        if (nextProg >= 1) {
          return { ...room, state: 'ready_to_open' as const, progress: 0 };
        }
        return { ...room, progress: nextProg };
      }

      const onFire = Boolean(room.fireTapsRemaining && room.fireTapsRemaining > 0);
      if (room.state === 'open' && !room.rentReady && !onFire && speedMult > 0) {
        const nextProg = room.progress + (dtSec * speedMult) / def.rentCycleSec;
        roomsChanged = true;
        if (nextProg >= 1) {
          return { ...room, progress: 1, rentReady: true };
        }
        return { ...room, progress: nextProg };
      }

      return room;
    });

    let nextActiveVip = s.activeVip;
    if (nextActiveVip && now >= nextActiveVip.expiresAt) {
      nextActiveVip = null;
      changed = true;
    }

    let nextActiveBurglar = s.activeBurglar;
    if (nextActiveBurglar && now >= nextActiveBurglar.expiresAt) {
      nextActiveBurglar = null;
      changed = true;
    }

    // Dr. Monu-Pli Chance Card timer (every 4-6 minutes of active play)
    let nextChanceReady = s.chanceCardReady;
    const nextChanceAt = s.nextChanceCardAt;
    if (!nextChanceReady && now >= nextChanceAt && getOpenRooms(s).length > 0) {
      nextChanceReady = true;
      changed = true;
    }

    let nextSidewalkCameo = s.activeSidewalkCameo ?? null;
    if (nextSidewalkCameo && now >= nextSidewalkCameo.expiresAt) {
      nextSidewalkCameo = null;
      changed = true;
    }

    if (changed || roomsChanged) {
      this.state = {
        ...s,
        power: nextPower,
        powerSurgeUntil: nextSurgeUntil,
        rushBoostUntil: nextRushUntil,
        activeStreetEvents: streetEventsChanged ? nextStreetEvents : s.activeStreetEvents,
        rooms: roomsChanged ? nextRooms : s.rooms,
        activeVip: nextActiveVip,
        activeBurglar: nextActiveBurglar,
        activeSidewalkCameo: nextSidewalkCameo,
        chanceCardReady: nextChanceReady,
        nextChanceCardAt: nextChanceAt,
      };
      this.emit();
    }

    // Periodic VIP check-in (cozy 90-150s spacing; +50% faster with Celebrity Photo Op!)
    if (!this.state.activeVip && now >= this.nextVipCheckAt) {
      const photoOpBoost = hasPhotoOpActive(this.state, now) ? 0.67 : 1.0;
      this.nextVipCheckAt = now + (90000 + Math.random() * 60000) * photoOpBoost;
      this.trySpawnVip();
    }

    // Periodic Burglar spawn (cozy 220-320s spacing)
    if (!this.state.activeBurglar && now >= this.nextBurglarCheckAt) {
      this.nextBurglarCheckAt = now + 220000 + Math.random() * 100000;
      this.trySpawnBurglar();
    }

    // Periodic Sidewalk Cameo stroll (35-55s spacing when player owns matching room)
    if (!this.state.activeSidewalkCameo && now >= this.nextCameoCheckAt) {
      this.nextCameoCheckAt = now + 35000 + Math.random() * 20000;
      this.trySpawnSidewalkCameo();
    }

    // Throttled 3-second backup autosave
    if (now - this.lastAutoSave >= AUTOSAVE_INTERVAL_MS) {
      this.saveNow(false);
    }
  }

  public cutRibbon(): void {
    if (this.state.ribbonCut) return;
    const now = Date.now();
    this.updateState(
      (prev) => ({
        ...prev,
        ribbonCut: true,
        cash: prev.cash + 500,
        nextChanceCardAt: now + 240000 + Math.floor(Math.random() * 120000),
      }),
      true
    );
    this.emitEffect({ type: 'confetti' });
  }

  public setActiveView(view: PropertyId): void {
    if (this.state.activeView === view) return;
    this.updateState((prev) => ({ ...prev, activeView: view }), false);
  }

  public cycleProperty(delta: -1 | 1): void {
    const idx = PROPERTY_ORDER.indexOf(this.state.activeView);
    const nextIdx = (idx + delta + PROPERTY_ORDER.length) % PROPERTY_ORDER.length;
    this.setActiveView(PROPERTY_ORDER[nextIdx]);
  }

  public unlockHotel(hotelId: HotelId): boolean {
    const def = HOTELS[hotelId];
    if (this.state.unlockedHotels[hotelId]) return true;
    if (this.state.cash < def.unlockCost) return false;
    if (this.state.discoveredVips.length < def.unlockVipsRequired) return false;

    this.updateState(
      (prev) => ({
        ...prev,
        cash: prev.cash - def.unlockCost,
        unlockedHotels: {
          ...prev.unlockedHotels,
          [hotelId]: true,
        },
      }),
      true
    );
    this.emitEffect({ type: 'confetti' });
    return true;
  }

  public buyExtraFloor(hotelId: HotelId): boolean {
    if (!this.state.unlockedHotels?.[hotelId]) return false;
    const currentExtra = this.state.extraFloors?.[hotelId] ?? 0;
    const maxExtra = HOTELS[hotelId].maxExtraFloors ?? MAX_EXTRA_FLOORS;
    if (currentExtra >= maxExtra) return false;
    const cost = getExtraFloorCost(currentExtra);
    if (cost === null || this.state.goldBars < cost) return false;

    this.updateState(
      (prev) => ({
        ...prev,
        goldBars: prev.goldBars - cost,
        extraFloors: {
          sunset_inn: prev.extraFloors?.sunset_inn ?? 0,
          grand_palace: prev.extraFloors?.grand_palace ?? 0,
          boardwalk_pier: prev.extraFloors?.boardwalk_pier ?? 0,
          mega_resort: prev.extraFloors?.mega_resort ?? 0,
          [hotelId]: currentExtra + 1,
        },
      }),
      true
    );
    this.emitEffect({ type: 'confetti' });
    return true;
  }

  public activatePowerSurge(): boolean {
    if (this.state.goldBars < POWER_SURGE_COST_GOLD) return false;
    const now = Date.now();
    this.updateState(
      (prev) => ({
        ...prev,
        goldBars: prev.goldBars - POWER_SURGE_COST_GOLD,
        power: 100,
        powerSurgeUntil: Math.max(now, prev.powerSurgeUntil) + POWER_SURGE_DURATION_MS,
      }),
      true
    );
    this.emitEffect({ type: 'power' });
    this.emitEffect({ type: 'confetti' });
    return true;
  }

  public startOrExtendStreetEvent(hotelId: HotelId, eventId: StreetEventId): boolean {
    if (!this.state.unlockedHotels?.[hotelId]) return false;
    const def = STREET_EVENTS[eventId];
    if (!def || this.state.goldBars < def.costGold) return false;
    const now = Date.now();
    const existing = getActiveStreetEvent(this.state, hotelId, now);
    const baseEnd = existing && existing.id === eventId ? existing.endsAt : now;

    this.updateState(
      (prev) => ({
        ...prev,
        goldBars: prev.goldBars - def.costGold,
        activeStreetEvents: {
          ...(prev.activeStreetEvents ?? {}),
          [hotelId]: {
            id: eventId,
            hotelId,
            endsAt: baseEnd + def.durationMs,
          },
        },
      }),
      true
    );
    this.emitEffect({ type: 'confetti' });
    return true;
  }

  public placeRoom(
    hotelId: HotelId,
    floorIndex: number,
    slotIndex: number,
    roomId: RoomId
  ): boolean {
    const def = ROOMS[roomId];
    if (!def || def.isCombo) return false;
    if (!this.state.unlockedHotels[hotelId]) return false;
    if (this.state.cash < def.cost) return false;

    const origin = resolvePlacementOrigin(this.state, hotelId, floorIndex, slotIndex, roomId);
    if (!origin) return false;

    const newRoom: RoomInstance = {
      uid: makeUid(),
      roomId,
      hotelId,
      floorIndex: origin.floorIndex,
      slotIndex: origin.slotIndex,
      star: 1,
      state: 'framing',
      progress: 0,
      rentReady: false,
    };

    this.updateState(
      (prev) => ({
        ...prev,
        cash: prev.cash - def.cost,
        rooms: [...prev.rooms, newRoom],
      }),
      true
    );
    this.emitEffect({ type: 'hammer' });
    return true;
  }

  public advanceRoomConstruction(uid: string): RoomInstance['state'] | null {
    const room = this.state.rooms.find((r) => r.uid === uid);
    if (!room) return null;

    let nextState: RoomInstance['state'] | null = null;
    if (room.state === 'framing') {
      nextState = 'building';
      this.emitEffect({ type: 'hammer' });
    } else if (room.state === 'unpainted') {
      nextState = 'painting';
      this.emitEffect({ type: 'paint', color: ROOMS[room.roomId].accentBg });
    } else if (room.state === 'ready_to_open') {
      nextState = 'open';
      this.emitEffect({ type: 'confetti' });
      this.emitEffect({ type: 'elevator_trip', hotelId: room.hotelId, floorIndex: room.floorIndex });
    } else {
      return null;
    }

    this.updateState(
      (prev) => ({
        ...prev,
        rooms: prev.rooms.map((r) =>
          r.uid === uid ? { ...r, state: nextState!, progress: 0, rentReady: false } : r
        ),
      }),
      true
    );
    return nextState;
  }

  public collectRent(uid: string): number {
    const room = this.state.rooms.find((r) => r.uid === uid);
    if (!room || room.state !== 'open' || !room.rentReady) return 0;
    if (room.fireTapsRemaining && room.fireTapsRemaining > 0) return 0;

    const payout = getRoomRentPayout(this.state, room);
    this.updateState(
      (prev) => ({
        ...prev,
        cash: prev.cash + payout,
        totalRentCollected: prev.totalRentCollected + payout,
        rooms: prev.rooms.map((r) =>
          r.uid === uid ? { ...r, rentReady: false, progress: 0 } : r
        ),
      }),
      true
    );
    this.emitEffect({ type: 'coins', amount: payout });
    guestTurnover.triggerRoomTurnover(room.uid, room.hotelId);
    return payout;
  }

  public collectAllRent(): number {
    const readyRooms = getReadyRentRooms(this.state);
    if (readyRooms.length === 0) return 0;

    let total = 0;
    const readyUids = new Set<string>();
    for (const room of readyRooms) {
      total += getRoomRentPayout(this.state, room);
      readyUids.add(room.uid);
    }

    this.updateState(
      (prev) => ({
        ...prev,
        cash: prev.cash + total,
        totalRentCollected: prev.totalRentCollected + total,
        rooms: prev.rooms.map((r) =>
          readyUids.has(r.uid) ? { ...r, rentReady: false, progress: 0 } : r
        ),
      }),
      true
    );
    this.emitEffect({ type: 'coins', amount: total });
    for (const room of readyRooms) {
      guestTurnover.triggerRoomTurnover(room.uid, room.hotelId);
    }
    return total;
  }

  public upgradeRoom(uid: string): boolean {
    const room = this.state.rooms.find((r) => r.uid === uid);
    if (!room || room.state !== 'open' || room.star >= 3) return false;
    const cost = getUpgradeCost(room.roomId, room.star);
    if (!cost) return false;
    if (this.state.cash < cost.cash || this.state.goldBars < cost.goldBars) return false;

    const nextStar = (room.star + 1) as 1 | 2 | 3;
    this.updateState(
      (prev) => ({
        ...prev,
        cash: prev.cash - cost.cash,
        goldBars: prev.goldBars - cost.goldBars,
        rooms: prev.rooms.map((r) => (r.uid === uid ? { ...r, star: nextStar } : r)),
      }),
      true
    );
    this.emitEffect({ type: 'confetti' });
    return true;
  }

  public demolishRoom(uid: string): number {
    const room = this.state.rooms.find((r) => r.uid === uid);
    if (!room) return 0;
    const refund = Math.round(ROOMS[room.roomId].cost * 0.5);
    this.updateState(
      (prev) => ({
        ...prev,
        cash: prev.cash + refund,
        rooms: prev.rooms.filter((r) => r.uid !== uid),
        activeVip: prev.activeVip?.roomUid === uid ? null : prev.activeVip,
        activeBurglar: prev.activeBurglar?.roomUid === uid ? null : prev.activeBurglar,
      }),
      true
    );
    return refund;
  }

  public moveRoom(uid: string, targetFloorIndex: number, targetSlotIndex: number): boolean {
    const room = this.state.rooms.find((r) => r.uid === uid);
    if (!room) return false;
    const origin = resolvePlacementOrigin(
      this.state,
      room.hotelId,
      targetFloorIndex,
      targetSlotIndex,
      room.roomId,
      uid
    );
    if (!origin) return false;

    this.updateState(
      (prev) => ({
        ...prev,
        rooms: prev.rooms.map((r) =>
          r.uid === uid
            ? {
                ...r,
                floorIndex: origin.floorIndex,
                slotIndex: origin.slotIndex,
              }
            : r
        ),
      }),
      true
    );
    return true;
  }

  public tapRoomFire(uid: string): { extinguished: boolean; remaining: number; repairCost: number } | null {
    const room = this.state.rooms.find((r) => r.uid === uid);
    if (!room || !room.fireTapsRemaining || room.fireTapsRemaining <= 0) return null;

    const remaining = room.fireTapsRemaining - 1;
    const extinguished = remaining <= 0;
    // Free tap-repair if low on cash (< $150), otherwise a small $50 repair fee
    const repairCost = extinguished && this.state.cash >= 150 ? 50 : 0;

    this.updateState(
      (prev) => ({
        ...prev,
        cash: Math.max(0, prev.cash - repairCost),
        rooms: prev.rooms.map((r) =>
          r.uid === uid
            ? { ...r, fireTapsRemaining: extinguished ? undefined : remaining }
            : r
        ),
      }),
      extinguished
    );
    this.emitEffect({ type: extinguished ? 'confetti' : 'water' });
    return { extinguished, remaining, repairCost };
  }

  public tapDynamo(): { powerGain: number; cashBonus: number } {
    if (this.state.power >= 100) {
      return { powerGain: 0, cashBonus: 0 };
    }
    const powerGain = Math.min(12, 100 - this.state.power);
    const openCount = getOpenRooms(this.state).length;
    const cashBonus = 8 + openCount * 2;
    this.updateState(
      (prev) => ({
        ...prev,
        power: Math.min(100, prev.power + 12),
        cash: prev.cash + cashBonus,
      }),
      false
    );
    this.emitEffect({ type: 'power' });
    return { powerGain, cashBonus };
  }

  public toggleMute(): void {
    this.updateState((prev) => ({ ...prev, muted: !prev.muted }), true);
  }

  public trySpawnVip(): VipId | null {
    if (this.state.activeVip) return null;
    const pick = pickWeightedVipAndRoom(this.state);
    if (!pick) return null;
    const now = Date.now();
    this.updateState(
      (prev) => ({
        ...prev,
        activeVip: {
          vipId: pick.vip.id,
          roomUid: pick.room.uid,
          hotelId: pick.room.hotelId,
          arrivedAt: now,
          expiresAt: now + 60000,
        },
      }),
      false
    );
    this.emitEffect({ type: 'vip', vipId: pick.vip.id });
    return pick.vip.id;
  }

  public collectVipTip(
    roomUid: string
  ): { vipId: VipId; cashTip: number; goldBars: number; newlyDiscovered: boolean } | null {
    const visit = this.state.activeVip;
    if (!visit || visit.roomUid !== roomUid) return null;
    const room = this.state.rooms.find((r) => r.uid === roomUid);
    if (!room) return null;

    const vip = VIPS[visit.vipId];
    const wearingDeluxe = Boolean(
      vip.altAssetFile && this.state.equippedVipAlts?.includes(vip.id)
    );
    const baseTip = getRoomRentPayout(this.state, room) * 4;
    const cashTip = wearingDeluxe
      ? Math.round(baseTip * (1 + VIP_ALT_TIP_BONUS_PCT / 100))
      : baseTip;
    const goldBars = vip.goldBarReward;
    const newlyDiscovered = !this.state.discoveredVips.includes(vip.id);

    this.updateState(
      (prev) => ({
        ...prev,
        cash: prev.cash + cashTip,
        goldBars: prev.goldBars + goldBars,
        activeVip: null,
        totalVipsServed: prev.totalVipsServed + 1,
        discoveredVips: newlyDiscovered ? [...prev.discoveredVips, vip.id] : prev.discoveredVips,
        unseenVipIds: newlyDiscovered
          ? Array.from(new Set([...prev.unseenVipIds, vip.id]))
          : prev.unseenVipIds,
      }),
      true
    );
    this.emitEffect({ type: 'confetti' });
    return { vipId: vip.id, cashTip, goldBars, newlyDiscovered };
  }

  public trySpawnBurglar(): boolean {
    if (this.state.activeBurglar) return false;
    const candidates = getOpenRooms(this.state).filter(
      (r) =>
        this.state.activeVip?.roomUid !== r.uid &&
        !(r.fireTapsRemaining && r.fireTapsRemaining > 0)
    );
    if (candidates.length === 0) return false;
    const target = candidates[Math.floor(Math.random() * candidates.length)];
    const now = Date.now();
    this.updateState(
      (prev) => ({
        ...prev,
        activeBurglar: {
          roomUid: target.uid,
          hotelId: target.hotelId,
          spawnedAt: now,
          expiresAt: now + 22000,
        },
      }),
      false
    );
    return true;
  }

  public catchBurglar(roomUid: string): { cash: number; goldBars: number } | null {
    const b = this.state.activeBurglar;
    if (!b || b.roomUid !== roomUid) return null;
    const cash = 150;
    const goldBars = 1;
    this.updateState(
      (prev) => ({
        ...prev,
        cash: prev.cash + cash,
        goldBars: prev.goldBars + goldBars,
        activeBurglar: null,
      }),
      true
    );
    this.emitEffect({ type: 'burglar_caught' });
    return { cash, goldBars };
  }

  public trySpawnSidewalkCameo(
    preferredHotelId?: HotelId,
    forceReplace = false
  ): CameoId | null {
    if (!forceReplace && this.state.activeSidewalkCameo) return null;
    const recruited = new Set(this.state.recruitedCameos ?? []);
    const openRooms = getOpenRooms(this.state);
    if (openRooms.length === 0) return null;

    const candidates: Array<{ cameo: CameoDefinition; hotelId: HotelId }> = [];
    for (const cameo of CAMEO_LIST) {
      if (recruited.has(cameo.id)) continue;
      const matchingRooms = openRooms.filter((r) => r.roomId === cameo.roomId);
      if (matchingRooms.length === 0) continue;
      const preferredRoom = preferredHotelId
        ? matchingRooms.find((r) => r.hotelId === preferredHotelId)
        : undefined;
      const targetHotel = (preferredRoom ?? matchingRooms[0]).hotelId;
      candidates.push({ cameo, hotelId: targetHotel });
    }

    if (candidates.length === 0) return null;

    // In debug/force mode, prefer Almond if Almond's Cat Cafe is owned & unrecruited
    const almondPick = forceReplace ? candidates.find((c) => c.cameo.id === 'almond') : undefined;
    const picked = almondPick ?? candidates[Math.floor(Math.random() * candidates.length)];
    const now = Date.now();

    this.updateState(
      (prev) => ({
        ...prev,
        activeSidewalkCameo: {
          cameoId: picked.cameo.id,
          hotelId: picked.hotelId,
          spawnedAt: now,
          expiresAt: now + 28000,
        },
      }),
      false
    );
    return picked.cameo.id;
  }

  public recruitCameo(cameoId: CameoId): CameoDefinition | null {
    const cameo = CAMEOS[cameoId];
    if (!cameo) return null;
    const alreadyRecruited = (this.state.recruitedCameos ?? []).includes(cameoId);
    if (alreadyRecruited) {
      if (this.state.activeSidewalkCameo?.cameoId === cameoId) {
        this.updateState((prev) => ({ ...prev, activeSidewalkCameo: null }), false);
      }
      return null;
    }

    this.updateState(
      (prev) => ({
        ...prev,
        recruitedCameos: [...(prev.recruitedCameos ?? []), cameoId],
        activeSidewalkCameo:
          prev.activeSidewalkCameo?.cameoId === cameoId ? null : prev.activeSidewalkCameo,
      }),
      true
    );
    this.emitEffect({ type: 'confetti' });
    return cameo;
  }

  public triggerChanceCardReady(): void {
    this.updateState((prev) => ({ ...prev, chanceCardReady: true }), false);
  }

  public drawChanceCard(): ChanceCardOutcome {
    const now = Date.now();
    const nextAt = now + 240000 + Math.floor(Math.random() * 120000); // 4-6 minutes
    const openRooms = getOpenRooms(this.state).filter(
      (r) =>
        !(r.fireTapsRemaining && r.fireTapsRemaining > 0) &&
        this.state.activeVip?.roomUid !== r.uid &&
        this.state.activeBurglar?.roomUid !== r.uid
    );

    // Weighted pool: 4 positive, 2 negative (balanced & cozy)
    const pool: ChanceCardOutcome['type'][] = [
      'gold_windfall',
      'rush_boost',
      'vip_buzz',
      'grand_tip',
      'plumbing_bill',
    ];
    if (openRooms.length > 0) {
      pool.push('room_fire');
    }

    const picked = pool[Math.floor(Math.random() * pool.length)];

    if (picked === 'room_fire' && openRooms.length > 0) {
      const target = openRooms[Math.floor(Math.random() * openRooms.length)];
      const roomName = ROOMS[target.roomId].shortName;
      this.updateState(
        (prev) => ({
          ...prev,
          chanceCardReady: false,
          nextChanceCardAt: nextAt,
          rooms: prev.rooms.map((r) =>
            r.uid === target.uid ? { ...r, fireTapsRemaining: 4 } : r
          ),
        }),
        true
      );
      return {
        type: 'room_fire',
        title: 'Room Fire!',
        subtitle: `Smoke in ${roomName}! Tap the room 4 times to extinguish & repair it.`,
        isPositive: false,
        roomUid: target.uid,
      };
    }

    if (picked === 'gold_windfall') {
      const goldDelta = 3 + Math.floor(Math.random() * 3); // +3 to +5 Gold Bars
      this.updateState(
        (prev) => ({
          ...prev,
          goldBars: prev.goldBars + goldDelta,
          chanceCardReady: false,
          nextChanceCardAt: nextAt,
        }),
        true
      );
      this.emitEffect({ type: 'confetti' });
      return {
        type: 'gold_windfall',
        title: 'Gold Bar Windfall!',
        subtitle: `Dr. Monu-Pli awards your hotel +${goldDelta} gleaming Gold Bars!`,
        isPositive: true,
        goldDelta,
      };
    }

    if (picked === 'rush_boost') {
      this.updateState(
        (prev) => ({
          ...prev,
          rushBoostUntil: Math.max(now, prev.rushBoostUntil) + RUSH_BOOST_DURATION_MS,
          chanceCardReady: false,
          nextChanceCardAt: nextAt,
        }),
        true
      );
      this.emitEffect({ type: 'confetti' });
      return {
        type: 'rush_boost',
        title: '2-Minute Rush Boost!',
        subtitle: 'All rooms generate rent at 2x speed for the next 2 minutes!',
        isPositive: true,
      };
    }

    if (picked === 'vip_buzz') {
      const pick = !this.state.activeVip ? pickWeightedVipAndRoom(this.state) : null;
      if (pick) {
        this.updateState(
          (prev) => ({
            ...prev,
            chanceCardReady: false,
            nextChanceCardAt: nextAt,
            activeVip: {
              vipId: pick.vip.id,
              roomUid: pick.room.uid,
              hotelId: pick.room.hotelId,
              arrivedAt: now,
              expiresAt: now + 60000,
            },
          }),
          true
        );
        this.emitEffect({ type: 'vip', vipId: pick.vip.id });
        return {
          type: 'vip_buzz',
          title: 'Word-of-Mouth Buzz!',
          subtitle: `${pick.vip.name} heard great things and just checked into ${ROOMS[pick.room.roomId].shortName}!`,
          isPositive: true,
          vipId: pick.vip.id,
          roomUid: pick.room.uid,
        };
      }
      // Graceful fallback when no VIP is eligible yet
      const bonus = 300;
      this.updateState(
        (prev) => ({
          ...prev,
          cash: prev.cash + bonus,
          chanceCardReady: false,
          nextChanceCardAt: nextAt,
        }),
        true
      );
      this.emitEffect({ type: 'coins', amount: bonus });
      return {
        type: 'vip_buzz',
        title: 'Word-of-Mouth Buzz!',
        subtitle: `Great press brought in +$${bonus} in walk-in tips! Build more room variety to summon VIPs.`,
        isPositive: true,
        cashDelta: bonus,
      };
    }

    if (picked === 'plumbing_bill') {
      const rawBill = Math.round(this.state.cash * 0.08);
      const maxSafeBill = Math.max(0, this.state.cash - 50);
      const bill = Math.min(400, rawBill, maxSafeBill);
      this.updateState(
        (prev) => ({
          ...prev,
          cash: Math.max(0, prev.cash - bill),
          chanceCardReady: false,
          nextChanceCardAt: nextAt,
        }),
        true
      );
      return {
        type: 'plumbing_bill',
        title: 'Minor Plumbing Bill',
        subtitle:
          bill > 0
            ? `A leaky rooftop pipe cost $${bill} to patch up. Good as new!`
            : 'The plumber waved the fee on the house today!',
        isPositive: false,
        cashDelta: -bill,
      };
    }

    // Default / grand_tip: scales with open rooms & hotel progress ($250-$1,200)
    const openCount = getOpenRooms(this.state).length;
    const uniqueCount = getUniqueOpenRoomTypes(this.state).size;
    const tip = Math.min(1200, Math.max(250, 250 + openCount * 65 + uniqueCount * 55));
    this.updateState(
      (prev) => ({
        ...prev,
        cash: prev.cash + tip,
        chanceCardReady: false,
        nextChanceCardAt: nextAt,
      }),
      true
    );
    this.emitEffect({ type: 'coins', amount: tip });
    return {
      type: 'grand_tip',
      title: 'Grand Tip Bonus!',
      subtitle: `Delighted guests left a generous +$${tip.toLocaleString()} tip at the front desk!`,
      isPositive: true,
      cashDelta: tip,
    };
  }

  public collectFallingBill(): number {
    const uniqueCount = getUniqueOpenRoomTypes(this.state).size;
    const amount = Math.min(120, 35 + uniqueCount * 10);
    this.updateState((prev) => ({ ...prev, cash: prev.cash + amount }), true);
    return amount;
  }

  public markGuestbookSeen(): void {
    if (this.state.unseenVipIds.length === 0) return;
    this.updateState((prev) => ({ ...prev, unseenVipIds: [] }), true);
  }

  public addCash(amount: number): void {
    this.updateState((prev) => ({ ...prev, cash: prev.cash + amount }), true);
  }

  public addGoldBars(amount: number): void {
    this.updateState((prev) => ({ ...prev, goldBars: prev.goldBars + amount }), true);
  }

  public mergeRooms(roomUid: string): RoomInstance | null {
    const room = this.state.rooms.find((r) => r.uid === roomUid);
    if (!room) return null;
    const match = findMergeablePartner(this.state, room);
    if (!match) return null;

    const { partner, recipe } = match;
    const minSlot = Math.min(room.slotIndex, partner.slotIndex);
    const mergedUnlockedDecors = Array.from(
      new Set([...(room.unlockedDecors ?? []), ...(partner.unlockedDecors ?? [])])
    );
    const activeDecor =
      room.decor && room.decor !== 'classic'
        ? room.decor
        : partner.decor && partner.decor !== 'classic'
          ? partner.decor
          : undefined;

    const mergedRoom: RoomInstance = {
      uid: makeUid(),
      roomId: recipe.resultRoomId,
      hotelId: room.hotelId,
      floorIndex: room.floorIndex,
      slotIndex: minSlot,
      star: 3,
      state: 'open',
      progress: 0,
      rentReady: false,
      decor: activeDecor,
      unlockedDecors: mergedUnlockedDecors.length > 0 ? mergedUnlockedDecors : undefined,
    };

    const removeSet = new Set([room.uid, partner.uid]);
    this.updateState(
      (prev) => ({
        ...prev,
        rooms: [...prev.rooms.filter((r) => !removeSet.has(r.uid)), mergedRoom],
        discoveredCombos: Array.from(
          new Set([...(prev.discoveredCombos ?? []), recipe.resultRoomId])
        ),
        activeVip:
          prev.activeVip && removeSet.has(prev.activeVip.roomUid)
            ? { ...prev.activeVip, roomUid: mergedRoom.uid }
            : prev.activeVip,
        activeBurglar:
          prev.activeBurglar && removeSet.has(prev.activeBurglar.roomUid)
            ? null
            : prev.activeBurglar,
      }),
      true
    );
    this.emitEffect({ type: 'confetti' });
    return mergedRoom;
  }

  public unlockVipAltOutfit(vipId: VipId): boolean {
    const vip = VIPS[vipId];
    if (!vip || !vip.altAssetFile) return false;
    if (!this.state.discoveredVips.includes(vipId)) return false;
    if ((this.state.unlockedVipAlts ?? []).includes(vipId)) return true;
    if (this.state.goldBars < VIP_ALT_OUTFIT_COST_GOLD) return false;

    this.updateState(
      (prev) => ({
        ...prev,
        goldBars: prev.goldBars - VIP_ALT_OUTFIT_COST_GOLD,
        unlockedVipAlts: Array.from(new Set([...(prev.unlockedVipAlts ?? []), vipId])),
        equippedVipAlts: Array.from(new Set([...(prev.equippedVipAlts ?? []), vipId])),
      }),
      true
    );
    this.emitEffect({ type: 'confetti' });
    return true;
  }

  public toggleVipAltOutfit(vipId: VipId): boolean {
    if (!(this.state.unlockedVipAlts ?? []).includes(vipId)) return false;
    const isEquipped = (this.state.equippedVipAlts ?? []).includes(vipId);
    this.updateState(
      (prev) => ({
        ...prev,
        equippedVipAlts: isEquipped
          ? (prev.equippedVipAlts ?? []).filter((id) => id !== vipId)
          : Array.from(new Set([...(prev.equippedVipAlts ?? []), vipId])),
      }),
      true
    );
    return true;
  }

  public unlockOrEquipRoomDecor(
    roomUid: string,
    decorId: RoomDecorId
  ): { ok: boolean; purchased: boolean } {
    const room = this.state.rooms.find((r) => r.uid === roomUid);
    const def = ROOM_DECORS[decorId];
    if (!room || !def || room.state !== 'open') return { ok: false, purchased: false };

    if (decorId === 'classic') {
      this.updateState(
        (prev) => ({
          ...prev,
          rooms: prev.rooms.map((r) => (r.uid === roomUid ? { ...r, decor: undefined } : r)),
        }),
        true
      );
      return { ok: true, purchased: false };
    }

    const alreadyUnlocked = Boolean(room.unlockedDecors?.includes(decorId));
    if (alreadyUnlocked) {
      this.updateState(
        (prev) => ({
          ...prev,
          rooms: prev.rooms.map((r) => (r.uid === roomUid ? { ...r, decor: decorId } : r)),
        }),
        true
      );
      return { ok: true, purchased: false };
    }

    if (this.state.goldBars < def.costGold) return { ok: false, purchased: false };

    this.updateState(
      (prev) => ({
        ...prev,
        goldBars: prev.goldBars - def.costGold,
        rooms: prev.rooms.map((r) =>
          r.uid === roomUid
            ? {
                ...r,
                decor: decorId,
                unlockedDecors: Array.from(new Set([...(r.unlockedDecors ?? []), decorId])),
              }
            : r
        ),
      }),
      true
    );
    this.emitEffect({ type: 'confetti' });
    return { ok: true, purchased: true };
  }

  public debugSetupV14Showcase(): void {
    const now = Date.now();
    this.updateState(
      (prev) => {
        const baseVips: VipId[] = Array.from(
          new Set<VipId>([
            ...prev.discoveredVips,
            'pedro',
            'sabrina',
            'elvis',
            'gordon',
            'melanie',
            'taylor',
            'dolly',
            'pops',
            'willyham',
            'keanu',
            'snoop',
            'dwayne',
            'mj',
            'kim',
          ])
        );

        // Keep existing Sunset Inn & Grand Palace rooms, add showcase rooms on Boardwalk Pier & Mega-Resort
        const keepRooms = prev.rooms.filter(
          (r) => r.hotelId !== 'boardwalk_pier' && r.hotelId !== 'mega_resort'
        );
        const showcaseRooms: RoomInstance[] = [
          // Boardwalk Pier Resort (3-wide): ready-to-merge ★3 Bucks Roastery + ★3 Test Kitchen + 2-Tall Mega Aquarium + Almond's Cat Cafe + Dollhouse Cloud
          {
            uid: 'dbg_bw_bucks',
            roomId: 'bucks_roastery',
            hotelId: 'boardwalk_pier',
            floorIndex: 0,
            slotIndex: 0,
            star: 3,
            state: 'open',
            progress: 0.4,
            rentReady: false,
          },
          {
            uid: 'dbg_bw_kitchen',
            roomId: 'test_kitchen',
            hotelId: 'boardwalk_pier',
            floorIndex: 0,
            slotIndex: 1,
            star: 3,
            state: 'open',
            progress: 0.6,
            rentReady: false,
            decor: 'fairy_lights',
            unlockedDecors: ['fairy_lights'],
          },
          {
            uid: 'dbg_bw_aquarium',
            roomId: 'mega_aquarium',
            hotelId: 'boardwalk_pier',
            floorIndex: 0,
            slotIndex: 2,
            star: 2,
            state: 'open',
            progress: 0.5,
            rentReady: false,
            decor: 'neon_trim',
            unlockedDecors: ['neon_trim'],
          },
          {
            uid: 'dbg_bw_wac',
            roomId: 'wacdonalds_bar',
            hotelId: 'boardwalk_pier',
            floorIndex: 1,
            slotIndex: 0,
            star: 2,
            state: 'open',
            progress: 0.3,
            rentReady: false,
          },
          {
            uid: 'dbg_bw_brick',
            roomId: 'bricktopia_shop',
            hotelId: 'boardwalk_pier',
            floorIndex: 1,
            slotIndex: 1,
            star: 2,
            state: 'open',
            progress: 0.7,
            rentReady: false,
          },
          // Starlight Mega-Resort (4-wide): 2-Tall Grand Theater + 2-Tall Trampoline Park + Merged Combo + Brand Lounge
          {
            uid: 'dbg_mr_theater',
            roomId: 'grand_theater',
            hotelId: 'mega_resort',
            floorIndex: 0,
            slotIndex: 0,
            star: 3,
            state: 'open',
            progress: 0.45,
            rentReady: false,
            decor: 'royal_velvet',
            unlockedDecors: ['royal_velvet'],
          },
          {
            uid: 'dbg_mr_cat_bakery',
            roomId: 'combo_cat_bakery',
            hotelId: 'mega_resort',
            floorIndex: 0,
            slotIndex: 1,
            star: 3,
            state: 'open',
            progress: 0.65,
            rentReady: false,
            decor: 'fairy_lights',
            unlockedDecors: ['fairy_lights'],
          },
          {
            uid: 'dbg_mr_trampoline',
            roomId: 'trampoline_park',
            hotelId: 'mega_resort',
            floorIndex: 0,
            slotIndex: 3,
            star: 2,
            state: 'open',
            progress: 0.25,
            rentReady: false,
          },
          {
            uid: 'dbg_mr_ikeyuh',
            roomId: 'ikeyuh_lounge',
            hotelId: 'mega_resort',
            floorIndex: 1,
            slotIndex: 1,
            star: 2,
            state: 'open',
            progress: 0.55,
            rentReady: false,
          },
          {
            uid: 'dbg_mr_saloon',
            roomId: 'goldrush_saloon',
            hotelId: 'mega_resort',
            floorIndex: 1,
            slotIndex: 2,
            star: 3,
            state: 'open',
            progress: 0.8,
            rentReady: false,
          },
        ];

        return {
          ...prev,
          ribbonCut: true,
          cash: Math.max(prev.cash, 75000),
          goldBars: Math.max(prev.goldBars, 40),
          unlockedHotels: {
            sunset_inn: true,
            grand_palace: true,
            boardwalk_pier: true,
            mega_resort: true,
          },
          discoveredVips: baseVips,
          discoveredCombos: Array.from(new Set([...(prev.discoveredCombos ?? []), 'combo_cat_bakery'])),
          recruitedCameos: Array.from(new Set([...(prev.recruitedCameos ?? []), 'almond'])),
          rooms: [...keepRooms, ...showcaseRooms],
          activeView: 'boardwalk_pier',
          lastSavedAt: now,
        };
      },
      true
    );
  }

  public resetSave(): void {
    clearAllSaves();
    this.state = createInitialState();
    this.offlineReport = null;
    this.emit();
  }
}

export const gameStore = new GameStore();

export function useGameState(): GameState {
  return useSyncExternalStore(gameStore.subscribe, gameStore.getState);
}

export function useOfflineReport(): OfflineEarningsReport | null {
  return useSyncExternalStore(gameStore.subscribe, gameStore.getOfflineReport);
}
