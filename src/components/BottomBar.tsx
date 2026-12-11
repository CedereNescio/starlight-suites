import React from 'react';
import { ChevronLeft, ChevronRight, Hammer, Coins } from 'lucide-react';
import { GameState } from '../game/types';
import { HOTELS } from '../game/data';
import { getOpenRooms, getReadyRentRooms } from '../game/store';

interface BottomBarProps {
  state: GameState;
  onPrevProperty: () => void;
  onNextProperty: () => void;
  onOpenBuildMenu: () => void;
  onCollectAll: () => void;
}

export const BottomBar: React.FC<BottomBarProps> = ({
  state,
  onPrevProperty,
  onNextProperty,
  onOpenBuildMenu,
  onCollectAll,
}) => {
  const openRoomsCount = getOpenRooms(state).length;
  const readyRoomsCount = getReadyRentRooms(state).length;
  const canCollectAll = openRoomsCount >= 4;

  const title =
    state.activeView === 'power_co'
      ? 'POWER CO. STATION'
      : HOTELS[state.activeView].name.toUpperCase();

  const isUnlockedHotel =
    state.activeView !== 'power_co' && state.unlockedHotels[state.activeView];

  return (
    <footer className="relative z-30 flex items-center justify-between gap-2 px-2.5 pt-2.5 safe-pb-bar bg-[#FFF8EB] border-t-[3px] border-[#2D1E1A] gpu-layer">
      {/* Property Switcher Controls */}
      <div className="flex items-center gap-1.5 flex-1 min-w-0">
        <button
          type="button"
          onClick={onPrevProperty}
          aria-label="Previous property"
          data-testid="btn-prev-property"
          className="flex items-center justify-center w-11 h-11 shrink-0 rounded-xl bg-[#FDE68A] cartoon-btn cursor-pointer"
        >
          <ChevronLeft className="w-6 h-6 text-[#2D1E1A] stroke-[3]" />
        </button>

        <div className="flex-1 min-w-0 bg-[#2D1E1A] text-[#FFF8EB] rounded-xl px-2.5 py-2 text-center border-2 border-[#2D1E1A] shadow-inner">
          <div className="font-display font-bold text-xs tracking-wide truncate">
            {title}
          </div>
          <div className="flex items-center justify-center gap-1.5 mt-1">
            {(['power_co', 'sunset_inn', 'grand_palace'] as const).map((id) => (
              <span
                key={id}
                className={`h-1.5 rounded-full transition-all ${
                  state.activeView === id ? 'w-4 bg-[#FACC15]' : 'w-1.5 bg-white/40'
                }`}
              />
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={onNextProperty}
          aria-label="Next property"
          data-testid="btn-next-property"
          className="flex items-center justify-center w-11 h-11 shrink-0 rounded-xl bg-[#FDE68A] cartoon-btn cursor-pointer"
        >
          <ChevronRight className="w-6 h-6 text-[#2D1E1A] stroke-[3]" />
        </button>
      </div>

      {/* Collect All Button (unlocks at 4+ open rooms) */}
      {canCollectAll && (
        <button
          type="button"
          onClick={onCollectAll}
          disabled={readyRoomsCount === 0}
          aria-label="Collect all rent"
          data-testid="btn-collect-all"
          className={`relative flex items-center justify-center w-12 h-12 shrink-0 rounded-2xl cartoon-btn cursor-pointer ${
            readyRoomsCount > 0
              ? 'bg-[#22C55E] text-white animate-cash-bounce'
              : 'bg-[#D1D5DB] text-[#6B7280] opacity-70 cursor-not-allowed'
          }`}
        >
          <Coins className="w-6 h-6 stroke-[2.5]" />
          {readyRoomsCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-[#FDE047] border-2 border-[#2D1E1A] text-[#2D1E1A] text-[10px] font-black flex items-center justify-center">
              {readyRoomsCount}
            </span>
          )}
        </button>
      )}

      {/* Hammer Build Button */}
      <button
        type="button"
        onClick={onOpenBuildMenu}
        disabled={!isUnlockedHotel}
        aria-label="Open Build Menu"
        data-testid="btn-build-menu"
        className={`flex items-center justify-center w-12 h-12 shrink-0 rounded-2xl cartoon-btn cursor-pointer ${
          isUnlockedHotel
            ? 'bg-gradient-to-b from-[#F97316] to-[#EA580C] text-white'
            : 'bg-[#D1D5DB] text-[#6B7280] opacity-60 cursor-not-allowed'
        }`}
      >
        <Hammer className="w-6 h-6 stroke-[2.5]" />
      </button>
    </footer>
  );
};
