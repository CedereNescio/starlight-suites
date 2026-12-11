import React from 'react';
import { X, Star, ArrowUpCircle, Move, Trash2, Sparkles, ZoomIn } from 'lucide-react';
import { GameState, RoomInstance } from '../game/types';
import { ROOMS, getUpgradeCost, assetUrl } from '../game/data';
import { ART_ASSETS_READY } from '../game/artConfig';
import { getRecruitedCameosForRoom, getRoomRentPayout } from '../game/store';

interface RoomInspectorModalProps {
  state: GameState;
  room: RoomInstance;
  onUpgrade: () => void;
  onZoomIn: () => void;
  onStartMove: () => void;
  onDemolish: () => void;
  onClose: () => void;
}

export const RoomInspectorModal: React.FC<RoomInspectorModalProps> = ({
  state,
  room,
  onUpgrade,
  onZoomIn,
  onStartMove,
  onDemolish,
  onClose,
}) => {
  const def = ROOMS[room.roomId];
  const currentPayout = getRoomRentPayout(state, room);
  const recruitedCameos = getRecruitedCameosForRoom(state, room.roomId);
  const upgradeCost = getUpgradeCost(room.roomId, room.star);
  const canAffordUpgrade =
    !!upgradeCost &&
    state.cash >= upgradeCost.cash &&
    state.goldBars >= upgradeCost.goldBars;

  const refund = Math.round(def.cost * 0.5);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-[#1B1210]/65 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[360px] bg-[#FFF8EB] cartoon-panel rounded-3xl overflow-hidden animate-pop-in"
        onClick={(e) => e.stopPropagation()}
        data-testid="modal-room-inspector"
      >
        {/* Preview Banner */}
        <div
          className="relative h-28 flex items-center justify-center border-b-[3px] border-[#2D1E1A]"
          style={{ backgroundColor: def.accentBg }}
        >
          {ART_ASSETS_READY ? (
            <img
              src={assetUrl(def.assetFile)}
              alt={def.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="text-5xl">{def.emoji}</span>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close room inspector"
            className="absolute top-2.5 right-2.5 flex items-center justify-center w-11 h-11 rounded-xl bg-[#FFF8EB] cartoon-border-sm cursor-pointer"
          >
            <X className="w-5 h-5 text-[#2D1E1A] stroke-[3]" />
          </button>
          <div className="absolute bottom-2 left-3 flex items-center gap-1 bg-[#2D1E1A] rounded-full px-2.5 py-1">
            {[1, 2, 3].map((s) => (
              <Star
                key={s}
                className={`w-4 h-4 ${
                  s <= room.star
                    ? 'fill-[#FACC15] text-[#FACC15]'
                    : 'text-white/30'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Details */}
        <div className="p-4">
          <h3 className="font-display font-bold text-xl text-[#2D1E1A]">{def.name}</h3>
          <p className="text-xs font-bold text-[#6B4F44] mt-0.5">{def.description}</p>

          <div className="flex flex-wrap gap-1.5 mt-2.5">
            {def.tags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 bg-[#FEF3C7] cartoon-border-sm rounded-full px-2.5 py-0.5 text-[11px] font-black text-[#78350F]"
              >
                <Sparkles className="w-3 h-3" />
                {tag}
              </span>
            ))}
          </div>

          {recruitedCameos.length > 0 && (
            <div
              className="mt-2.5 flex flex-wrap gap-1.5"
              data-testid="inspector-cameo-badges"
            >
              {recruitedCameos.map((cameo) => (
                <div
                  key={cameo.id}
                  className="inline-flex items-center gap-1.5 bg-[#DCFCE7] cartoon-border-sm rounded-full pl-1 pr-2.5 py-0.5"
                >
                  <img
                    src={assetUrl(cameo.assetFile)}
                    alt={cameo.name}
                    className="w-6 h-6 rounded-full bg-white border border-[#2D1E1A] object-contain"
                  />
                  <span className="text-[10.5px] font-black text-[#14532D]">
                    {cameo.name} (+{cameo.rentBonusPct}% Rent)
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="mt-3 grid grid-cols-2 gap-2 bg-[#FEF3C7]/70 cartoon-border-sm rounded-2xl p-2.5 text-center">
            <div>
              <div className="text-[10px] font-black text-[#6B4F44] uppercase">Rent Payout</div>
              <div className="font-display font-bold text-lg text-[#15803D]">
                ${currentPayout}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-black text-[#6B4F44] uppercase">Cycle Time</div>
              <div className="font-display font-bold text-lg text-[#2D1E1A]">
                {def.rentCycleSec}s
              </div>
            </div>
          </div>

          {/* Upgrade Action */}
          {upgradeCost ? (
            <button
              type="button"
              onClick={onUpgrade}
              disabled={!canAffordUpgrade}
              data-testid="btn-upgrade-room"
              className={`mt-4 w-full py-3 rounded-2xl font-display font-bold text-sm flex items-center justify-center gap-2 cartoon-btn cursor-pointer ${
                canAffordUpgrade
                  ? 'bg-[#22C55E] text-white'
                  : 'bg-[#E5E7EB] text-[#6B7280] opacity-75 cursor-not-allowed'
              }`}
            >
              <ArrowUpCircle className="w-5 h-5 stroke-[2.5]" />
              <span>
                Upgrade to ★{room.star + 1} (${upgradeCost.cash}
                {upgradeCost.goldBars > 0 ? ` + ${upgradeCost.goldBars} Gold` : ''})
              </span>
            </button>
          ) : (
            <div className="mt-4 w-full py-2.5 rounded-2xl bg-[#FEF08A] cartoon-border-sm text-center font-display font-bold text-sm text-[#78350F]">
              ★ MAX LEVEL (★3) ★
            </div>
          )}

          {/* Zoom Into 2.5D Room Diorama */}
          <button
            type="button"
            onClick={onZoomIn}
            data-testid="btn-zoom-room"
            className="mt-2.5 w-full min-h-[44px] py-2.5 rounded-xl bg-[#FEF08A] text-[#2D1E1A] font-display font-bold text-xs flex items-center justify-center gap-1.5 cartoon-btn cursor-pointer"
          >
            <ZoomIn className="w-4 h-4 stroke-[2.5]" />
            Zoom Into Room (2.5D View)
          </button>

          {/* Move & Demolish */}
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onStartMove}
              className="py-2.5 rounded-xl bg-[#38BDF8] text-[#2D1E1A] font-display font-bold text-xs flex items-center justify-center gap-1.5 cartoon-btn cursor-pointer"
            >
              <Move className="w-4 h-4 stroke-[2.5]" />
              Move Room
            </button>
            <button
              type="button"
              onClick={onDemolish}
              className="py-2.5 rounded-xl bg-[#FCA5A5] text-[#7F1D1D] font-display font-bold text-xs flex items-center justify-center gap-1.5 cartoon-btn cursor-pointer"
            >
              <Trash2 className="w-4 h-4 stroke-[2.5]" />
              Demolish (+${refund})
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
