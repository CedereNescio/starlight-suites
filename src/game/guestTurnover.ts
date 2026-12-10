import { useSyncExternalStore } from 'react';
import { HotelId } from './types';

export type RoomGuestPhase = 'in_room' | 'checking_out' | 'checking_in';

export interface RoomTurnoverState {
  phase: RoomGuestPhase;
  cycleCount: number;
}

export interface ExitingSidewalkGuest {
  id: string;
  hotelId: HotelId;
  spriteIndex: number;
  createdAt: number;
}

interface TurnoverSnapshot {
  rooms: Record<string, RoomTurnoverState>;
  exitingGuests: ExitingSidewalkGuest[];
}

type Listener = () => void;

class GuestTurnoverManager {
  private snapshot: TurnoverSnapshot = {
    rooms: {},
    exitingGuests: [],
  };
  private listeners = new Set<Listener>();
  private timers = new Map<string, number[]>();

  private emit(): void {
    for (const l of this.listeners) {
      l();
    }
  }

  public subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  public getSnapshot = (): TurnoverSnapshot => this.snapshot;

  public getRoomState(roomUid: string): RoomTurnoverState {
    return this.snapshot.rooms[roomUid] ?? { phase: 'in_room', cycleCount: 0 };
  }

  /**
   * Called whenever rent is collected for a room:
   * 1) Current room guests walk out ('checking_out') & spawn an exiting guest onto the sidewalk.
   * 2) After ~1.1s, fresh randomized guests (cycleCount + 1) hop in ('checking_in').
   * 3) After ~1.9s total, guests settle into normal room wandering ('in_room').
   */
  public triggerRoomTurnover(roomUid: string, hotelId: HotelId): void {
    const existingTimers = this.timers.get(roomUid) ?? [];
    existingTimers.forEach((t) => window.clearTimeout(t));

    const prev = this.getRoomState(roomUid);
    const exitingId = `exit_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const spriteIndex = (prev.cycleCount + roomUid.charCodeAt(0)) % 6;

    this.snapshot = {
      rooms: {
        ...this.snapshot.rooms,
        [roomUid]: { phase: 'checking_out', cycleCount: prev.cycleCount },
      },
      exitingGuests: [
        ...this.snapshot.exitingGuests.slice(-5),
        { id: exitingId, hotelId, spriteIndex, createdAt: Date.now() },
      ],
    };
    this.emit();

    const t1 = window.setTimeout(() => {
      const cur = this.getRoomState(roomUid);
      this.snapshot = {
        ...this.snapshot,
        rooms: {
          ...this.snapshot.rooms,
          [roomUid]: { phase: 'checking_in', cycleCount: cur.cycleCount + 1 },
        },
      };
      this.emit();
    }, 1050);

    const t2 = window.setTimeout(() => {
      const cur = this.getRoomState(roomUid);
      this.snapshot = {
        ...this.snapshot,
        rooms: {
          ...this.snapshot.rooms,
          [roomUid]: { phase: 'in_room', cycleCount: cur.cycleCount },
        },
      };
      this.emit();
    }, 1850);

    const t3 = window.setTimeout(() => {
      this.snapshot = {
        ...this.snapshot,
        exitingGuests: this.snapshot.exitingGuests.filter((g) => g.id !== exitingId),
      };
      this.emit();
    }, 5500);

    this.timers.set(roomUid, [t1, t2, t3]);
  }
}

export const guestTurnover = new GuestTurnoverManager();

export function useGuestTurnover(): TurnoverSnapshot {
  return useSyncExternalStore(guestTurnover.subscribe, guestTurnover.getSnapshot);
}
