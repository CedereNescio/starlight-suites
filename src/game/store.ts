import { useSyncExternalStore } from 'react';
import { HOTELS, PROPERTY_ORDER, ROOMS, STAR_RENT_MULTIPLIER, VIPS, getUpgradeCost } from './data';
import { pickWeightedVipAndRoom } from './vipLogic';
import {
  GameState,
  HotelId,
  OfflineEarningsReport,
  PropertyId,
  RoomId,
  RoomInstance,
  VipId,
} from './types';

const SAVE_KEY = 'starlight_suites_save_v1';
const MAX_OFFLINE_SEC = 4 * 60 * 60; // 4 hours cap

export type GameEffectEvent =
  | { type: 'confetti'; x?: number; y?: number }
  | { type: 'coins'; x?: number; y?: number; amount?: number }
  | { type: 'paint'; x?: number; y?: number; color?: string }
  | { type: 'hammer'; x?: number; y?: number }
  | { type: 'power'; x?: number; y?: number }
  | { type: 'vip'; vipId: VipId; x?: number; y?: number }
  | { type: 'burglar_caught'; x?: number; y?: number };

type Listener = () => void;
type EffectListener = (event: GameEffectEvent) => void;

function createInitialState(): GameState {
  return {
    version: 1,
    cash: 0,
    goldBars: 2,
    power: 100,
    ribbonCut: false,
    activeView: 'sunset_inn',
    unlockedHotels: {
      sunset_inn: true,
      grand_palace: false,
    },
    rooms: [],
    discoveredVips: [],
    unseenVipIds: [],
    activeVip: null,
    activeBurglar: null,
    muted: false,
    lastSavedAt: Date.now(),
    totalRentCollected: 0,
    totalVipsServed: 0,
  };
}

function makeUid(): string {
  return `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function getUniqueOpenRoomTypes(state: GameState): Set<RoomId> {
  const set = new Set<RoomId>();
  for (const r of state.rooms) {
    if (r.state === 'open') {
      set.add(r.roomId);
    }
  }
  return set;
}

export function getRoomRentPayout(state: GameState, room: RoomInstance): number {
  const def = ROOMS[room.roomId];
  const starMult = STAR_RENT_MULTIPLIER[room.star];
  const vipMult = 1 + state.discoveredVips.length * 0.05;
  return Math.round(def.baseRent * starMult * vipMult);
}

export function getOpenRooms(state: GameState): RoomInstance[] {
  return state.rooms.filter((r) => r.state === 'open');
}

export function getReadyRentRooms(state: GameState): RoomInstance[] {
  return state.rooms.filter((r) => r.state === 'open' && r.rentReady);
}

export function isSlotOccupied(
  state: GameState,
  hotelId: HotelId,
  floorIndex: number,
  slotIndex: 0 | 1,
  excludeUid?: string
): boolean {
  for (const r of state.rooms) {
    if (r.uid === excludeUid) continue;
    if (r.hotelId !== hotelId || r.floorIndex !== floorIndex) continue;
    const def = ROOMS[r.roomId];
    if (def.kind === 'attraction') return true;
    if (r.slotIndex === slotIndex) return true;
  }
  return false;
}

export function isFloorEmpty(
  state: GameState,
  hotelId: HotelId,
  floorIndex: number,
  excludeUid?: string
): boolean {
  return !state.rooms.some(
    (r) => r.uid !== excludeUid && r.hotelId === hotelId && r.floorIndex === floorIndex
  );
}

class GameStore {
  private state: GameState;
  private offlineReport: OfflineEarningsReport | null = null;
  private listeners = new Set<Listener>();
  private effectListeners = new Set<EffectListener>();
  private powerDrainAccumulator = 0;
  private lastAutoSave = Date.now();
  private nextVipCheckAt = Date.now() + 20000;
  private nextBurglarCheckAt = Date.now() + 65000;

  constructor() {
    const loaded = this.loadFromStorage();
    this.state = loaded.state;
    this.offlineReport = loaded.offlineReport;
  }

  private loadFromStorage(): {
    state: GameState;
    offlineReport: OfflineEarningsReport | null;
  } {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) {
        return { state: createInitialState(), offlineReport: null };
      }
      const parsed = JSON.parse(raw) as Partial<GameState>;
      const base = createInitialState();
      const merged: GameState = {
        ...base,
        ...parsed,
        unlockedHotels: {
          ...base.unlockedHotels,
          ...(parsed.unlockedHotels ?? {}),
        },
        rooms: Array.isArray(parsed.rooms) ? parsed.rooms : [],
        discoveredVips: Array.isArray(parsed.discoveredVips) ? parsed.discoveredVips : [],
        unseenVipIds: Array.isArray(parsed.unseenVipIds) ? parsed.unseenVipIds : [],
        // Ephemeral visits reset cleanly on reload if expired
        activeVip:
          parsed.activeVip && parsed.activeVip.expiresAt > Date.now() ? parsed.activeVip : null,
        activeBurglar:
          parsed.activeBurglar && parsed.activeBurglar.expiresAt > Date.now()
            ? parsed.activeBurglar
            : null,
      };

      let offlineReport: OfflineEarningsReport | null = null;
      const now = Date.now();
      const elapsedSec = Math.floor((now - (merged.lastSavedAt || now)) / 1000);
      if (merged.ribbonCut && elapsedSec >= 30) {
        const cappedSec = Math.min(elapsedSec, MAX_OFFLINE_SEC);
        const openRooms = merged.rooms.filter((r) => r.state === 'open');
        if (openRooms.length > 0 && merged.power > 0) {
          let totalOfflineCash = 0;
          for (const room of openRooms) {
            const def = ROOMS[room.roomId];
            const cycles = Math.floor(cappedSec / def.rentCycleSec);
            // Offline earnings pay at 50% efficiency so active play stays rewarding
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

  public subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  public subscribeEffects = (listener: EffectListener): (() => void) => {
    this.effectListeners.add(listener);
    return () => this.effectListeners.delete(listener);
  };

  public getState = (): GameState => this.state;

  public getOfflineReport = (): OfflineEarningsReport | null => this.offlineReport;

  public dismissOfflineReport(): void {
    if (!this.offlineReport) return;
    this.offlineReport = null;
    this.saveNow();
    this.emit();
  }

  public saveNow(): void {
    try {
      const toSave: GameState = {
        ...this.state,
        lastSavedAt: Date.now(),
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(toSave));
      this.lastAutoSave = Date.now();
    } catch {
      // Ignore storage quota errors
    }
  }

  public updateState(updater: (prev: GameState) => GameState, persist = false): void {
    this.state = updater(this.state);
    if (persist) {
      this.saveNow();
    }
    this.emit();
  }

  public tick(dtSec: number): void {
    const s = this.state;
    if (!s.ribbonCut) return;

    let changed = false;
    let nextPower = s.power;

    // Power drains ~1% every 6 seconds while playing
    if (nextPower > 0) {
      this.powerDrainAccumulator += dtSec;
      if (this.powerDrainAccumulator >= 6) {
        const drop = Math.floor(this.powerDrainAccumulator / 6);
        this.powerDrainAccumulator -= drop * 6;
        nextPower = Math.max(0, nextPower - drop);
        changed = true;
      }
    }

    const powerSpeedMult = nextPower <= 0 ? 0 : nextPower > 50 ? 1.2 : 1.0;

    let roomsChanged = false;
    const nextRooms = s.rooms.map((room) => {
      const def = ROOMS[room.roomId];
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

      if (room.state === 'open' && !room.rentReady && powerSpeedMult > 0) {
        const nextProg = room.progress + (dtSec * powerSpeedMult) / def.rentCycleSec;
        roomsChanged = true;
        if (nextProg >= 1) {
          return { ...room, progress: 1, rentReady: true };
        }
        return { ...room, progress: nextProg };
      }

      return room;
    });

    const now = Date.now();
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

    if (changed || roomsChanged) {
      this.state = {
        ...s,
        power: nextPower,
        rooms: roomsChanged ? nextRooms : s.rooms,
        activeVip: nextActiveVip,
        activeBurglar: nextActiveBurglar,
      };
      this.emit();
    }

    // Periodic VIP check-in (every 20-35s)
    if (!this.state.activeVip && now >= this.nextVipCheckAt) {
      this.nextVipCheckAt = now + 20000 + Math.random() * 15000;
      this.trySpawnVip();
    }

    // Periodic Burglar spawn (every 60-90s)
    if (!this.state.activeBurglar && now >= this.nextBurglarCheckAt) {
      this.nextBurglarCheckAt = now + 60000 + Math.random() * 30000;
      this.trySpawnBurglar();
    }

    if (now - this.lastAutoSave >= 5000) {
      this.saveNow();
    }
  }

  public cutRibbon(): void {
    if (this.state.ribbonCut) return;
    this.updateState(
      (prev) => ({
        ...prev,
        ribbonCut: true,
        cash: prev.cash + 500,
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

  public placeRoom(
    hotelId: HotelId,
    floorIndex: number,
    slotIndex: 0 | 1,
    roomId: RoomId
  ): boolean {
    const def = ROOMS[roomId];
    if (!this.state.unlockedHotels[hotelId]) return false;
    if (this.state.cash < def.cost) return false;

    if (def.kind === 'attraction') {
      if (!isFloorEmpty(this.state, hotelId, floorIndex)) return false;
    } else {
      if (isSlotOccupied(this.state, hotelId, floorIndex, slotIndex)) return false;
    }

    const newRoom: RoomInstance = {
      uid: makeUid(),
      roomId,
      hotelId,
      floorIndex,
      slotIndex: def.kind === 'attraction' ? 0 : slotIndex,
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

  public moveRoom(uid: string, targetFloorIndex: number, targetSlotIndex: 0 | 1): boolean {
    const room = this.state.rooms.find((r) => r.uid === uid);
    if (!room) return false;
    const def = ROOMS[room.roomId];
    if (def.kind === 'attraction') {
      if (!isFloorEmpty(this.state, room.hotelId, targetFloorIndex, uid)) return false;
    } else {
      if (isSlotOccupied(this.state, room.hotelId, targetFloorIndex, targetSlotIndex, uid)) {
        return false;
      }
    }

    this.updateState(
      (prev) => ({
        ...prev,
        rooms: prev.rooms.map((r) =>
          r.uid === uid
            ? {
                ...r,
                floorIndex: targetFloorIndex,
                slotIndex: def.kind === 'attraction' ? 0 : targetSlotIndex,
              }
            : r
        ),
      }),
      true
    );
    return true;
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

  public trySpawnVip(): boolean {
    if (this.state.activeVip) return false;
    const pick = pickWeightedVipAndRoom(this.state);
    if (!pick) return false;
    const now = Date.now();
    this.updateState(
      (prev) => ({
        ...prev,
        activeVip: {
          vipId: pick.vip.id,
          roomUid: pick.room.uid,
          hotelId: pick.room.hotelId,
          arrivedAt: now,
          expiresAt: now + 45000,
        },
      }),
      false
    );
    this.emitEffect({ type: 'vip', vipId: pick.vip.id });
    return true;
  }

  public collectVipTip(
    roomUid: string
  ): { vipId: VipId; cashTip: number; goldBars: number; newlyDiscovered: boolean } | null {
    const visit = this.state.activeVip;
    if (!visit || visit.roomUid !== roomUid) return null;
    const room = this.state.rooms.find((r) => r.uid === roomUid);
    if (!room) return null;

    const vip = VIPS[visit.vipId];
    const cashTip = getRoomRentPayout(this.state, room) * 5;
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
      (r) => this.state.activeVip?.roomUid !== r.uid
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
          expiresAt: now + 15000,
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

  public collectFallingBill(): number {
    const uniqueCount = getUniqueOpenRoomTypes(this.state).size;
    const amount = Math.min(100, 25 + uniqueCount * 8);
    this.updateState((prev) => ({ ...prev, cash: prev.cash + amount }), false);
    return amount;
  }

  public markGuestbookSeen(): void {
    if (this.state.unseenVipIds.length === 0) return;
    this.updateState((prev) => ({ ...prev, unseenVipIds: [] }), true);
  }

  public addCash(amount: number): void {
    this.updateState((prev) => ({ ...prev, cash: prev.cash + amount }), true);
  }

  public resetSave(): void {
    localStorage.removeItem(SAVE_KEY);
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
