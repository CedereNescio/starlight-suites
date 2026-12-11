import React from 'react';
import { Star, Zap, Flame } from 'lucide-react';
import { GameState } from '../game/types';
import { VIP_LIST } from '../game/data';
import { isPowerSurgeActive, isRushBoostActive } from '../game/store';
import { formatCountdown } from './TopHud';

interface LeftDockProps {
  state: GameState;
  hasNotification: boolean;
  onOpenGuestbook: () => void;
  onOpenPowerCo: () => void;
  onOpenChanceCard: () => void;
}

export const LeftDock: React.FC<LeftDockProps> = ({
  state,
  hasNotification,
  onOpenGuestbook,
  onOpenPowerCo,
  onOpenChanceCard,
}) => {
  const surgeActive = isPowerSurgeActive(state);
  const rushActive = isRushBoostActive(state);
  const powerLow = !surgeActive && state.power < 40;

  return (
    <div className="absolute left-1.5 safe-top-dock z-20 flex flex-col gap-2 pointer-events-auto">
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
          {state.discoveredVips.length}/{VIP_LIST.length}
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
          surgeActive
            ? 'bg-gradient-to-b from-[#FEF08A] to-[#38BDF8]'
            : state.activeView === 'power_co'
              ? 'bg-[#38BDF8]'
              : powerLow
                ? 'bg-[#F97316] animate-pulse'
                : 'bg-[#FDE047]'
        }`}
      >
        <Zap className="w-5 h-5 fill-white text-[#2D1E1A] stroke-[2.5]" />
        <span className="font-display font-bold text-[9px] text-[#2D1E1A] leading-none mt-0.5">
          {surgeActive ? 'SURGE' : 'POWER'}
        </span>
      </button>

      {/* Dr. Monu-Pli Chance Card Button (appears when ready) */}
      {state.chanceCardReady && (
        <button
          type="button"
          onClick={onOpenChanceCard}
          aria-label="Open Dr. Monu-Pli Chance Card"
          data-testid="btn-chance-card"
          className="relative flex flex-col items-center justify-center w-[48px] h-[52px] rounded-2xl bg-gradient-to-b from-[#FEF08A] via-[#FACC15] to-[#F59E0B] cartoon-btn cursor-pointer animate-cash-bounce"
        >
          <span className="font-display font-black text-2xl text-[#9F1239] leading-none">?</span>
          <span className="font-display font-bold text-[8.5px] text-[#2D1E1A] leading-none mt-0.5">
            CHANCE
          </span>
          <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-[#EF4444] border-2 border-[#2D1E1A] animate-ping" />
          <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-[#EF4444] border-2 border-[#2D1E1A]" />
        </button>
      )}

      {/* 2x Rush Boost Timer Pill */}
      {rushActive && (
        <div
          data-testid="rush-boost-badge"
          className="flex flex-col items-center justify-center w-[48px] py-1.5 rounded-2xl bg-gradient-to-b from-[#38BDF8] to-[#0284C7] text-white cartoon-border-sm"
        >
          <Flame className="w-4 h-4 fill-[#FDE047] text-[#2D1E1A]" />
          <span className="font-display font-bold text-[10px] leading-none">2x</span>
          <span className="font-display font-bold text-[9px] leading-none mt-0.5 tabular-nums">
            {formatCountdown(state.rushBoostUntil)}
          </span>
        </div>
      )}
    </div>
  );
};
