import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FloatingText, HotelId, RoomId, RoomInstance } from './game/types';
import { HOTELS, ROOMS } from './game/data';
import { gameStore, isSlotOccupied, useGameState, useOfflineReport } from './game/store';
import { TopHud } from './components/TopHud';
import { LeftDock } from './components/LeftDock';
import { BottomBar } from './components/BottomBar';
import { RibbonCutOverlay } from './components/RibbonCutOverlay';
import { HotelTower } from './components/HotelTower';
import { PowerCoView } from './components/PowerCoView';
import { BuildMenuModal } from './components/BuildMenuModal';
import { RoomInspectorModal } from './components/RoomInspectorModal';
import { WelcomeBackModal } from './components/WelcomeBackModal';

export default function App() {
  const state = useGameState();
  const offlineReport = useOfflineReport();

  const [buildTarget, setBuildTarget] = useState<{
    hotelId: HotelId;
    floorIndex: number;
    slotIndex: 0 | 1;
  } | null>(null);
  const [inspectingRoomUid, setInspectingRoomUid] = useState<string | null>(null);
  const [movingRoomUid, setMovingRoomUid] = useState<string | null>(null);
  const [floatingTexts, setFloatingTexts] = useState<FloatingText[]>([]);
  const [guestbookToast, setGuestbookToast] = useState(false);

  const frameRef = useRef<HTMLDivElement | null>(null);
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);

  // Main game tick loop (10fps smooth UI updates)
  useEffect(() => {
    let last = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      const dtSec = Math.min(0.5, (now - last) / 1000);
      last = now;
      gameStore.tick(dtSec);
    }, 100);
    return () => window.clearInterval(id);
  }, []);

  // Save on tab hide/unload
  useEffect(() => {
    const handleSave = () => gameStore.saveNow();
    window.addEventListener('beforeunload', handleSave);
    document.addEventListener('visibilitychange', handleSave);
    return () => {
      window.removeEventListener('beforeunload', handleSave);
      document.removeEventListener('visibilitychange', handleSave);
    };
  }, []);

  const spawnFloatingText = useCallback((text: string, color: string, clientX?: number, clientY?: number) => {
    const rect = frameRef.current?.getBoundingClientRect();
    let x = 50;
    let y = 45;
    if (rect && clientX !== undefined && clientY !== undefined) {
      x = ((clientX - rect.left) / rect.width) * 100;
      y = ((clientY - rect.top) / rect.height) * 100;
    }
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setFloatingTexts((prev) => [...prev.slice(-10), { id, text, color, x, y }]);
    window.setTimeout(() => {
      setFloatingTexts((prev) => prev.filter((item) => item.id !== id));
    }, 1100);
  }, []);

  const findFirstOpenSlot = useCallback(
    (hotelId: HotelId): { floorIndex: number; slotIndex: 0 | 1 } | null => {
      const floors = HOTELS[hotelId].floors;
      for (let f = 0; f < floors; f++) {
        for (const s of [0, 1] as const) {
          if (!isSlotOccupied(state, hotelId, f, s)) {
            return { floorIndex: f, slotIndex: s };
          }
        }
      }
      return null;
    },
    [state]
  );

  const handleOpenBuildFromBottom = () => {
    if (state.activeView === 'power_co') return;
    const hotelId = state.activeView;
    const slot = findFirstOpenSlot(hotelId);
    if (!slot) {
      spawnFloatingText('Tower Full!', '#F97316');
      return;
    }
    setBuildTarget({ hotelId, floorIndex: slot.floorIndex, slotIndex: slot.slotIndex });
  };

  const handleTapEmptySlot = (floorIndex: number, slotIndex: 0 | 1) => {
    if (state.activeView === 'power_co') return;
    if (movingRoomUid) {
      const moved = gameStore.moveRoom(movingRoomUid, floorIndex, slotIndex);
      if (moved) {
        setMovingRoomUid(null);
        spawnFloatingText('Moved!', '#38BDF8');
      }
      return;
    }
    setBuildTarget({ hotelId: state.activeView, floorIndex, slotIndex });
  };

  const handleBuildRoom = (roomId: RoomId) => {
    if (!buildTarget) return;
    const ok = gameStore.placeRoom(
      buildTarget.hotelId,
      buildTarget.floorIndex,
      buildTarget.slotIndex,
      roomId
    );
    if (ok) {
      setBuildTarget(null);
      spawnFloatingText(`-$${ROOMS[roomId].cost}`, '#F97316');
    }
  };

  const handleAdvanceRoom = (room: RoomInstance, e: React.MouseEvent) => {
    const next = gameStore.advanceRoomConstruction(room.uid);
    if (next === 'building') {
      spawnFloatingText('Building!', '#FB923C', e.clientX, e.clientY);
    } else if (next === 'painting') {
      spawnFloatingText('Painting!', '#38BDF8', e.clientX, e.clientY);
    } else if (next === 'open') {
      spawnFloatingText('OPEN! ★', '#22C55E', e.clientX, e.clientY);
    }
  };

  const handleCollectRent = (room: RoomInstance, e: React.MouseEvent) => {
    const amount = gameStore.collectRent(room.uid);
    if (amount > 0) {
      spawnFloatingText(`+$${amount}`, '#22C55E', e.clientX, e.clientY);
    }
  };

  const handleCollectAll = () => {
    const total = gameStore.collectAllRent();
    if (total > 0) {
      spawnFloatingText(`+$${total} Collected!`, '#22C55E');
    }
  };

  const handleTapDynamo = (e: React.MouseEvent) => {
    const { powerGain, cashBonus } = gameStore.tapDynamo();
    if (powerGain > 0) {
      spawnFloatingText(`+${powerGain}% ⚡ +$${cashBonus}`, '#FDE047', e.clientX, e.clientY);
    }
  };

  const inspectingRoom = inspectingRoomUid
    ? state.rooms.find((r) => r.uid === inspectingRoomUid) ?? null
    : null;

  return (
    <div className="h-[100dvh] w-screen bg-[#1B1210] flex items-center justify-center overflow-hidden">
      {/* Centered Mobile Portrait Frame */}
      <div
        ref={frameRef}
        className="relative w-full max-w-[460px] h-full flex flex-col bg-[#FFF8EB] shadow-2xl overflow-hidden sm:border-x-[4px] sm:border-[#2D1E1A]"
        onTouchStart={(e) => {
          if (e.touches.length === 1) {
            swipeStartRef.current = {
              x: e.touches[0].clientX,
              y: e.touches[0].clientY,
            };
          }
        }}
        onTouchEnd={(e) => {
          if (!swipeStartRef.current || !state.ribbonCut || buildTarget || inspectingRoom) return;
          const touch = e.changedTouches[0];
          const dx = touch.clientX - swipeStartRef.current.x;
          const dy = touch.clientY - swipeStartRef.current.y;
          swipeStartRef.current = null;
          if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy) * 1.4) {
            gameStore.cycleProperty(dx < 0 ? 1 : -1);
          }
        }}
      >
        <TopHud
          state={state}
          onOpenPowerCo={() => gameStore.setActiveView('power_co')}
          onToggleMute={() => gameStore.toggleMute()}
        />

        {state.ribbonCut && (
          <LeftDock
            state={state}
            hasNotification={state.unseenVipIds.length > 0}
            onOpenGuestbook={() => {
              setGuestbookToast(true);
              window.setTimeout(() => setGuestbookToast(false), 1800);
            }}
            onOpenPowerCo={() =>
              gameStore.setActiveView(
                state.activeView === 'power_co' ? 'sunset_inn' : 'power_co'
              )
            }
          />
        )}

        {/* Main Property Viewport */}
        {state.activeView === 'power_co' ? (
          <PowerCoView state={state} onTapDynamo={handleTapDynamo} />
        ) : (
          <HotelTower
            state={state}
            hotelId={state.activeView}
            movingRoomUid={movingRoomUid}
            onTapEmptySlot={handleTapEmptySlot}
            onAdvanceRoom={handleAdvanceRoom}
            onCollectRent={handleCollectRent}
            onInspectRoom={(room) => setInspectingRoomUid(room.uid)}
            onUnlockHotel={(id) => {
              if (gameStore.unlockHotel(id)) {
                spawnFloatingText('GRAND PALACE OPEN!', '#FDE047');
              }
            }}
            onCancelMove={() => setMovingRoomUid(null)}
          />
        )}

        <BottomBar
          state={state}
          onPrevProperty={() => gameStore.cycleProperty(-1)}
          onNextProperty={() => gameStore.cycleProperty(1)}
          onOpenBuildMenu={handleOpenBuildFromBottom}
          onCollectAll={handleCollectAll}
        />

        {/* Ribbon Cut Intro Overlay */}
        {!state.ribbonCut && (
          <RibbonCutOverlay
            onCut={() => {
              gameStore.cutRibbon();
              spawnFloatingText('+$500 Starter Cash!', '#22C55E');
            }}
          />
        )}

        {/* Guestbook Coming Soon Toast (replaced with full modal in Milestone 2) */}
        {guestbookToast && (
          <div className="absolute top-[74px] left-1/2 -translate-x-1/2 z-40 bg-[#FFF8EB] cartoon-border rounded-2xl px-4 py-2 font-display font-bold text-xs text-[#2D1E1A] whitespace-nowrap animate-marquee">
            ★ VIP Guestbook ({state.discoveredVips.length}/10)
          </div>
        )}

        {/* Floating Text Layer */}
        <div className="pointer-events-none absolute inset-0 z-40 overflow-hidden">
          {floatingTexts.map((ft) => (
            <div
              key={ft.id}
              style={{
                left: `${Math.min(84, Math.max(16, ft.x))}%`,
                top: `${Math.min(82, Math.max(14, ft.y))}%`,
                color: ft.color,
              }}
              className="absolute font-display font-bold text-lg text-stroke-sm whitespace-nowrap animate-float-up"
            >
              {ft.text}
            </div>
          ))}
        </div>

        {/* Modals */}
        {buildTarget && (
          <BuildMenuModal
            state={state}
            hotelId={buildTarget.hotelId}
            targetFloor={buildTarget.floorIndex}
            targetSlot={buildTarget.slotIndex}
            onBuild={handleBuildRoom}
            onClose={() => setBuildTarget(null)}
          />
        )}

        {inspectingRoom && (
          <RoomInspectorModal
            state={state}
            room={inspectingRoom}
            onUpgrade={() => {
              if (gameStore.upgradeRoom(inspectingRoom.uid)) {
                spawnFloatingText(`★${inspectingRoom.star + 1} UPGRADE!`, '#FDE047');
              }
            }}
            onStartMove={() => {
              setMovingRoomUid(inspectingRoom.uid);
              setInspectingRoomUid(null);
            }}
            onDemolish={() => {
              const refund = gameStore.demolishRoom(inspectingRoom.uid);
              setInspectingRoomUid(null);
              spawnFloatingText(`+$${refund} Refund`, '#F97316');
            }}
            onClose={() => setInspectingRoomUid(null)}
          />
        )}

        {offlineReport && (
          <WelcomeBackModal
            report={offlineReport}
            onClaim={() => gameStore.dismissOfflineReport()}
          />
        )}
      </div>
    </div>
  );
}
