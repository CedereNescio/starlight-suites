import React, { useEffect, useRef, useState } from 'react';
import { Lock, Star, Sparkles, ArrowUpCircle, Maximize2, Minimize2, MoveHorizontal } from 'lucide-react';
import { CameoId, GameState, HotelId, RoomInstance } from '../game/types';
import {
  GUEST_SPRITE_FILES,
  HOTELS,
  MAX_EXTRA_FLOORS,
  ROOMS,
  assetUrl,
  getExtraFloorCost,
} from '../game/data';
import { ART_ASSETS_READY } from '../game/artConfig';
import {
  findMergeablePartner,
  getHotelFloorCount,
  getRoomAtCell,
  resolvePlacementOrigin,
} from '../game/store';
import { RoomSlotCard } from './RoomSlotCard';
import { StreetSidewalk } from './StreetSidewalk';
import { AnimatedCharacter } from './AnimatedCharacter';

const FLOOR_HEIGHT_PX = 112;
const GRID_GAP_PX = 8;
const WIDE_COL_WIDTH_PX = 166;

interface HotelTowerProps {
  state: GameState;
  hotelId: HotelId;
  movingRoomUid: string | null;
  onTapEmptySlot: (floorIndex: number, slotIndex: number) => void;
  onAdvanceRoom: (room: RoomInstance, e: React.MouseEvent) => void;
  onCollectRent: (room: RoomInstance, e: React.MouseEvent) => void;
  onInspectRoom: (room: RoomInstance) => void;
  onZoomRoom: (room: RoomInstance) => void;
  onUnlockHotel: (hotelId: HotelId) => void;
  onBuyExtraFloor: (hotelId: HotelId) => void;
  onOpenStreetEvents: () => void;
  onRecruitCameo?: (cameoId: CameoId, e: React.MouseEvent) => void;
  onCancelMove: () => void;
  onTapVip?: (room: RoomInstance, e: React.MouseEvent) => void;
  onTapBurglar?: (room: RoomInstance, e: React.MouseEvent) => void;
  onTapRoomFire?: (room: RoomInstance, e: React.MouseEvent) => void;
}

export const HotelTower: React.FC<HotelTowerProps> = ({
  state,
  hotelId,
  movingRoomUid,
  onTapEmptySlot,
  onAdvanceRoom,
  onCollectRent,
  onInspectRoom,
  onZoomRoom,
  onUnlockHotel,
  onBuyExtraFloor,
  onOpenStreetEvents,
  onRecruitCameo,
  onCancelMove,
  onTapVip,
  onTapBurglar,
  onTapRoomFire,
}) => {
  const [bgFailed, setBgFailed] = useState(false);
  const [fitMode, setFitMode] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const panRef = useRef<HTMLDivElement | null>(null);
  const [viewportWidth, setViewportWidth] = useState(390);

  const hotel = HOTELS[hotelId];
  const columns = hotel.columns;
  const isWideTower = columns > 2;
  const isUnlocked = state.unlockedHotels[hotelId];
  const hotelRooms = state.rooms.filter((r) => r.hotelId === hotelId);
  const openHotelRooms = hotelRooms.filter((r) => r.state === 'open');
  const movingRoom = movingRoomUid
    ? state.rooms.find((r) => r.uid === movingRoomUid) ?? null
    : null;

  useEffect(() => {
    setBgFailed(false);
    setFitMode(false);
    const raf = window.requestAnimationFrame(() => {
      const el = scrollRef.current;
      if (el) {
        el.scrollTop = el.scrollHeight;
      }
      const panEl = panRef.current;
      if (panEl) {
        panEl.scrollLeft = 0;
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, [hotelId, isUnlocked]);

  useEffect(() => {
    const updateWidth = () => {
      if (scrollRef.current) {
        setViewportWidth(scrollRef.current.clientWidth || 390);
      }
    };
    updateWidth();
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, []);

  const totalFloors = getHotelFloorCount(state, hotelId);
  const currentExtraFloors = state.extraFloors?.[hotelId] ?? 0;
  const maxExtra = hotel.maxExtraFloors ?? MAX_EXTRA_FLOORS;
  const nextExtraFloorCost = getExtraFloorCost(currentExtraFloors);
  const canAffordExtraFloor =
    nextExtraFloorCost !== null && state.goldBars >= nextExtraFloorCost;

  const canAffordUnlock =
    state.cash >= hotel.unlockCost && state.discoveredVips.length >= hotel.unlockVipsRequired;

  // Compute grid width for 3-wide and 4-wide towers
  const wideTowerInnerWidthPx =
    columns * WIDE_COL_WIDTH_PX + (columns - 1) * GRID_GAP_PX + 28; // padding + border
  // Available width clearing the left dock (62px) and right margin (12px)
  const availableWidth = Math.max(280, viewportWidth - 76);
  const fitScale = isWideTower && fitMode ? Math.min(1, availableWidth / wideTowerInnerWidthPx) : 1;

  // Build unified grid items (rooms + unoccupied cells) + merge border indicators
  const emptyCells: Array<{ floorIndex: number; colIndex: number }> = [];
  for (let f = 0; f < totalFloors; f++) {
    for (let c = 0; c < columns; c++) {
      if (!getRoomAtCell(state, hotelId, f, c)) {
        emptyCells.push({ floorIndex: f, colIndex: c });
      }
    }
  }

  // Find unique mergeable pairs on this hotel for shared-border sparkle indicators
  const mergeBadges: Array<{
    key: string;
    room: RoomInstance;
    floorIndex: number;
    borderCol: number; // column boundary between left room and right room (1..columns-1)
  }> = [];
  const seenPairs = new Set<string>();
  for (const r of hotelRooms) {
    const match = findMergeablePartner(state, r);
    if (!match) continue;
    const pairKey = [r.uid, match.partner.uid].sort().join('_');
    if (seenPairs.has(pairKey)) continue;
    seenPairs.add(pairKey);
    const leftRoom = r.slotIndex < match.partner.slotIndex ? r : match.partner;
    const borderCol = leftRoom.slotIndex + ROOMS[leftRoom.roomId].width;
    mergeBadges.push({
      key: pairKey,
      room: leftRoom,
      floorIndex: leftRoom.floorIndex,
      borderCol,
    });
  }

  const gridHeightPx = totalFloors * FLOOR_HEIGHT_PX + (totalFloors - 1) * GRID_GAP_PX;
  // Total tower height (rooftop + extra floor btn + grid + lobby + sidewalk + events bar) for Fit All wrapper
  const approxTowerHeightPx = gridHeightPx + 455;

  return (
    <div
      ref={scrollRef}
      className={`relative flex-1 overflow-y-auto no-scrollbar bg-gradient-to-b ${hotel.skyGradient}`}
    >
      {/* Background Art Image */}
      {ART_ASSETS_READY && !bgFailed && (
        <img
          src={assetUrl(hotel.assetFile)}
          alt={hotel.name}
          onError={() => setBgFailed(true)}
          className="fixed inset-0 max-w-[460px] mx-auto w-full h-full object-cover opacity-85 pointer-events-none"
        />
      )}

      {/* Move Mode Banner */}
      {movingRoom && (
        <div className="sticky top-2 z-30 mx-3 flex items-center justify-between bg-[#FEF08A] cartoon-border rounded-2xl px-3.5 py-2">
          <span className="font-display font-bold text-xs text-[#2D1E1A]">
            Tap an empty slot to move {ROOMS[movingRoom.roomId].shortName}
          </span>
          <button
            type="button"
            onClick={onCancelMove}
            className="bg-[#EF4444] text-white cartoon-border-sm rounded-xl px-2.5 py-1 font-display font-bold text-xs cursor-pointer"
          >
            Cancel
          </button>
        </div>
      )}

      {/* 3-Wide / 4-Wide Fit/Pan Toggle Bar (clears LeftDock & respects safe-area) */}
      {isUnlocked && isWideTower && !movingRoom && (
        <div
          data-testid="tower-fit-pan-bar"
          className="sticky top-2 z-30 pl-[62px] pr-2.5 pt-1 pointer-events-none flex justify-end"
        >
          <div className="pointer-events-auto inline-flex items-center gap-1.5 bg-[#FFF8EB]/95 cartoon-border-sm rounded-2xl px-2 py-1 shadow-md">
            {!fitMode && (
              <span className="inline-flex items-center gap-1 text-[10px] font-black text-[#6B4F44] pl-1">
                <MoveHorizontal className="w-3.5 h-3.5 text-[#F97316]" />
                Pan ({columns}W)
              </span>
            )}
            <button
              type="button"
              onClick={() => setFitMode((v) => !v)}
              data-testid="btn-toggle-tower-fit"
              aria-label={fitMode ? 'Switch to close-up pan view' : 'Zoom out to fit full tower'}
              className={`min-h-[44px] min-w-[44px] px-3 rounded-xl font-display font-bold text-xs flex items-center gap-1.5 cartoon-btn cursor-pointer ${
                fitMode
                  ? 'bg-[#38BDF8] text-[#2D1E1A]'
                  : 'bg-[#FDE047] text-[#2D1E1A]'
              }`}
            >
              {fitMode ? (
                <>
                  <Maximize2 className="w-4 h-4 stroke-[2.5]" />
                  Zoom / Pan
                </>
              ) : (
                <>
                  <Minimize2 className="w-4 h-4 stroke-[2.5]" />
                  Fit All
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Locked Hotel View */}
      {!isUnlocked ? (
        <div className="relative z-10 flex flex-col items-center justify-center min-h-full px-5 py-10">
          <div className="w-full max-w-[330px] bg-[#FFF8EB] cartoon-panel rounded-3xl p-5 text-center">
            <div className="mx-auto w-16 h-16 rounded-2xl bg-[#FEF08A] cartoon-border flex items-center justify-center mb-3">
              <Lock className="w-8 h-8 text-[#2D1E1A] stroke-[2.5]" />
            </div>
            <h2 className="font-display font-bold text-2xl text-[#2D1E1A]">{hotel.name}</h2>
            <p className="text-xs font-bold text-[#6B4F44] mt-1">{hotel.tagline}</p>
            <div className="mt-2 inline-flex items-center gap-1.5 bg-[#E0F2FE] border-2 border-[#2D1E1A] rounded-full px-3 py-0.5 text-[10.5px] font-black text-[#0369A1]">
              {hotel.columns} Columns Wide • {hotel.floors} Base Floors
            </div>

            <div className="mt-4 space-y-2 text-left">
              <div className="flex items-center justify-between bg-[#FEF3C7] cartoon-border-sm rounded-xl px-3 py-2 text-xs font-extrabold">
                <span>Unlock Fee</span>
                <span className={state.cash >= hotel.unlockCost ? 'text-[#15803D]' : 'text-[#DC2626]'}>
                  ${hotel.unlockCost.toLocaleString()}
                </span>
              </div>
              <div className="flex items-center justify-between bg-[#FEF3C7] cartoon-border-sm rounded-xl px-3 py-2 text-xs font-extrabold">
                <span className="flex items-center gap-1">
                  <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#2D1E1A]" />
                  VIPs Discovered
                </span>
                <span
                  className={
                    state.discoveredVips.length >= hotel.unlockVipsRequired
                      ? 'text-[#15803D]'
                      : 'text-[#DC2626]'
                  }
                >
                  {state.discoveredVips.length} / {hotel.unlockVipsRequired}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onUnlockHotel(hotelId)}
              disabled={!canAffordUnlock}
              data-testid={`btn-unlock-${hotelId}`}
              className={`mt-4 w-full min-h-[48px] py-3 rounded-2xl font-display font-bold text-sm cartoon-btn cursor-pointer ${
                canAffordUnlock
                  ? 'bg-[#22C55E] text-white'
                  : 'bg-[#E5E7EB] text-[#6B7280] opacity-75 cursor-not-allowed'
              }`}
            >
              {canAffordUnlock
                ? `UNLOCK ${hotel.shortName.toUpperCase()}!`
                : 'MEET REQUIREMENTS TO UNLOCK'}
            </button>
          </div>
        </div>
      ) : (
        /* Unlocked Vertical Tower + Ground-Floor Lobby + Orthographic Foreground Sidewalk */
        <div
          ref={panRef}
          data-tower-pan={isWideTower && !fitMode ? 'true' : undefined}
          onTouchStart={(e) => {
            if (isWideTower && !fitMode) {
              e.stopPropagation();
            }
          }}
          onTouchEnd={(e) => {
            if (isWideTower && !fitMode) {
              e.stopPropagation();
            }
          }}
          className={`relative z-10 min-h-full flex flex-col justify-end pb-3 ${
            isWideTower ? 'pt-14' : 'pt-3'
          } ${
            isWideTower && !fitMode
              ? 'overflow-x-auto touch-pan-x touch-pan-y pl-[62px] pr-3 items-start'
              : 'pl-[62px] pr-2.5 items-center overflow-x-hidden'
          }`}
        >
          {/* Scale Wrapper (active only when Fit All is toggled on 3W/4W towers) */}
          <div
            style={
              isWideTower && fitMode
                ? {
                    width: `${Math.round(wideTowerInnerWidthPx * fitScale)}px`,
                    height: `${Math.round(approxTowerHeightPx * fitScale)}px`,
                    position: 'relative',
                  }
                : isWideTower
                  ? { width: `${wideTowerInnerWidthPx}px` }
                  : { width: '100%', maxWidth: '366px' }
            }
            className={`flex flex-col shrink-0 ${
              isWideTower && fitMode ? 'items-start overflow-visible' : 'items-center'
            }`}
          >
            <div
              style={
                isWideTower && fitMode
                  ? {
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: `${wideTowerInnerWidthPx}px`,
                      transform: `scale(${fitScale})`,
                      transformOrigin: 'top left',
                    }
                  : { width: '100%' }
              }
              className="flex flex-col items-center"
            >
              {/* Rooftop Sign */}
              <div className="mb-1.5 flex items-center gap-1.5 bg-[#2D1E1A] text-[#FDE047] rounded-t-2xl border-[3px] border-[#2D1E1A] px-4 py-1.5 shadow-md">
                <Sparkles className="w-4 h-4 fill-[#FDE047]" />
                <span className="font-display font-bold text-xs tracking-wider uppercase">
                  {hotel.name}
                </span>
                <Sparkles className="w-4 h-4 fill-[#FDE047]" />
              </div>

              {/* Building Facade Frame */}
              <div
                data-testid={`hotel-facade-${hotelId}`}
                data-columns={columns}
                className="relative z-10 w-full bg-[#5C3D31]/90 cartoon-panel rounded-t-2xl rounded-b-xl p-2 pb-5 space-y-2"
              >
                {/* + Build Extra Floor Gold Bar Expansion */}
                {nextExtraFloorCost !== null ? (
                  <button
                    type="button"
                    onClick={() => onBuyExtraFloor(hotelId)}
                    disabled={!canAffordExtraFloor}
                    data-testid={`btn-buy-extra-floor-${hotelId}`}
                    className={`w-full min-h-[46px] rounded-xl cartoon-btn px-3 py-2 flex items-center justify-between gap-2 cursor-pointer ${
                      canAffordExtraFloor
                        ? 'bg-gradient-to-r from-[#FEF08A] via-[#FACC15] to-[#F59E0B] text-[#2D1E1A]'
                        : 'bg-[#FFF8EB]/85 text-[#6B4F44] opacity-80 cursor-not-allowed'
                    }`}
                  >
                    <span className="flex items-center gap-1.5 font-display font-bold text-xs">
                      <ArrowUpCircle className="w-4 h-4 stroke-[2.5] shrink-0" />
                      + Build Extra Floor ({currentExtraFloors}/{maxExtra})
                    </span>
                    <span className="inline-flex items-center gap-1 bg-[#2D1E1A] text-[#FDE047] rounded-full px-2.5 py-0.5 font-display font-bold text-[11px] shrink-0">
                      {nextExtraFloorCost} Gold
                    </span>
                  </button>
                ) : (
                  <div className="w-full rounded-xl bg-[#2D1E1A]/85 text-[#FDE047] border-2 border-[#2D1E1A] px-3 py-1.5 text-center font-display font-bold text-[11px]">
                    ★ MAX TOWER HEIGHT ({totalFloors} FLOORS) ★
                  </div>
                )}

                {/* Generalized Variable-Width & Multi-Floor CSS Grid */}
                <div className="relative bg-[#3E2723]/75 rounded-xl p-1.5 border-2 border-[#2D1E1A]">
                  {/* Floor Number Badges along left edge */}
                  {Array.from({ length: totalFloors }, (_, idx) => {
                    const floorIndex = totalFloors - 1 - idx;
                    const topPx = 6 + idx * (FLOOR_HEIGHT_PX + GRID_GAP_PX) + FLOOR_HEIGHT_PX / 2;
                    return (
                      <span
                        key={`fl-${floorIndex}`}
                        style={{ top: `${topPx}px` }}
                        className="pointer-events-none absolute -left-2.5 -translate-y-1/2 z-20 w-5 h-5 rounded-full bg-[#FDE047] border-2 border-[#2D1E1A] font-display font-bold text-[10px] flex items-center justify-center text-[#2D1E1A]"
                      >
                        {floorIndex + 1}
                      </span>
                    );
                  })}

                  <div
                    className="relative grid"
                    style={{
                      gridTemplateColumns: isWideTower
                        ? `repeat(${columns}, ${WIDE_COL_WIDTH_PX}px)`
                        : `repeat(${columns}, minmax(0, 1fr))`,
                      gridTemplateRows: `repeat(${totalFloors}, ${FLOOR_HEIGHT_PX}px)`,
                      gap: `${GRID_GAP_PX}px`,
                    }}
                  >
                    {/* Placed Rooms (1x1, 2x1, or 1x2) */}
                    {hotelRooms.map((room) => {
                      const def = ROOMS[room.roomId];
                      if (!def) return null;
                      const topOccupiedFloor = room.floorIndex + def.height - 1;
                      const gridRowStart = totalFloors - topOccupiedFloor;
                      const gridColumnStart = room.slotIndex + 1;
                      return (
                        <RoomSlotCard
                          key={room.uid}
                          state={state}
                          room={room}
                          floorIndex={room.floorIndex}
                          slotIndex={room.slotIndex}
                          gridStyle={{
                            gridRow: `${gridRowStart} / span ${def.height}`,
                            gridColumn: `${gridColumnStart} / span ${def.width}`,
                          }}
                          moveModeActive={!!movingRoom}
                          canPlaceHere={false}
                          onTapEmpty={onTapEmptySlot}
                          onAdvanceRoom={onAdvanceRoom}
                          onCollectRent={onCollectRent}
                          onInspectRoom={onInspectRoom}
                          onZoomRoom={onZoomRoom}
                          onTapVip={onTapVip}
                          onTapBurglar={onTapBurglar}
                          onTapRoomFire={onTapRoomFire}
                        />
                      );
                    })}

                    {/* Empty Grid Slots */}
                    {emptyCells.map(({ floorIndex, colIndex }) => {
                      const gridRowStart = totalFloors - floorIndex;
                      const gridColumnStart = colIndex + 1;
                      const canPlaceHere = movingRoom
                        ? resolvePlacementOrigin(
                            state,
                            hotelId,
                            floorIndex,
                            colIndex,
                            movingRoom.roomId,
                            movingRoom.uid
                          ) !== null
                        : true;
                      return (
                        <RoomSlotCard
                          key={`empty-${floorIndex}-${colIndex}`}
                          state={state}
                          room={null}
                          floorIndex={floorIndex}
                          slotIndex={colIndex}
                          gridStyle={{
                            gridRow: `${gridRowStart} / span 1`,
                            gridColumn: `${gridColumnStart} / span 1`,
                          }}
                          moveModeActive={!!movingRoom}
                          canPlaceHere={canPlaceHere}
                          onTapEmpty={onTapEmptySlot}
                          onAdvanceRoom={onAdvanceRoom}
                          onCollectRent={onCollectRent}
                          onInspectRoom={onInspectRoom}
                          onZoomRoom={onZoomRoom}
                          onTapVip={onTapVip}
                          onTapBurglar={onTapBurglar}
                          onTapRoomFire={onTapRoomFire}
                        />
                      );
                    })}
                  </div>

                  {/* Shared-Border Merge Sparkle Indicators for Adjacent ★3 Combos */}
                  {mergeBadges.map((b) => {
                    const rowIdx = totalFloors - 1 - b.floorIndex;
                    const topPx = 6 + rowIdx * (FLOOR_HEIGHT_PX + GRID_GAP_PX) + FLOOR_HEIGHT_PX / 2;
                    const leftPct = (b.borderCol / columns) * 100;
                    return (
                      <button
                        key={b.key}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onInspectRoom(b.room);
                        }}
                        data-testid={`merge-sparkle-${b.room.uid}`}
                        aria-label="Merge adjacent 3-star rooms"
                        style={{ top: `${topPx}px`, left: `${leftPct}%` }}
                        className="absolute -translate-x-1/2 -translate-y-1/2 z-30 min-w-[44px] min-h-[44px] flex items-center justify-center cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-0.5 bg-gradient-to-b from-[#FEF08A] to-[#F59E0B] text-[#2D1E1A] border-2 border-[#2D1E1A] rounded-full px-2 py-0.5 font-display font-black text-[9.5px] shadow-[0_2px_8px_rgba(250,204,21,0.9)] animate-bounce">
                          <Sparkles className="w-3 h-3 fill-[#FFF8EB]" />
                          MERGE
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Real Ground-Floor Lobby Room with Front Desk & Bellhop */}
                <div
                  data-testid={`hotel-lobby-${hotelId}`}
                  className="relative h-[122px] rounded-xl border-[3px] border-[#2D1E1A] overflow-hidden shadow-inner"
                  style={{ backgroundColor: hotel.lobbyColor }}
                >
                  {/* Lobby Interior Backdrop */}
                  <img
                    src={assetUrl(hotel.lobbyAssetFile)}
                    alt={`${hotel.name} Lobby`}
                    className="absolute inset-0 w-full h-full object-cover"
                  />

                  {/* Hotel-Matched Cartoon Bellhop Patrolling Lobby */}
                  <div className="pointer-events-none absolute bottom-[16px] z-10 animate-guest-wander-a">
                    <AnimatedCharacter
                      src={assetUrl(hotel.bellhopAssetFile)}
                      alt={`${hotel.shortName} Bellhop`}
                      mode="walk"
                      heightPx={62}
                      testId="lobby-bellhop"
                    />
                  </div>

                  {/* Guest Checking In at Lobby */}
                  {openHotelRooms.length > 0 && (
                    <div className="pointer-events-none absolute right-[24%] bottom-[14px] z-10">
                      <AnimatedCharacter
                        src={assetUrl(
                          GUEST_SPRITE_FILES[openHotelRooms.length % GUEST_SPRITE_FILES.length]
                        )}
                        alt="Lobby guest"
                        mode="idle"
                        facing="left"
                        heightPx={54}
                        phaseDelaySec={-0.9}
                      />
                    </div>
                  )}

                  {/* Lobby Header Badge */}
                  <div className="relative z-20 flex items-center justify-between px-2 pt-1.5">
                    <span className="bg-[#FFF8EB]/95 border-2 border-[#2D1E1A] rounded-md px-2 py-0.5 font-display font-bold text-[10px] text-[#2D1E1A] leading-none">
                      GRAND LOBBY • {openHotelRooms.length} Open Rooms
                    </span>
                  </div>
                </div>
              </div>

              {/* Orthographic Foreground Street & Sidewalk Layered Slightly In Front of Lobby Base */}
              <StreetSidewalk
                state={state}
                hotelId={hotelId}
                fullWidth={isWideTower}
                onOpenStreetEvents={onOpenStreetEvents}
                onRecruitCameo={onRecruitCameo}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
