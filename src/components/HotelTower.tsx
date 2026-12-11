import React, { useEffect, useRef, useState } from 'react';
import { Lock, Star, Sparkles, ArrowUpCircle } from 'lucide-react';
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
import { getHotelFloorCount, isFloorEmpty, isSlotOccupied } from '../game/store';
import { RoomSlotCard } from './RoomSlotCard';
import { StreetSidewalk } from './StreetSidewalk';
import { AnimatedCharacter } from './AnimatedCharacter';

interface HotelTowerProps {
  state: GameState;
  hotelId: HotelId;
  movingRoomUid: string | null;
  onTapEmptySlot: (floorIndex: number, slotIndex: 0 | 1) => void;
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
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const hotel = HOTELS[hotelId];
  const isUnlocked = state.unlockedHotels[hotelId];
  const hotelRooms = state.rooms.filter((r) => r.hotelId === hotelId);
  const openHotelRooms = hotelRooms.filter((r) => r.state === 'open');
  const movingRoom = movingRoomUid
    ? state.rooms.find((r) => r.uid === movingRoomUid) ?? null
    : null;

  useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [hotelId, isUnlocked]);

  const totalFloors = getHotelFloorCount(state, hotelId);
  const currentExtraFloors = state.extraFloors?.[hotelId] ?? 0;
  const nextExtraFloorCost = getExtraFloorCost(currentExtraFloors);
  const canAffordExtraFloor =
    nextExtraFloorCost !== null && state.goldBars >= nextExtraFloorCost;
  const floorsTopDown = Array.from({ length: totalFloors }, (_, i) => totalFloors - 1 - i);

  const canAffordUnlock =
    state.cash >= hotel.unlockCost && state.discoveredVips.length >= hotel.unlockVipsRequired;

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

      {/* Locked Hotel View (Grand Boulevard Palace) */}
      {!isUnlocked ? (
        <div className="relative z-10 flex flex-col items-center justify-center min-h-full px-5 py-10">
          <div className="w-full max-w-[330px] bg-[#FFF8EB] cartoon-panel rounded-3xl p-5 text-center">
            <div className="mx-auto w-16 h-16 rounded-2xl bg-[#FEF08A] cartoon-border flex items-center justify-center mb-3">
              <Lock className="w-8 h-8 text-[#2D1E1A] stroke-[2.5]" />
            </div>
            <h2 className="font-display font-bold text-2xl text-[#2D1E1A]">{hotel.name}</h2>
            <p className="text-xs font-bold text-[#6B4F44] mt-1">
              Luxury {hotel.floors}-floor tower with prime skyline views!
            </p>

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
              data-testid="btn-unlock-grand-palace"
              className={`mt-4 w-full py-3 rounded-2xl font-display font-bold text-sm cartoon-btn cursor-pointer ${
                canAffordUnlock
                  ? 'bg-[#22C55E] text-white'
                  : 'bg-[#E5E7EB] text-[#6B7280] opacity-75 cursor-not-allowed'
              }`}
            >
              {canAffordUnlock ? 'UNLOCK GRAND PALACE!' : 'MEET REQUIREMENTS TO UNLOCK'}
            </button>
          </div>
        </div>
      ) : (
        /* Unlocked Vertical Tower + Ground-Floor Lobby + Orthographic Foreground Sidewalk */
        <div className="relative z-10 flex flex-col items-center pl-[62px] pr-2.5 pt-4 pb-3 min-h-full justify-end">
          {/* Rooftop Sign */}
          <div className="mb-1.5 flex items-center gap-1.5 bg-[#2D1E1A] text-[#FDE047] rounded-t-2xl border-[3px] border-[#2D1E1A] px-4 py-1.5 shadow-md">
            <Sparkles className="w-4 h-4 fill-[#FDE047]" />
            <span className="font-display font-bold text-xs tracking-wider uppercase">
              {hotel.name}
            </span>
            <Sparkles className="w-4 h-4 fill-[#FDE047]" />
          </div>

          {/* Building Facade Frame */}
          <div className="relative z-10 w-full max-w-[366px] bg-[#5C3D31]/90 cartoon-panel rounded-t-2xl rounded-b-xl p-2 pb-5 space-y-2">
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
                  + Build Extra Floor ({currentExtraFloors}/{MAX_EXTRA_FLOORS})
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

            {/* Clean Unobstructed Floors Stack */}
            <div className="space-y-2">
              {floorsTopDown.map((floorIndex) => {
                const roomsOnFloor = hotelRooms.filter((r) => r.floorIndex === floorIndex);
                const attraction = roomsOnFloor.find((r) => ROOMS[r.roomId].kind === 'attraction');
                const leftRoom = roomsOnFloor.find((r) => r.slotIndex === 0) ?? null;
                const rightRoom = roomsOnFloor.find((r) => r.slotIndex === 1) ?? null;

                const movingIsAttraction =
                  movingRoom ? ROOMS[movingRoom.roomId].kind === 'attraction' : false;

                return (
                  <div
                    key={floorIndex}
                    className="relative bg-[#3E2723]/75 rounded-xl p-1.5 border-2 border-[#2D1E1A]"
                  >
                    {/* Floor Number Badge */}
                    <span className="absolute -left-2 top-1/2 -translate-y-1/2 z-20 w-5 h-5 rounded-full bg-[#FDE047] border-2 border-[#2D1E1A] font-display font-bold text-[10px] flex items-center justify-center text-[#2D1E1A]">
                      {floorIndex + 1}
                    </span>

                    <div className="grid grid-cols-2 gap-1.5">
                      {attraction ? (
                        <RoomSlotCard
                          state={state}
                          room={attraction}
                          floorIndex={floorIndex}
                          slotIndex={0}
                          isFullWidth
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
                      ) : (
                        <>
                          <RoomSlotCard
                            state={state}
                            room={leftRoom}
                            floorIndex={floorIndex}
                            slotIndex={0}
                            moveModeActive={!!movingRoom}
                            canPlaceHere={
                              movingRoom
                                ? movingIsAttraction
                                  ? isFloorEmpty(state, hotelId, floorIndex, movingRoom.uid)
                                  : !isSlotOccupied(state, hotelId, floorIndex, 0, movingRoom.uid)
                                : true
                            }
                            onTapEmpty={onTapEmptySlot}
                            onAdvanceRoom={onAdvanceRoom}
                            onCollectRent={onCollectRent}
                            onInspectRoom={onInspectRoom}
                            onZoomRoom={onZoomRoom}
                            onTapVip={onTapVip}
                            onTapBurglar={onTapBurglar}
                            onTapRoomFire={onTapRoomFire}
                          />
                          <RoomSlotCard
                            state={state}
                            room={rightRoom}
                            floorIndex={floorIndex}
                            slotIndex={1}
                            moveModeActive={!!movingRoom}
                            canPlaceHere={
                              movingRoom
                                ? movingIsAttraction
                                  ? isFloorEmpty(state, hotelId, floorIndex, movingRoom.uid)
                                  : !isSlotOccupied(state, hotelId, floorIndex, 1, movingRoom.uid)
                                : true
                            }
                            onTapEmpty={onTapEmptySlot}
                            onAdvanceRoom={onAdvanceRoom}
                            onCollectRent={onCollectRent}
                            onInspectRoom={onInspectRoom}
                            onZoomRoom={onZoomRoom}
                            onTapVip={onTapVip}
                            onTapBurglar={onTapBurglar}
                            onTapRoomFire={onTapRoomFire}
                          />
                        </>
                      )}
                    </div>
                  </div>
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
                    src={assetUrl(GUEST_SPRITE_FILES[openHotelRooms.length % GUEST_SPRITE_FILES.length])}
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
            onOpenStreetEvents={onOpenStreetEvents}
            onRecruitCameo={onRecruitCameo}
          />
        </div>
      )}
    </div>
  );
};
