import React, { useState } from 'react';
import {
  Hammer,
  Paintbrush,
  Sparkles,
  Star,
  Plus,
  Move,
  DollarSign,
  ShieldAlert,
  Flame,
} from 'lucide-react';
import { GameState, RoomInstance } from '../game/types';
import {
  ROOMS,
  VIPS,
  WALKING_GUEST_SPRITE_FILES,
  assetUrl,
  getVipActiveAssetFile,
} from '../game/data';
import { ART_ASSETS_READY } from '../game/artConfig';
import { getRecruitedCameosForRoom, getRoomRentPayout, isPowerSurgeActive } from '../game/store';
import { useGuestTurnover } from '../game/guestTurnover';
import { AnimatedCharacter } from './AnimatedCharacter';
import { RoomDecorOverlay } from './RoomDecorOverlay';

function pickRoomGuestFile(uid: string, cycleCount: number, offset = 0): string {
  let hash = 0;
  for (let i = 0; i < uid.length; i++) {
    hash = (hash * 31 + uid.charCodeAt(i)) >>> 0;
  }
  return WALKING_GUEST_SPRITE_FILES[
    (hash + cycleCount * 2 + offset) % WALKING_GUEST_SPRITE_FILES.length
  ];
}

interface RoomSlotCardProps {
  state: GameState;
  room: RoomInstance | null;
  floorIndex: number;
  slotIndex: number;
  gridStyle?: React.CSSProperties;
  moveModeActive: boolean;
  canPlaceHere: boolean;
  onTapEmpty: (floorIndex: number, slotIndex: number) => void;
  onAdvanceRoom: (room: RoomInstance, e: React.MouseEvent) => void;
  onCollectRent: (room: RoomInstance, e: React.MouseEvent) => void;
  onInspectRoom: (room: RoomInstance) => void;
  onZoomRoom?: (room: RoomInstance) => void;
  onTapVip?: (room: RoomInstance, e: React.MouseEvent) => void;
  onTapBurglar?: (room: RoomInstance, e: React.MouseEvent) => void;
  onTapRoomFire?: (room: RoomInstance, e: React.MouseEvent) => void;
}

export const RoomSlotCard: React.FC<RoomSlotCardProps> = ({
  state,
  room,
  floorIndex,
  slotIndex,
  gridStyle,
  moveModeActive,
  canPlaceHere,
  onTapEmpty,
  onAdvanceRoom,
  onCollectRent,
  onInspectRoom,
  onZoomRoom,
  onTapVip,
  onTapBurglar,
  onTapRoomFire,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const turnover = useGuestTurnover();

  // Empty slot
  if (!room) {
    return (
      <button
        type="button"
        onClick={() => onTapEmpty(floorIndex, slotIndex)}
        disabled={moveModeActive && !canPlaceHere}
        data-testid={`empty-slot-${floorIndex}-${slotIndex}`}
        style={gridStyle}
        className={`relative flex flex-col items-center justify-center h-full min-h-[112px] rounded-xl border-[3px] border-dashed transition-all cursor-pointer ${
          moveModeActive && canPlaceHere
            ? 'bg-[#BBF7D0]/90 border-[#15803D] animate-pulse'
            : 'bg-[#FFF8EB]/75 border-[#2D1E1A]/45 hover:bg-[#FFF8EB]/95 hover:border-[#2D1E1A]'
        }`}
      >
        <div className="flex items-center justify-center w-10 h-10 rounded-full bg-[#FDE68A] border-2 border-[#2D1E1A] shadow-[0_2px_0_#2D1E1A]">
          {moveModeActive ? (
            <Move className="w-5 h-5 text-[#2D1E1A] stroke-[2.5]" />
          ) : (
            <Plus className="w-5 h-5 text-[#2D1E1A] stroke-[3]" />
          )}
        </div>
        <span className="font-display font-bold text-xs text-[#2D1E1A] mt-1">
          {moveModeActive ? 'Place Here' : 'Empty Slot'}
        </span>
      </button>
    );
  }

  const def = ROOMS[room.roomId];
  const isTall = def.height === 2;
  const isWide = def.width === 2;
  const powerOut = !isPowerSurgeActive(state) && state.power <= 0;
  const payout = getRoomRentPayout(state, room);
  const hasVip = state.activeVip?.roomUid === room.uid;
  const vipDef = hasVip && state.activeVip ? VIPS[state.activeVip.vipId] : null;
  const vipAssetFile = vipDef
    ? getVipActiveAssetFile(vipDef.id, state.equippedVipAlts)
    : null;
  const hasBurglar = state.activeBurglar?.roomUid === room.uid;
  const fireTaps = room.fireTapsRemaining ?? 0;
  const hasFire = fireTaps > 0;
  const roomTurnover = turnover.rooms[room.uid] ?? { phase: 'in_room', cycleCount: 0 };

  const handleCardClick = (e: React.MouseEvent) => {
    if (moveModeActive) return;
    if (hasFire && onTapRoomFire) {
      onTapRoomFire(room, e);
      return;
    }
    if (hasBurglar && onTapBurglar) {
      onTapBurglar(room, e);
      return;
    }
    if (hasVip && onTapVip) {
      onTapVip(room, e);
      return;
    }
    if (room.state === 'framing' || room.state === 'unpainted' || room.state === 'ready_to_open') {
      onAdvanceRoom(room, e);
      return;
    }
    if (room.state === 'open') {
      if (room.rentReady) {
        onCollectRent(room, e);
      } else {
        onInspectRoom(room);
      }
    }
  };

  const progressPct = Math.round(room.progress * 100);
  const ringRadius = 14;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset = ringCirc * (1 - room.progress);
  const guestFileA = pickRoomGuestFile(room.uid, roomTurnover.cycleCount, 0);
  const guestFileB = pickRoomGuestFile(room.uid, roomTurnover.cycleCount, 3);
  const guestAnimMode =
    roomTurnover.phase === 'checking_out'
      ? 'checkout'
      : roomTurnover.phase === 'checking_in'
        ? 'checkin'
        : 'walk';

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={handleCardClick}
      onDoubleClick={(e) => {
        if (room.state === 'open' && !moveModeActive && !hasFire && !hasBurglar && onZoomRoom) {
          e.stopPropagation();
          onZoomRoom(room);
        }
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleCardClick(e as unknown as React.MouseEvent);
        }
      }}
      data-testid={`room-card-${room.roomId}-${room.floorIndex}-${room.slotIndex}`}
      data-guest-cycle={roomTurnover.cycleCount}
      data-guest-phase={roomTurnover.phase}
      style={{ backgroundColor: def.accentBg, ...gridStyle }}
      className="relative h-full min-h-[112px] rounded-xl cartoon-border overflow-hidden select-none cursor-pointer transition-transform active:scale-[0.98]"
    >
      {/* Layer 1: Room Art Backdrop */}
      {ART_ASSETS_READY && !imgFailed ? (
        <img
          src={assetUrl(def.assetFile)}
          alt={def.name}
          onError={() => setImgFailed(true)}
          className={`absolute inset-0 w-full h-full object-cover transition-all ${
            room.state === 'framing' || room.state === 'building'
              ? 'opacity-25 grayscale'
              : room.state === 'unpainted' || room.state === 'painting'
                ? 'opacity-55 saturate-50'
                : powerOut
                  ? 'brightness-50'
                  : ''
          }`}
        />
      ) : (
        <div
          className={`absolute inset-0 flex flex-col items-center justify-center p-2 transition-all ${
            powerOut && room.state === 'open' ? 'brightness-50' : ''
          }`}
          style={{
            background: `linear-gradient(180deg, ${def.accentBg} 0%, #FFF8EB 100%)`,
          }}
        >
          <span className="text-3xl drop-shadow-sm select-none">{def.emoji}</span>
        </div>
      )}

      {/* Layer 2: 2.5D Walkable Guest Lane (strolling civilian guests + permanent recruited cameos) */}
      {room.state === 'open' && !powerOut && !hasFire && !hasBurglar && (
        <div className="pointer-events-none absolute inset-0 z-[5] overflow-hidden gpu-layer">
          <div
            key={`ga-${roomTurnover.cycleCount}`}
            className={`absolute bottom-[8px] ${
              roomTurnover.phase === 'in_room' ? 'animate-guest-wander-a' : 'left-[40%]'
            }`}
          >
            <AnimatedCharacter
              src={assetUrl(guestFileA)}
              alt=""
              mode={guestAnimMode}
              heightPx={isTall ? 56 : 50}
              phaseDelaySec={-0.15}
            />
          </div>
          {(isWide || isTall) && (
            <div
              key={`gb-${roomTurnover.cycleCount}`}
              className={`absolute bottom-[8px] ${
                roomTurnover.phase === 'in_room' ? 'animate-guest-wander-b' : 'left-[62%]'
              }`}
            >
              <AnimatedCharacter
                src={assetUrl(guestFileB)}
                alt=""
                mode={guestAnimMode}
                facing="right"
                heightPx={isTall ? 52 : 48}
                phaseDelaySec={-0.35}
              />
            </div>
          )}
          {/* Permanently Recruited Cameo Regulars (unaffected by rent-cycle guest turnover) */}
          {getRecruitedCameosForRoom(state, room.roomId).map((cameo, idx) => (
            <div
              key={cameo.id}
              data-testid={`room-cameo-${cameo.id}`}
              className={`absolute bottom-[8px] ${
                idx === 0 ? 'animate-guest-wander-b' : 'animate-guest-wander-a'
              }`}
              style={{ animationDelay: `${-2.5 - idx * 4}s` }}
            >
              <AnimatedCharacter
                src={assetUrl(cameo.assetFile)}
                alt={cameo.name}
                mode="walk"
                facing="right"
                heightPx={cameo.isPet ? 46 : 52}
                phaseDelaySec={-0.25 * idx}
              />
            </div>
          ))}
        </div>
      )}

      {/* Layer 3: Transparent Foreground Furniture/Prop Cutout Strip (characters pass behind!) */}
      {room.state === 'open' && ART_ASSETS_READY && (
        <img
          src={assetUrl(def.foregroundAssetFile)}
          alt=""
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 bottom-0 z-[8] w-full ${
            isTall ? 'h-[48px]' : 'h-[40px]'
          } object-cover object-bottom ${powerOut ? 'brightness-50' : ''}`}
        />
      )}

      {/* Layer 4: Gold Room Customization Visual Trim & Lighting */}
      {room.state === 'open' && !powerOut && <RoomDecorOverlay decor={room.decor} />}

      {/* Power Out Dimmer */}
      {powerOut && room.state === 'open' && (
        <div className="absolute inset-0 z-10 bg-[#1B1210]/45 pointer-events-none flex items-center justify-center">
          <span className="bg-[#EF4444] text-white text-[10px] font-black px-2 py-0.5 rounded-full border-2 border-[#2D1E1A]">
            NO POWER
          </span>
        </div>
      )}

      {/* Top Row: Room Name & Stars */}
      <div className="relative z-10 flex items-center justify-between gap-1 px-1.5 pt-1">
        <span
          className={`border-2 border-[#2D1E1A] rounded-md px-1.5 py-0.5 font-display font-bold text-[9.5px] leading-none truncate max-w-[74%] ${
            def.isCombo
              ? 'bg-gradient-to-r from-[#FEF08A] to-[#FBBF24] text-[#2D1E1A]'
              : 'bg-[#FFF8EB]/95 text-[#2D1E1A]'
          }`}
        >
          {def.isCombo ? `✨ ${def.shortName}` : def.shortName}
        </span>

        {room.state === 'open' && (
          <div className="flex items-center gap-0.5 bg-[#2D1E1A]/90 rounded-md px-1 py-0.5 shrink-0">
            {Array.from({ length: room.star }).map((_, i) => (
              <Star key={i} className="w-2.5 h-2.5 fill-[#FACC15] text-[#FACC15]" />
            ))}
          </div>
        )}
      </div>

      {/* Construction States Overlay */}
      {room.state === 'framing' && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#92400E]/45 backdrop-blur-[1px]">
          <div className="flex items-center gap-1 bg-[#F97316] text-white cartoon-btn rounded-full px-3 py-1.5 font-display font-bold text-xs">
            <Hammer className="w-4 h-4 stroke-[2.5]" />
            BUILD
          </div>
        </div>
      )}

      {room.state === 'building' && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#78350F]/55 px-3">
          <div className="font-display font-bold text-xs text-white text-stroke-sm mb-1.5">
            Building... {progressPct}%
          </div>
          <div className="w-full max-w-[110px] h-3 bg-[#2D1E1A] rounded-full p-0.5">
            <div
              className="h-full bg-[#FB923C] rounded-full transition-all duration-100"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      )}

      {room.state === 'unpainted' && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#E5E7EB]/65 backdrop-blur-[1px]">
          <div className="flex items-center gap-1 bg-[#38BDF8] text-[#2D1E1A] cartoon-btn rounded-full px-3 py-1.5 font-display font-bold text-xs">
            <Paintbrush className="w-4 h-4 stroke-[2.5]" />
            PAINT
          </div>
        </div>
      )}

      {room.state === 'painting' && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#0284C7]/45 px-3">
          <div className="font-display font-bold text-xs text-white text-stroke-sm mb-1.5">
            Painting... {progressPct}%
          </div>
          <div className="w-full max-w-[110px] h-3 bg-[#2D1E1A] rounded-full p-0.5">
            <div
              className="h-full bg-[#38BDF8] rounded-full transition-all duration-100"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      )}

      {room.state === 'ready_to_open' && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#FDE047]/45">
          <div className="flex items-center gap-1 bg-[#22C55E] text-white cartoon-btn rounded-full px-3.5 py-1.5 font-display font-bold text-xs animate-cash-bounce">
            <Sparkles className="w-4 h-4 stroke-[2.5]" />
            OPEN!
          </div>
        </div>
      )}

      {/* Open Room: Rent Progress Ring or Bouncing Cash Icon */}
      {room.state === 'open' && !hasVip && !hasBurglar && !hasFire && (
        <>
          {room.rentReady ? (
            <div
              className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none"
              data-testid={`rent-ready-${room.roomId}`}
            >
              <div className="flex items-center gap-0.5 bg-[#22C55E] text-white cartoon-border-sm rounded-full px-3 py-1.5 animate-cash-bounce">
                <DollarSign className="w-4 h-4 stroke-[3]" />
                <span className="font-display font-bold text-xs">{payout}</span>
              </div>
            </div>
          ) : (
            <div className="absolute bottom-1.5 right-1.5 z-10 flex items-center justify-center w-9 h-9 rounded-full bg-[#FFF8EB]/90 border-2 border-[#2D1E1A]">
              <svg className="w-8 h-8 -rotate-90" viewBox="0 0 36 36">
                <circle
                  cx="18"
                  cy="18"
                  r={ringRadius}
                  fill="none"
                  stroke="#E5E7EB"
                  strokeWidth="4"
                />
                <circle
                  cx="18"
                  cy="18"
                  r={ringRadius}
                  fill="none"
                  stroke={powerOut ? '#EF4444' : '#22C55E'}
                  strokeWidth="4"
                  strokeDasharray={ringCirc}
                  strokeDashoffset={ringOffset}
                  strokeLinecap="round"
                />
              </svg>
              <span className="absolute font-display font-bold text-[8.5px] text-[#2D1E1A]">
                ${payout}
              </span>
            </div>
          )}
        </>
      )}

      {/* Room Fire Overlay (Chance Card Event) */}
      {hasFire && (
        <div
          className="absolute inset-0 z-25 flex flex-col items-center justify-center bg-gradient-to-t from-[#EA580C]/70 via-[#78350F]/45 to-[#1F2937]/40 animate-pulse"
          data-testid="room-fire-overlay"
        >
          <div className="flex items-center gap-1 animate-gentle-bob">
            <Flame className="w-8 h-8 text-[#EF4444] fill-[#FDE047] stroke-[2.5] drop-shadow-[0_2px_0_#2D1E1A]" />
            <Flame className="w-6 h-6 text-[#F97316] fill-[#FEF08A] stroke-[2.5] -ml-3" />
          </div>
          <span className="mt-1 bg-[#EF4444] text-white border-2 border-[#2D1E1A] rounded-full px-2.5 py-0.5 font-display font-bold text-[10px] leading-none shadow-sm">
            TAP x{fireTaps} TO PUT OUT!
          </span>
        </div>
      )}

      {/* VIP Inside Room (persists until tapped, renders Deluxe Outfit if equipped!) */}
      {vipDef && vipAssetFile && (
        <div
          className="absolute inset-0 z-20 flex items-end justify-center pb-1 bg-[#FDE047]/20"
          data-testid={`vip-in-room-${vipDef.id}`}
        >
          <div className="relative flex flex-col items-center">
            {ART_ASSETS_READY ? (
              <AnimatedCharacter
                src={assetUrl(vipAssetFile)}
                alt={vipDef.name}
                mode="idle"
                heightPx={isTall ? 92 : 78}
              />
            ) : (
              <div
                className="w-12 h-12 rounded-full cartoon-border-sm flex items-center justify-center text-2xl"
                style={{ backgroundColor: vipDef.accentColor }}
              >
                {vipDef.emoji}
              </div>
            )}
            <span className="bg-[#FDE047] text-[#2D1E1A] border-2 border-[#2D1E1A] rounded-full px-2 py-0.5 font-display font-bold text-[10px] leading-none -mt-1 shadow-sm">
              TAP VIP! ★
            </span>
          </div>
        </div>
      )}

      {/* Burglar Inside Room */}
      {hasBurglar && (
        <div
          className="absolute inset-0 z-25 flex items-end justify-center pb-1 bg-[#EF4444]/30 animate-pulse"
          data-testid="burglar-in-room"
        >
          <div className="relative flex flex-col items-center animate-gentle-bob">
            {ART_ASSETS_READY ? (
              <img
                src={assetUrl('npc-burglar.png')}
                alt="Sticky-Fingers Sal"
                className="h-[82px] w-auto object-contain drop-shadow-[0_3px_0_rgba(45,30,26,0.8)]"
              />
            ) : (
              <div className="w-12 h-12 rounded-full bg-[#1F2937] cartoon-border-sm flex items-center justify-center text-2xl">
                🥷
              </div>
            )}
            <span className="flex items-center gap-0.5 bg-[#EF4444] text-white border-2 border-[#2D1E1A] rounded-full px-2 py-0.5 font-display font-bold text-[10px] leading-none -mt-1">
              <ShieldAlert className="w-3 h-3" />
              CATCH!
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
