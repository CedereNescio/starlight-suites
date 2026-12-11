import React, { useState } from 'react';
import { X, Sparkles, Clock, DollarSign } from 'lucide-react';
import { GameState, HotelId, RoomId, RoomKind } from '../game/types';
import { ATTRACTION_LIST, SUITE_LIST, assetUrl } from '../game/data';
import { ART_ASSETS_READY } from '../game/artConfig';
import { isFloorEmpty } from '../game/store';

interface BuildMenuModalProps {
  state: GameState;
  hotelId: HotelId;
  targetFloor: number;
  targetSlot: 0 | 1;
  onBuild: (roomId: RoomId) => void;
  onClose: () => void;
}

export const BuildMenuModal: React.FC<BuildMenuModalProps> = ({
  state,
  hotelId,
  targetFloor,
  targetSlot,
  onBuild,
  onClose,
}) => {
  const [tab, setTab] = useState<RoomKind>('suite');
  const floorEmpty = isFloorEmpty(state, hotelId, targetFloor);
  const items = tab === 'suite' ? SUITE_LIST : ATTRACTION_LIST;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#1B1210]/65 backdrop-blur-[2px] safe-sheet-pt"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[460px] max-h-full flex flex-col bg-[#FFF8EB] cartoon-panel rounded-t-3xl border-b-0 overflow-hidden animate-pop-in"
        onClick={(e) => e.stopPropagation()}
        data-testid="modal-build-menu"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 pt-4 pb-2 border-b-2 border-[#2D1E1A]/15">
          <div>
            <h2 className="font-display font-bold text-xl text-[#2D1E1A]">Build Menu</h2>
            <p className="text-xs font-bold text-[#6B4F44]">
              Floor {targetFloor + 1} • {tab === 'attraction' ? 'Full Floor' : targetSlot === 0 ? 'Left Slot' : 'Right Slot'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close build menu"
            className="flex items-center justify-center w-11 h-11 rounded-xl bg-[#FCA5A5] cartoon-border-sm cursor-pointer"
          >
            <X className="w-5 h-5 text-[#2D1E1A] stroke-[3]" />
          </button>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-2 gap-2 px-4 py-2.5 bg-[#FEF3C7]/60">
          <button
            type="button"
            onClick={() => setTab('suite')}
            data-testid="tab-suites"
            className={`py-2.5 rounded-xl font-display font-bold text-sm cartoon-border-sm cursor-pointer transition-colors ${
              tab === 'suite'
                ? 'bg-[#F97316] text-white'
                : 'bg-[#FFF8EB] text-[#2D1E1A]'
            }`}
          >
            Suites ({SUITE_LIST.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('attraction')}
            data-testid="tab-attractions"
            className={`py-2.5 rounded-xl font-display font-bold text-sm cartoon-border-sm cursor-pointer transition-colors ${
              tab === 'attraction'
                ? 'bg-[#8B5CF6] text-white'
                : 'bg-[#FFF8EB] text-[#2D1E1A]'
            }`}
          >
            Attractions ({ATTRACTION_LIST.length})
          </button>
        </div>

        {tab === 'attraction' && !floorEmpty && (
          <div className="mx-4 mt-2 bg-[#FEE2E2] border-2 border-[#DC2626] rounded-xl px-3 py-2 text-xs font-extrabold text-[#991B1B]">
            Attractions span a full floor! Pick an empty floor with no suites to build one.
          </div>
        )}

        {/* Room List */}
        <div className="flex-1 overflow-y-auto px-4 pt-3 safe-sheet-pb space-y-2.5">
          {items.map((def) => {
            const canAfford = state.cash >= def.cost;
            const canPlace = def.kind === 'suite' || floorEmpty;
            const disabled = !canAfford || !canPlace;
            const alreadyOwned = state.rooms.some((r) => r.roomId === def.id);

            return (
              <div
                key={def.id}
                className="flex items-center gap-3 bg-white cartoon-border-sm rounded-2xl p-2.5"
              >
                {/* Thumbnail */}
                <div
                  className="relative w-20 h-16 shrink-0 rounded-xl border-2 border-[#2D1E1A] overflow-hidden flex items-center justify-center"
                  style={{ backgroundColor: def.accentBg }}
                >
                  {ART_ASSETS_READY ? (
                    <img
                      src={assetUrl(def.assetFile)}
                      alt={def.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-3xl">{def.emoji}</span>
                  )}
                  {!alreadyOwned && (
                    <span className="absolute top-0.5 left-0.5 bg-[#FDE047] border border-[#2D1E1A] rounded px-1 text-[8px] font-black text-[#2D1E1A]">
                      NEW
                    </span>
                  )}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="font-display font-bold text-[13px] leading-tight text-[#2D1E1A]">
                    {def.name}
                  </div>
                  <div className="flex flex-wrap items-center gap-1 mt-0.5">
                    {def.tags.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-0.5 bg-[#FEF3C7] border border-[#2D1E1A]/40 rounded-full px-1.5 py-0.5 text-[10px] font-extrabold text-[#78350F]"
                      >
                        <Sparkles className="w-2.5 h-2.5" />
                        {tag}
                      </span>
                    ))}
                  </div>
                  <div className="flex items-center gap-2.5 mt-1 text-[11px] font-extrabold text-[#5C4033]">
                    <span className="inline-flex items-center gap-0.5 text-[#15803D]">
                      <DollarSign className="w-3 h-3 stroke-[3]" />
                      {def.baseRent}
                    </span>
                    <span className="inline-flex items-center gap-0.5">
                      <Clock className="w-3 h-3" />
                      {def.rentCycleSec}s
                    </span>
                  </div>
                </div>

                {/* Buy Button */}
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onBuild(def.id)}
                  data-testid={`btn-buy-${def.id}`}
                  className={`shrink-0 min-w-[74px] min-h-[44px] px-2.5 rounded-xl font-display font-bold text-xs cartoon-btn cursor-pointer ${
                    disabled
                      ? 'bg-[#E5E7EB] text-[#6B7280] opacity-70 cursor-not-allowed'
                      : 'bg-[#22C55E] text-white'
                  }`}
                >
                  ${def.cost.toLocaleString()}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
