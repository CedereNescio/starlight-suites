import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import { FloatingText, HotelId, RoomId, RoomInstance } from './game/types';
import { HOTELS, ROOMS, VIPS } from './game/data';
import { gameStore, isSlotOccupied, useGameState, useOfflineReport } from './game/store';
import { getEligibleVips } from './game/vipLogic';
import { sfx } from './audio/sfx';
import { TopHud } from './components/TopHud';
import { LeftDock } from './components/LeftDock';
import { BottomBar } from './components/BottomBar';
import { RibbonCutOverlay } from './components/RibbonCutOverlay';
import { HotelTower } from './components/HotelTower';
import { PowerCoView } from './components/PowerCoView';
import { BuildMenuModal } from './components/BuildMenuModal';
import { RoomInspectorModal } from './components/RoomInspectorModal';
import { WelcomeBackModal } from './components/WelcomeBackModal';
import { VipGuestbookModal } from './components/VipGuestbookModal';
import { VipMarqueeBanner } from './components/VipMarqueeBanner';
import { EffectsCanvas } from './components/EffectsCanvas';

export default function App() {
  const state = useGameState();
  const offlineReport = useOfflineReport();

  const isDebugMode = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('debug') === '1';
  }, []);

  const [buildTarget, setBuildTarget] = useState<{
    hotelId: HotelId;
    floorIndex: number;
    slotIndex: 0 | 1;
  } | null>(null);
  const [inspectingRoomUid, setInspectingRoomUid] = useState<string | null>(null);
  const [movingRoomUid, setMovingRoomUid] = useState<string | null>(null);
  const [guestbookOpen, setGuestbookOpen] = useState(false);
  const [floatingTexts, setFloatingTexts] = useState<FloatingText[]>([]);
  const [debugBillTrigger, setDebugBillTrigger] = useState(0);

  const frameRef = useRef<HTMLDivElement | null>(null);
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);
  const prevVipIdRef = useRef<string | null>(null);
  const prevBurglarUidRef = useRef<string | null>(null);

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

  // Audio notifications when VIP or Burglar arrives
  useEffect(() => {
    const curVip = state.activeVip ? `${state.activeVip.vipId}_${state.activeVip.arrivedAt}` : null;
    if (curVip && curVip !== prevVipIdRef.current) {
      sfx.playVipFanfare();
    }
    prevVipIdRef.current = curVip;
  }, [state.activeVip]);

  useEffect(() => {
    const curBurg = state.activeBurglar
      ? `${state.activeBurglar.roomUid}_${state.activeBurglar.spawnedAt}`
      : null;
    if (curBurg && curBurg !== prevBurglarUidRef.current) {
      sfx.playBurglarAlert();
    }
    prevBurglarUidRef.current = curBurg;
  }, [state.activeBurglar]);

  const spawnFloatingText = useCallback(
    (text: string, color: string, clientX?: number, clientY?: number) => {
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
    },
    []
  );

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
        sfx.playHammer();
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
      sfx.playHammer();
      spawnFloatingText(`-$${ROOMS[roomId].cost}`, '#F97316');
    }
  };

  const handleAdvanceRoom = (room: RoomInstance, e: React.MouseEvent) => {
    const next = gameStore.advanceRoomConstruction(room.uid);
    if (next === 'building') {
      sfx.playHammer();
      spawnFloatingText('Building!', '#FB923C', e.clientX, e.clientY);
    } else if (next === 'painting') {
      sfx.playPaint();
      spawnFloatingText('Painting!', '#38BDF8', e.clientX, e.clientY);
    } else if (next === 'open') {
      sfx.playOpen();
      spawnFloatingText('OPEN! ★', '#22C55E', e.clientX, e.clientY);
    }
  };

  const handleCollectRent = (room: RoomInstance, e: React.MouseEvent) => {
    const amount = gameStore.collectRent(room.uid);
    if (amount > 0) {
      sfx.playCash();
      spawnFloatingText(`+$${amount}`, '#22C55E', e.clientX, e.clientY);
    }
  };

  const handleCollectAll = () => {
    const total = gameStore.collectAllRent();
    if (total > 0) {
      sfx.playCash();
      spawnFloatingText(`+$${total} Collected!`, '#22C55E');
    }
  };

  const handleTapDynamo = (e: React.MouseEvent) => {
    const { powerGain, cashBonus } = gameStore.tapDynamo();
    if (powerGain > 0) {
      sfx.playPower();
      spawnFloatingText(`+${powerGain}% ⚡ +$${cashBonus}`, '#FDE047', e.clientX, e.clientY);
    }
  };

  const handleTapVip = (room: RoomInstance, e: React.MouseEvent) => {
    const res = gameStore.collectVipTip(room.uid);
    if (!res) return;
    sfx.playVipFanfare();
    const vipName = VIPS[res.vipId].name;
    spawnFloatingText(
      `+$${res.cashTip} & +${res.goldBars} Gold!`,
      '#FDE047',
      e.clientX,
      e.clientY
    );
    if (res.newlyDiscovered) {
      window.setTimeout(() => {
        spawnFloatingText(`★ ${vipName} Unlocked!`, '#F43F5E');
      }, 320);
    }
  };

  const handleTapBurglar = (room: RoomInstance, e: React.MouseEvent) => {
    const res = gameStore.catchBurglar(room.uid);
    if (!res) return;
    sfx.playBurglarCaught();
    spawnFloatingText(`BUSTED! +$${res.cash} +1 Gold`, '#38BDF8', e.clientX, e.clientY);
  };

  const handleCollectBill = useCallback(
    (clientX: number, clientY: number) => {
      const amount = gameStore.collectFallingBill();
      sfx.playCash();
      spawnFloatingText(`+$${amount} Bonus!`, '#4ADE80', clientX, clientY);
    },
    [spawnFloatingText]
  );

  const inspectingRoom = inspectingRoomUid
    ? state.rooms.find((r) => r.uid === inspectingRoomUid) ?? null
    : null;

  const hasAchievableNewVip = getEligibleVips(state).some(
    (vip) => !state.discoveredVips.includes(vip.id)
  );
  const hasGuestbookNotification = state.unseenVipIds.length > 0 || hasAchievableNewVip;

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
          if (
            !swipeStartRef.current ||
            !state.ribbonCut ||
            buildTarget ||
            inspectingRoom ||
            guestbookOpen
          ) {
            return;
          }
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
            hasNotification={hasGuestbookNotification}
            onOpenGuestbook={() => {
              gameStore.markGuestbookSeen();
              setGuestbookOpen(true);
            }}
            onOpenPowerCo={() =>
              gameStore.setActiveView(
                state.activeView === 'power_co' ? 'sunset_inn' : 'power_co'
              )
            }
          />
        )}

        {/* VIP Arrival Marquee Banner */}
        {state.ribbonCut && state.activeVip && (
          <VipMarqueeBanner
            state={state}
            activeVip={state.activeVip}
            onJumpToVip={() => {
              if (state.activeVip) {
                gameStore.setActiveView(state.activeVip.hotelId);
              }
            }}
          />
        )}

        {/* Burglar Alert Banner */}
        {state.ribbonCut && state.activeBurglar && !state.activeVip && (
          <button
            type="button"
            onClick={() => {
              if (state.activeBurglar) {
                gameStore.setActiveView(state.activeBurglar.hotelId);
              }
            }}
            data-testid="burglar-alert-banner"
            className="absolute top-[66px] left-[60px] right-2.5 z-30 flex items-center gap-2 bg-[#EF4444] text-white cartoon-border rounded-2xl px-3 py-2 text-left cursor-pointer animate-pulse"
          >
            <ShieldAlert className="w-6 h-6 shrink-0 text-[#FDE047]" />
            <div className="min-w-0 flex-1">
              <div className="font-display font-bold text-[11px] text-[#FEF08A] leading-none">
                BURGLAR ALERT!
              </div>
              <div className="font-display font-bold text-xs truncate mt-0.5">
                Tap Sticky-Fingers Sal for $150 + 1 Gold!
              </div>
            </div>
          </button>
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
                sfx.playOpen();
                spawnFloatingText('GRAND PALACE OPEN!', '#FDE047');
              }
            }}
            onCancelMove={() => setMovingRoomUid(null)}
            onTapVip={handleTapVip}
            onTapBurglar={handleTapBurglar}
          />
        )}

        {/* QA Debug Strip (only when ?debug=1 is in URL) */}
        {isDebugMode && (
          <div
            className="relative z-40 flex items-center justify-between gap-1 px-2 py-1 bg-[#2D1E1A] text-white text-[10px] font-bold"
            data-testid="debug-bar"
          >
            <button
              type="button"
              data-testid="debug-cash"
              onClick={() => gameStore.addCash(2500)}
              className="px-2 py-1 rounded bg-[#22C55E] text-[#2D1E1A] font-black cursor-pointer"
            >
              +$2500
            </button>
            <button
              type="button"
              data-testid="debug-vip"
              onClick={() => gameStore.trySpawnVip()}
              className="px-2 py-1 rounded bg-[#FACC15] text-[#2D1E1A] font-black cursor-pointer"
            >
              VIP
            </button>
            <button
              type="button"
              data-testid="debug-burglar"
              onClick={() => gameStore.trySpawnBurglar()}
              className="px-2 py-1 rounded bg-[#EF4444] text-white font-black cursor-pointer"
            >
              Burglar
            </button>
            <button
              type="button"
              data-testid="debug-bills"
              onClick={() => setDebugBillTrigger((n) => n + 1)}
              className="px-2 py-1 rounded bg-[#38BDF8] text-[#2D1E1A] font-black cursor-pointer"
            >
              Bills
            </button>
            <button
              type="button"
              data-testid="debug-reset"
              onClick={() => gameStore.resetSave()}
              className="px-2 py-1 rounded bg-[#E5E7EB] text-[#2D1E1A] font-black cursor-pointer"
            >
              Reset
            </button>
          </div>
        )}

        <BottomBar
          state={state}
          onPrevProperty={() => gameStore.cycleProperty(-1)}
          onNextProperty={() => gameStore.cycleProperty(1)}
          onOpenBuildMenu={handleOpenBuildFromBottom}
          onCollectAll={handleCollectAll}
        />

        {/* Canvas Particles & Drifting Bills Overlay */}
        <EffectsCanvas
          ribbonCut={state.ribbonCut}
          onCollectBill={handleCollectBill}
          debugBillTrigger={debugBillTrigger}
        />

        {/* Ribbon Cut Intro Overlay */}
        {!state.ribbonCut && (
          <RibbonCutOverlay
            onCut={() => {
              gameStore.cutRibbon();
              sfx.playOpen();
              spawnFloatingText('+$500 Starter Cash!', '#22C55E');
            }}
          />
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
                sfx.playOpen();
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
              sfx.playHammer();
              spawnFloatingText(`+$${refund} Refund`, '#F97316');
            }}
            onClose={() => setInspectingRoomUid(null)}
          />
        )}

        {guestbookOpen && (
          <VipGuestbookModal state={state} onClose={() => setGuestbookOpen(false)} />
        )}

        {offlineReport && (
          <WelcomeBackModal
            report={offlineReport}
            onClaim={() => {
              sfx.playCash();
              gameStore.dismissOfflineReport();
            }}
          />
        )}
      </div>
    </div>
  );
}
