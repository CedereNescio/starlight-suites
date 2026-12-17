import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CameoId,
  ChanceCardOutcome,
  FloatingText,
  HotelId,
  QueuedBanner,
  RoomDecorId,
  RoomId,
  RoomInstance,
  StreetEventId,
  VipId,
} from './game/types';
import { HOTELS, ROOM_DECORS, ROOMS, STREET_EVENTS, VIPS } from './game/data';
import {
  gameStore,
  getHotelColumnCount,
  getHotelFloorCount,
  isSlotOccupied,
  useGameState,
  useOfflineReport,
} from './game/store';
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
import { RoomZoomModal } from './components/RoomZoomModal';
import { StreetEventsModal } from './components/StreetEventsModal';
import { WelcomeBackModal } from './components/WelcomeBackModal';
import { VipGuestbookModal } from './components/VipGuestbookModal';
import { SettingsModal } from './components/SettingsModal';
import { ChanceCardModal } from './components/ChanceCardModal';
import { BannerQueueBar } from './components/BannerQueueBar';
import { EffectsCanvas } from './components/EffectsCanvas';

const BANNER_DISPLAY_MS = 5500;
const BANNER_BREATHING_GAP_MS = 8000;

export default function App() {
  const state = useGameState();
  const offlineReport = useOfflineReport();

  const isDebugMode = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('debug') === '1';
  }, []);

  useEffect(() => {
    if (!isDebugMode || typeof window === 'undefined') return;
    const satParam = new URLSearchParams(window.location.search).get('sat');
    if (satParam && /^\d+$/.test(satParam)) {
      document.documentElement.style.setProperty('--sat', `${satParam}px`);
    }
  }, [isDebugMode]);

  const [buildTarget, setBuildTarget] = useState<{
    hotelId: HotelId;
    floorIndex: number;
    slotIndex: number;
  } | null>(null);
  const [inspectingRoomUid, setInspectingRoomUid] = useState<string | null>(null);
  const [zoomedRoomUid, setZoomedRoomUid] = useState<string | null>(null);
  const [movingRoomUid, setMovingRoomUid] = useState<string | null>(null);
  const [guestbookOpen, setGuestbookOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [chanceModalOpen, setChanceModalOpen] = useState(false);
  const [streetEventsOpen, setStreetEventsOpen] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);
  const [floatingTexts, setFloatingTexts] = useState<FloatingText[]>([]);
  const [debugBillTrigger, setDebugBillTrigger] = useState(0);

  // Popup / Banner Queue Manager state
  const [bannerQueue, setBannerQueue] = useState<QueuedBanner[]>([]);
  const [activeBanner, setActiveBanner] = useState<QueuedBanner | null>(null);
  const nextBannerAllowedAtRef = useRef<number>(0);

  const frameRef = useRef<HTMLDivElement | null>(null);
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);
  const prevVipIdRef = useRef<string | null>(null);
  const prevBurglarUidRef = useRef<string | null>(null);
  const prevChanceReadyRef = useRef<boolean>(state.chanceCardReady);
  const savedFlashTimerRef = useRef<number | null>(null);

  const enqueueBanner = useCallback(
    (banner: Omit<QueuedBanner, 'id' | 'createdAt'>) => {
      const entry: QueuedBanner = {
        ...banner,
        id: `bn_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        createdAt: Date.now(),
      };
      setBannerQueue((prev) => {
        // Avoid duplicate banners of the same kind already waiting
        if (prev.some((b) => b.kind === entry.kind && b.subtitle === entry.subtitle)) {
          return prev;
        }
        return [...prev.slice(-5), entry];
      });
    },
    []
  );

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

  // Bulletproof save flush on visibilitychange, pagehide, and beforeunload
  useEffect(() => {
    const handleSaveFlush = () => {
      gameStore.saveNow(false);
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        gameStore.saveNow(false);
      }
    };
    window.addEventListener('beforeunload', handleSaveFlush);
    window.addEventListener('pagehide', handleSaveFlush);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('beforeunload', handleSaveFlush);
      window.removeEventListener('pagehide', handleSaveFlush);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  // Flash subtle "Saved ✓" indicator when meaningful saves happen
  useEffect(() => {
    return gameStore.subscribeSaves(() => {
      setSavedFlash(true);
      if (savedFlashTimerRef.current) {
        window.clearTimeout(savedFlashTimerRef.current);
      }
      savedFlashTimerRef.current = window.setTimeout(() => {
        setSavedFlash(false);
      }, 1600);
    });
  }, []);

  // Enqueue VIP Check-In marquee & play fanfare
  useEffect(() => {
    const curVip = state.activeVip ? `${state.activeVip.vipId}_${state.activeVip.arrivedAt}` : null;
    if (curVip && curVip !== prevVipIdRef.current && state.activeVip) {
      sfx.playVipFanfare();
      const vip = VIPS[state.activeVip.vipId];
      const room = state.rooms.find((r) => r.uid === state.activeVip?.roomUid);
      const roomName = room ? ROOMS[room.roomId].shortName : 'your hotel';
      enqueueBanner({
        kind: 'vip',
        title: 'VIP CHECK-IN!',
        subtitle: `${vip.name} is in ${roomName}!`,
        hotelId: state.activeVip.hotelId,
      });
    }
    prevVipIdRef.current = curVip;
  }, [state.activeVip, state.rooms, enqueueBanner]);

  // Enqueue Burglar Alert & play siren
  useEffect(() => {
    const curBurg = state.activeBurglar
      ? `${state.activeBurglar.roomUid}_${state.activeBurglar.spawnedAt}`
      : null;
    if (curBurg && curBurg !== prevBurglarUidRef.current && state.activeBurglar) {
      sfx.playBurglarAlert();
      enqueueBanner({
        kind: 'burglar',
        title: 'BURGLAR ALERT!',
        subtitle: 'Tap Sticky-Fingers Sal for $150 + 1 Gold!',
        urgent: true,
        hotelId: state.activeBurglar.hotelId,
      });
    }
    prevBurglarUidRef.current = curBurg;
  }, [state.activeBurglar, enqueueBanner]);

  // Enqueue Dr. Monu-Pli Chance Card prompt when ready
  useEffect(() => {
    if (state.chanceCardReady && !prevChanceReadyRef.current) {
      sfx.playOpen();
      enqueueBanner({
        kind: 'chance',
        title: "DR. MONU-PLI'S CHANCE!",
        subtitle: 'Tap to draw a golden Chance Card!',
      });
    }
    prevChanceReadyRef.current = state.chanceCardReady;
  }, [state.chanceCardReady, enqueueBanner]);

  const anyModalOpen = Boolean(
    buildTarget ||
      inspectingRoomUid ||
      zoomedRoomUid ||
      guestbookOpen ||
      settingsOpen ||
      chanceModalOpen ||
      streetEventsOpen ||
      offlineReport ||
      !state.ribbonCut
  );

  // Banner Queue scheduler (enforces 8s breathing gap between non-urgent banners, never overlaps modals)
  useEffect(() => {
    if (anyModalOpen || activeBanner || bannerQueue.length === 0) return;

    const next = bannerQueue[0];
    const now = Date.now();
    const waitMs = next.urgent ? 0 : Math.max(0, nextBannerAllowedAtRef.current - now);

    const timer = window.setTimeout(() => {
      setBannerQueue((prev) => prev.slice(1));
      setActiveBanner(next);
    }, waitMs);

    return () => window.clearTimeout(timer);
  }, [anyModalOpen, activeBanner, bannerQueue]);

  // Auto-dismiss active banner cleanly and start the 8s breathing gap
  useEffect(() => {
    if (!activeBanner) return;
    const timer = window.setTimeout(() => {
      setActiveBanner(null);
      nextBannerAllowedAtRef.current = Date.now() + BANNER_BREATHING_GAP_MS;
    }, BANNER_DISPLAY_MS);
    return () => window.clearTimeout(timer);
  }, [activeBanner]);

  const dismissActiveBanner = useCallback(() => {
    setActiveBanner(null);
    nextBannerAllowedAtRef.current = Date.now() + BANNER_BREATHING_GAP_MS;
  }, []);

  const handleBannerAction = useCallback(
    (banner: QueuedBanner) => {
      dismissActiveBanner();
      if (banner.kind === 'chance') {
        if (state.chanceCardReady) {
          setChanceModalOpen(true);
        }
        return;
      }
      if (banner.hotelId) {
        gameStore.setActiveView(banner.hotelId);
      }
    },
    [dismissActiveBanner, state.chanceCardReady]
  );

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
    (hotelId: HotelId): { floorIndex: number; slotIndex: number } | null => {
      const floors = getHotelFloorCount(state, hotelId);
      const cols = getHotelColumnCount(hotelId);
      for (let f = 0; f < floors; f++) {
        for (let s = 0; s < cols; s++) {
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

  const handleTapEmptySlot = (floorIndex: number, slotIndex: number) => {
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

  const handleActivatePowerSurge = () => {
    if (gameStore.activatePowerSurge()) {
      sfx.playOpen();
      spawnFloatingText('⚡ 12-MIN POWER SURGE!', '#FDE047');
      enqueueBanner({
        kind: 'unlock',
        title: 'POWER SURGE ACTIVE!',
        subtitle: '0% power drain & +25% rent speed for 12 minutes!',
      });
    }
  };

  const handleBuyExtraFloor = (hotelId: HotelId) => {
    if (gameStore.buyExtraFloor(hotelId)) {
      sfx.playOpen();
      const newCount = getHotelFloorCount(gameStore.getState(), hotelId);
      spawnFloatingText(`FLOOR ${newCount} ADDED! ★`, '#FDE047');
      enqueueBanner({
        kind: 'unlock',
        title: 'TOWER EXPANDED!',
        subtitle: `${HOTELS[hotelId].shortName} now has ${newCount} floors!`,
        hotelId,
      });
    }
  };

  const handleTapRoomFire = (room: RoomInstance, e: React.MouseEvent) => {
    const res = gameStore.tapRoomFire(room.uid);
    if (!res) return;
    if (res.extinguished) {
      sfx.playOpen();
      spawnFloatingText(
        res.repairCost > 0 ? `FIXED! (-$${res.repairCost})` : 'FIRE OUT! FREE REPAIR!',
        '#38BDF8',
        e.clientX,
        e.clientY
      );
    } else {
      sfx.playPaint();
      spawnFloatingText(`SPLASH! (${res.remaining} left)`, '#38BDF8', e.clientX, e.clientY);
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
      enqueueBanner({
        kind: 'unlock',
        title: 'NEW VIP UNLOCKED!',
        subtitle: `${vipName} signed your Red Star Guestbook!`,
      });
    }
  };

  const handleTapBurglar = (room: RoomInstance, e: React.MouseEvent) => {
    const res = gameStore.catchBurglar(room.uid);
    if (!res) return;
    sfx.playBurglarCaught();
    spawnFloatingText(`BUSTED! +$${res.cash} +1 Gold`, '#38BDF8', e.clientX, e.clientY);
  };

  const handleDrawChanceCard = (): ChanceCardOutcome => {
    const outcome = gameStore.drawChanceCard();
    if (outcome.isPositive) {
      sfx.playVipFanfare();
    } else {
      sfx.playBurglarAlert();
    }
    return outcome;
  };

  const handleStartOrExtendStreetEvent = (eventId: StreetEventId) => {
    if (state.activeView === 'power_co') return;
    const hotelId = state.activeView;
    if (gameStore.startOrExtendStreetEvent(hotelId, eventId)) {
      const def = STREET_EVENTS[eventId];
      sfx.playOpen();
      spawnFloatingText(`${def.shortName} LIVE! ★`, '#FDE047');
      enqueueBanner({
        kind: 'unlock',
        title: `${def.name.toUpperCase()}!`,
        subtitle: def.benefitBadge,
        hotelId,
      });
    }
  };

  const handleWipeSave = () => {
    setSettingsOpen(false);
    setBuildTarget(null);
    setInspectingRoomUid(null);
    setZoomedRoomUid(null);
    setGuestbookOpen(false);
    setChanceModalOpen(false);
    setStreetEventsOpen(false);
    setMovingRoomUid(null);
    setBannerQueue([]);
    setActiveBanner(null);
    gameStore.resetSave();
  };

  const [cameoToast, setCameoToast] = useState<string | null>(null);

  const handleRecruitCameo = useCallback(
    (cameoId: CameoId, e: React.MouseEvent) => {
      const cameo = gameStore.recruitCameo(cameoId);
      if (!cameo) return;
      const roomDef = ROOMS[cameo.roomId];
      sfx.playOpen();
      spawnFloatingText(
        `+${cameo.rentBonusPct}% Rent!`,
        '#FDE047',
        e.clientX,
        e.clientY - 12
      );
      const msg = `${cameo.name} joined ${roomDef.name}! +${cameo.rentBonusPct}% Permanent Rent`;
      setCameoToast(msg);
      window.setTimeout(() => {
        setCameoToast((prev) => (prev === msg ? null : prev));
      }, 4200);
    },
    [spawnFloatingText]
  );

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

  const zoomedRoom = zoomedRoomUid
    ? state.rooms.find((r) => r.uid === zoomedRoomUid) ?? null
    : null;

  const hasAchievableNewVip = getEligibleVips(state).some(
    (vip) => !state.discoveredVips.includes(vip.id)
  );
  const hasGuestbookNotification = state.unseenVipIds.length > 0 || hasAchievableNewVip;

  return (
    <div className="h-[100vh] min-h-[100vh] w-screen bg-[#1B1210] flex items-center justify-center overflow-hidden">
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
          if (!swipeStartRef.current || anyModalOpen) {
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
          savedFlash={savedFlash}
          onOpenPowerCo={() => gameStore.setActiveView('power_co')}
          onOpenSettings={() => setSettingsOpen(true)}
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
            onOpenChanceCard={() => setChanceModalOpen(true)}
          />
        )}

        {/* Sequential Non-Overlapping Banner Queue */}
        {state.ribbonCut && !anyModalOpen && (
          <BannerQueueBar
            banner={activeBanner}
            onAction={handleBannerAction}
            onDismiss={dismissActiveBanner}
          />
        )}

        {/* Main Property Viewport */}
        {state.activeView === 'power_co' ? (
          <PowerCoView
            state={state}
            onTapDynamo={handleTapDynamo}
            onActivatePowerSurge={handleActivatePowerSurge}
          />
        ) : (
          <HotelTower
            state={state}
            hotelId={state.activeView}
            movingRoomUid={movingRoomUid}
            onTapEmptySlot={handleTapEmptySlot}
            onAdvanceRoom={handleAdvanceRoom}
            onCollectRent={handleCollectRent}
            onInspectRoom={(room) => setInspectingRoomUid(room.uid)}
            onZoomRoom={(room) => setZoomedRoomUid(room.uid)}
            onUnlockHotel={(id) => {
              if (gameStore.unlockHotel(id)) {
                sfx.playOpen();
                spawnFloatingText(`${HOTELS[id].shortName.toUpperCase()} OPEN!`, '#FDE047');
                enqueueBanner({
                  kind: 'unlock',
                  title: 'NEW HOTEL UNLOCKED!',
                  subtitle: `${HOTELS[id].name} is open for business!`,
                  hotelId: id,
                });
              }
            }}
            onBuyExtraFloor={handleBuyExtraFloor}
            onOpenStreetEvents={() => setStreetEventsOpen(true)}
            onRecruitCameo={handleRecruitCameo}
            onCancelMove={() => setMovingRoomUid(null)}
            onTapVip={handleTapVip}
            onTapBurglar={handleTapBurglar}
            onTapRoomFire={handleTapRoomFire}
          />
        )}

        {/* Cameo Recruitment Celebration Toast */}
        {cameoToast && (
          <div
            data-testid="cameo-recruit-toast"
            className="pointer-events-none absolute bottom-[104px] inset-x-3 z-40 flex justify-center animate-pop-in"
          >
            <div className="bg-gradient-to-r from-[#FEF08A] via-[#FDE047] to-[#FBBF24] text-[#2D1E1A] cartoon-border rounded-2xl px-3.5 py-2 font-display font-bold text-xs text-center shadow-lg">
              ✨ {cameoToast}
            </div>
          </div>
        )}

        {/* QA Debug Strip (only when ?debug=1 is in URL) */}
        {isDebugMode && (
          <div
            className="relative z-40 flex items-center justify-between gap-1 px-1.5 py-1 bg-[#2D1E1A] text-white text-[10px] font-bold overflow-x-auto no-scrollbar"
            data-testid="debug-bar"
          >
            <button
              type="button"
              data-testid="debug-v14"
              onClick={() => gameStore.debugSetupV14Showcase()}
              className="px-1.5 py-1 rounded bg-[#F472B6] text-[#2D1E1A] font-black cursor-pointer shrink-0"
            >
              v1.4
            </button>
            <button
              type="button"
              data-testid="debug-cash"
              onClick={() => gameStore.addCash(2500)}
              className="px-1.5 py-1 rounded bg-[#22C55E] text-[#2D1E1A] font-black cursor-pointer shrink-0"
            >
              +$2500
            </button>
            <button
              type="button"
              data-testid="debug-gold"
              onClick={() => gameStore.addGoldBars(10)}
              className="px-1.5 py-1 rounded bg-[#F59E0B] text-[#2D1E1A] font-black cursor-pointer shrink-0"
            >
              +10G
            </button>
            <button
              type="button"
              data-testid="debug-vip"
              onClick={() => gameStore.trySpawnVip()}
              className="px-1.5 py-1 rounded bg-[#FACC15] text-[#2D1E1A] font-black cursor-pointer shrink-0"
            >
              VIP
            </button>
            <button
              type="button"
              data-testid="debug-cameo"
              onClick={() =>
                gameStore.trySpawnSidewalkCameo(
                  state.activeView === 'power_co' ? 'sunset_inn' : state.activeView,
                  true
                )
              }
              className="px-1.5 py-1 rounded bg-[#34D399] text-[#2D1E1A] font-black cursor-pointer shrink-0"
            >
              Cameo
            </button>
            <button
              type="button"
              data-testid="debug-chance"
              onClick={() => gameStore.triggerChanceCardReady()}
              className="px-1.5 py-1 rounded bg-[#A855F7] text-white font-black cursor-pointer shrink-0"
            >
              Chance
            </button>
            <button
              type="button"
              data-testid="debug-burglar"
              onClick={() => gameStore.trySpawnBurglar()}
              className="px-1.5 py-1 rounded bg-[#EF4444] text-white font-black cursor-pointer shrink-0"
            >
              Burglar
            </button>
            <button
              type="button"
              data-testid="debug-bills"
              onClick={() => setDebugBillTrigger((n) => n + 1)}
              className="px-1.5 py-1 rounded bg-[#38BDF8] text-[#2D1E1A] font-black cursor-pointer shrink-0"
            >
              Bills
            </button>
            <button
              type="button"
              data-testid="debug-reset"
              onClick={() => gameStore.resetSave()}
              className="px-1.5 py-1 rounded bg-[#E5E7EB] text-[#2D1E1A] font-black cursor-pointer shrink-0"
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
            onMergeRooms={() => {
              const merged = gameStore.mergeRooms(inspectingRoom.uid);
              if (merged) {
                setInspectingRoomUid(merged.uid);
                sfx.playVipFanfare();
                const mergedDef = ROOMS[merged.roomId];
                spawnFloatingText(`✨ ${mergedDef.shortName.toUpperCase()}!`, '#FDE047');
                enqueueBanner({
                  kind: 'unlock',
                  title: 'COMBO VENUE UNLOCKED!',
                  subtitle: `${mergedDef.name} (+40% Rent Payout)!`,
                  hotelId: merged.hotelId,
                });
              }
            }}
            onSelectDecor={(decorId: RoomDecorId) => {
              const res = gameStore.unlockOrEquipRoomDecor(inspectingRoom.uid, decorId);
              if (res.ok) {
                if (res.purchased) {
                  sfx.playOpen();
                  spawnFloatingText(`${ROOM_DECORS[decorId].name}! +10%`, '#FDE047');
                } else {
                  sfx.playPaint();
                }
              }
            }}
            onZoomIn={() => {
              setZoomedRoomUid(inspectingRoom.uid);
              setInspectingRoomUid(null);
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

        {zoomedRoom && (
          <RoomZoomModal
            state={state}
            room={zoomedRoom}
            onCollectRent={handleCollectRent}
            onUpgrade={() => {
              if (gameStore.upgradeRoom(zoomedRoom.uid)) {
                sfx.playOpen();
                spawnFloatingText(`★${zoomedRoom.star + 1} UPGRADE!`, '#FDE047');
              }
            }}
            onClose={() => setZoomedRoomUid(null)}
          />
        )}

        {streetEventsOpen && state.activeView !== 'power_co' && (
          <StreetEventsModal
            state={state}
            hotelId={state.activeView}
            onStartOrExtend={handleStartOrExtendStreetEvent}
            onClose={() => setStreetEventsOpen(false)}
          />
        )}

        {guestbookOpen && (
          <VipGuestbookModal
            state={state}
            onUnlockVipAlt={(vipId: VipId) => {
              if (gameStore.unlockVipAltOutfit(vipId)) {
                sfx.playVipFanfare();
                spawnFloatingText('✨ DELUXE OUTFIT UNLOCKED!', '#FDE047');
              }
            }}
            onToggleVipAlt={(vipId: VipId) => {
              if (gameStore.toggleVipAltOutfit(vipId)) {
                sfx.playPaint();
              }
            }}
            onClose={() => setGuestbookOpen(false)}
          />
        )}

        {settingsOpen && (
          <SettingsModal
            state={state}
            onToggleMute={() => gameStore.toggleMute()}
            onClose={() => setSettingsOpen(false)}
            onSaveConfirmed={() => sfx.playCash()}
            onRestoreSuccess={() => {
              sfx.playOpen();
              spawnFloatingText('SAVE RESTORED!', '#22C55E');
            }}
            onWipeSave={handleWipeSave}
          />
        )}

        {chanceModalOpen && (
          <ChanceCardModal
            onDrawCard={handleDrawChanceCard}
            onClose={() => setChanceModalOpen(false)}
          />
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
