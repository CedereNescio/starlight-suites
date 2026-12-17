import React from 'react';
import { ArrowLeft, Star, ArrowUpCircle, Sparkles, DollarSign } from 'lucide-react';
import { GameState, RoomInstance } from '../game/types';
import {
  ROOMS,
  VIPS,
  WALKING_GUEST_SPRITE_FILES,
  assetUrl,
  getUpgradeCost,
  getVipActiveAssetFile,
} from '../game/data';
import { getRecruitedCameosForRoom, getRoomRentPayout } from '../game/store';
import { useGuestTurnover } from '../game/guestTurnover';
import { AnimatedCharacter } from './AnimatedCharacter';
import { RoomDecorOverlay } from './RoomDecorOverlay';

interface RoomZoomModalProps {
  state: GameState;
  room: RoomInstance;
  onCollectRent: (room: RoomInstance, e: React.MouseEvent) => void;
  onUpgrade: () => void;
  onClose: () => void;
}

function getDeterministicGuestSprites(uid: string, cycleCount: number): [string, string] {
  let hash = 0;
  for (let i = 0; i < uid.length; i++) {
    hash = (hash * 31 + uid.charCodeAt(i)) >>> 0;
  }
  const idx1 = (hash + cycleCount * 2) % WALKING_GUEST_SPRITE_FILES.length;
  const idx2 = (idx1 + 3) % WALKING_GUEST_SPRITE_FILES.length;
  return [WALKING_GUEST_SPRITE_FILES[idx1], WALKING_GUEST_SPRITE_FILES[idx2]];
}

export const RoomZoomModal: React.FC<RoomZoomModalProps> = ({
  state,
  room,
  onCollectRent,
  onUpgrade,
  onClose,
}) => {
  const def = ROOMS[room.roomId];
  const payout = getRoomRentPayout(state, room);
  const recruitedCameos = getRecruitedCameosForRoom(state, room.roomId);
  const upgradeCost = getUpgradeCost(room.roomId, room.star);
  const canAffordUpgrade =
    !!upgradeCost &&
    state.cash >= upgradeCost.cash &&
    state.goldBars >= upgradeCost.goldBars;
  const hasVip = state.activeVip?.roomUid === room.uid;
  const vipDef = hasVip && state.activeVip ? VIPS[state.activeVip.vipId] : null;
  const vipAssetFile = vipDef
    ? getVipActiveAssetFile(vipDef.id, state.equippedVipAlts)
    : null;
  const turnover = useGuestTurnover();
  const roomTurnover = turnover.rooms[room.uid] ?? { phase: 'in_room', cycleCount: 0 };
  const [guestA, guestB] = getDeterministicGuestSprites(room.uid, roomTurnover.cycleCount);
  const guestAnimMode =
    roomTurnover.phase === 'checking_out'
      ? 'checkout'
      : roomTurnover.phase === 'checking_in'
        ? 'checkin'
        : 'walk';

  return (
    <div
      className="absolute inset-0 z-50 flex flex-col bg-[#1B1210]/90 backdrop-blur-[3px] px-3 safe-modal-inset justify-center items-center"
      data-testid="room-zoom-modal"
    >
      <div className="w-full max-w-[390px] max-h-full bg-[#FFF8EB] cartoon-panel rounded-3xl overflow-hidden animate-pop-in flex flex-col">
        {/* Top Bar with Back to Tower */}
        <div className="flex items-center justify-between gap-2 px-3 py-2.5 bg-[#FDE68A] border-b-[3px] border-[#2D1E1A]">
          <button
            type="button"
            onClick={onClose}
            data-testid="btn-back-to-tower"
            className="min-h-[44px] px-3 rounded-xl bg-[#FFF8EB] cartoon-btn flex items-center gap-1.5 font-display font-bold text-xs text-[#2D1E1A] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 stroke-[3]" />
            Back to Tower
          </button>

          <div className="flex items-center gap-1 bg-[#2D1E1A] rounded-full px-2.5 py-1">
            {[1, 2, 3].map((s) => (
              <Star
                key={s}
                className={`w-3.5 h-3.5 ${
                  s <= room.star ? 'fill-[#FACC15] text-[#FACC15]' : 'text-white/30'
                }`}
              />
            ))}
          </div>
        </div>

        {/* 3-Layer 2.5D Close-Up Room Diorama */}
        <div
          className="relative w-full h-[230px] overflow-hidden border-b-[3px] border-[#2D1E1A]"
          style={{ backgroundColor: def.accentBg }}
          data-testid="room-zoom-diorama"
        >
          {/* Layer 1: Room Interior Backdrop */}
          <img
            src={assetUrl(def.assetFile)}
            alt={def.name}
            className="absolute inset-0 w-full h-full object-cover"
          />

          {/* Layer 2: Walkable Depth Lane (Animated Guests & VIPs behind foreground props) */}
          <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden gpu-layer">
            <div
              key={`zga-${roomTurnover.cycleCount}`}
              className={`absolute bottom-[20px] ${
                roomTurnover.phase === 'in_room' ? 'animate-guest-wander-a' : 'left-[38%]'
              }`}
            >
              <AnimatedCharacter
                src={assetUrl(guestA)}
                alt="Hotel guest"
                mode={guestAnimMode}
                heightPx={90}
                phaseDelaySec={-0.1}
              />
            </div>
            {(def.width === 2 || def.height === 2) && (
              <div
                key={`zgb-${roomTurnover.cycleCount}`}
                className={`absolute bottom-[18px] ${
                  roomTurnover.phase === 'in_room' ? 'animate-guest-wander-b' : 'left-[62%]'
                }`}
              >
                <AnimatedCharacter
                  src={assetUrl(guestB)}
                  alt="Hotel guest"
                  mode={guestAnimMode}
                  facing="right"
                  heightPx={86}
                  phaseDelaySec={-0.35}
                />
              </div>
            )}
            {vipDef && vipAssetFile && (
              <div className="absolute bottom-[18px] left-1/2 -translate-x-1/2">
                <AnimatedCharacter
                  src={assetUrl(vipAssetFile)}
                  alt={vipDef.name}
                  mode="idle"
                  heightPx={108}
                />
              </div>
            )}
            {/* Permanently Recruited Cameo Regulars (behind foreground furniture!) */}
            {recruitedCameos.map((cameo, idx) => (
              <div
                key={cameo.id}
                data-testid={`zoom-cameo-${cameo.id}`}
                className={`absolute bottom-[18px] ${
                  idx === 0 ? 'animate-guest-wander-b' : 'animate-guest-wander-a'
                }`}
                style={{ animationDelay: `${-2 - idx * 4}s` }}
              >
                <AnimatedCharacter
                  src={assetUrl(cameo.assetFile)}
                  alt={cameo.name}
                  mode="walk"
                  facing="right"
                  heightPx={cameo.isPet ? 84 : 94}
                  phaseDelaySec={-0.2 * idx}
                />
              </div>
            ))}
          </div>

          {/* Layer 3: Transparent Foreground Furniture/Prop Cutout Strip (characters pass behind!) */}
          <img
            src={assetUrl(def.foregroundAssetFile)}
            alt=""
            aria-hidden="true"
            data-testid="room-zoom-fg-layer"
            className="pointer-events-none absolute inset-x-0 bottom-0 z-20 w-full h-[78px] object-cover object-bottom"
          />

          {/* Layer 4: Room Decor Trim Overlay */}
          <RoomDecorOverlay decor={room.decor} zoom />

          {/* Floor & Room Title Pill */}
          <div className="absolute top-2.5 left-2.5 z-30 bg-[#FFF8EB]/95 border-2 border-[#2D1E1A] rounded-xl px-2.5 py-1 shadow-sm">
            <div className="font-display font-bold text-xs text-[#2D1E1A] leading-tight">
              {def.name}
            </div>
            <div className="text-[10px] font-extrabold text-[#6B4F44]">
              Floor {room.floorIndex + 1} • 2.5D Live View
            </div>
          </div>
        </div>

        {/* Live Stats & Quick Actions */}
        <div className="p-3.5 space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {def.tags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 bg-[#FEF3C7] cartoon-border-sm rounded-full px-2.5 py-0.5 text-[10.5px] font-black text-[#78350F]"
              >
                <Sparkles className="w-3 h-3" />
                {tag}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2 bg-[#FEF3C7]/75 cartoon-border-sm rounded-2xl p-2.5 text-center">
            <div>
              <div className="text-[10px] font-black text-[#6B4F44] uppercase">Rent Payout</div>
              <div className="font-display font-bold text-lg text-[#15803D]">${payout}</div>
            </div>
            <div>
              <div className="text-[10px] font-black text-[#6B4F44] uppercase">Cycle Time</div>
              <div className="font-display font-bold text-lg text-[#2D1E1A]">
                {def.rentCycleSec}s
              </div>
            </div>
          </div>

          {room.rentReady && (
            <button
              type="button"
              onClick={(e) => onCollectRent(room, e)}
              className="w-full min-h-[46px] rounded-2xl bg-[#22C55E] text-white font-display font-bold text-sm cartoon-btn flex items-center justify-center gap-1.5 cursor-pointer animate-cash-bounce"
            >
              <DollarSign className="w-5 h-5 stroke-[3]" />
              COLLECT ${payout} RENT!
            </button>
          )}

          {upgradeCost ? (
            <button
              type="button"
              onClick={onUpgrade}
              disabled={!canAffordUpgrade}
              className={`w-full min-h-[46px] rounded-2xl font-display font-bold text-xs flex items-center justify-center gap-2 cartoon-btn cursor-pointer ${
                canAffordUpgrade
                  ? 'bg-[#22C55E] text-white'
                  : 'bg-[#E5E7EB] text-[#6B7280] opacity-75 cursor-not-allowed'
              }`}
            >
              <ArrowUpCircle className="w-4 h-4 stroke-[2.5]" />
              Upgrade to ★{room.star + 1} (${upgradeCost.cash.toLocaleString()}
              {upgradeCost.goldBars > 0 ? ` + ${upgradeCost.goldBars} Gold` : ''})
            </button>
          ) : (
            <div className="w-full py-2.5 rounded-2xl bg-[#FEF08A] cartoon-border-sm text-center font-display font-bold text-xs text-[#78350F]">
              ★ MAX LEVEL (★3) ★
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
