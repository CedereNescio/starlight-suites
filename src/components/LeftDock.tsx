import React from 'react';
import { Star, Zap } from 'lucide-react';
import { GameState } from '../game/types';

interface LeftDockProps {
  state: GameState;
  hasNotification: boolean;
  onOpenGuestbook: () => void;
  onOpenPowerCo: () => void;
}

export const LeftDock: React.FC<LeftDockProps> = ({
  state,
  hasNotification,
  onOpenGuestbook,
  onOpenPowerCo,
}) => {
  const powerLow = state.power < 40;

  return (
    <div className="absolute left-1.5 top-[66px] z-20 flex flex-col gap-2 pointer-events-auto">
      {/* Red Star VIP Guestbook Button */}
      <button
        type="button"
        onClick={onOpenGuestbook}
        aria-label="Open VIP Guestbook"
        data-testid="btn-guestbook"
        className="relative flex flex-col items-center justify-center w-[48px] h-[52px] rounded-2xl bg-gradient-to-b from-[#EF4444] to-[#DC2626] cartoon-btn cursor-pointer"
      >
        <Star className="w-5 h-5 fill-[#FDE047] text-[#2D1E1A] stroke-[2.5]" />
        <span className="font-display font-bold text-[10px] text-white leading-none mt-0.5 text-stroke-sm">
          {state.discoveredVips.length}/10
        </span>
        {hasNotification && (
          <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-[#FDE047] border-2 border-[#2D1E1A] animate-bounce" />
        )}
      </button>

      {/* Power Co. Shortcut */}
      <button
        type="button"
        onClick={onOpenPowerCo}
        aria-label="Go to Power Co."
        data-testid="btn-power-shortcut"
        className={`relative flex flex-col items-center justify-center w-[48px] h-[48px] rounded-2xl cartoon-btn cursor-pointer ${
          state.activeView === 'power_co'
            ? 'bg-[#38BDF8]'
            : powerLow
              ? 'bg-[#F97316] animate-pulse'
              : 'bg-[#FDE047]'
        }`}
      >
        <Zap className="w-5 h-5 fill-white text-[#2D1E1A] stroke-[2.5]" />
        <span className="font-display font-bold text-[9px] text-[#2D1E1A] leading-none mt-0.5">
          POWER
        </span>
      </button>
    </div>
  );
};
