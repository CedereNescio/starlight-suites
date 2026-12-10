import React from 'react';
import { Volume2, VolumeX, Zap, Star } from 'lucide-react';
import { GameState } from '../game/types';
import { getUniqueOpenRoomTypes } from '../game/store';

interface TopHudProps {
  state: GameState;
  onOpenPowerCo: () => void;
  onToggleMute: () => void;
}

export function formatCash(amount: number): string {
  if (amount >= 1_000_000) return `$${(amount / 1_000_000).toFixed(1)}M`;
  if (amount >= 10_000) return `$${(amount / 1_000).toFixed(1)}K`;
  return `$${Math.floor(amount).toLocaleString()}`;
}

export const TopHud: React.FC<TopHudProps> = ({ state, onOpenPowerCo, onToggleMute }) => {
  const uniqueCount = getUniqueOpenRoomTypes(state).size;
  const powerLow = state.power < 40;
  const powerOut = state.power <= 0;

  return (
    <header className="relative z-30 flex items-center justify-between gap-1.5 px-2.5 pt-2.5 pb-2 bg-[#FFF8EB]/95 border-b-[3px] border-[#2D1E1A] shadow-[0_3px_0_rgba(45,30,26,0.2)]">
      {/* Cash Counter */}
      <div
        className="flex items-center gap-1 bg-[#DCFCE7] cartoon-border-sm rounded-full px-2.5 py-1 min-w-[82px]"
        data-testid="hud-cash"
      >
        <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[#22C55E] border-2 border-[#2D1E1A] text-white text-xs font-black leading-none">
          $
        </span>
        <span className="font-display font-bold text-sm text-[#14532D] tracking-tight">
          {formatCash(state.cash)}
        </span>
      </div>

      {/* Center Variety / Level Badge */}
      <div
        className="flex items-center gap-1 bg-[#FEF3C7] cartoon-border-sm rounded-full px-2.5 py-1"
        title="Unique room types built (Variety Bonus)"
      >
        <Star className="w-4 h-4 fill-[#F59E0B] text-[#2D1E1A] stroke-[2.5]" />
        <span className="font-display font-bold text-xs text-[#2D1E1A]">
          {uniqueCount}/10
        </span>
      </div>

      {/* Gold Bars Counter */}
      <div
        className="flex items-center gap-1 bg-[#FEF08A] cartoon-border-sm rounded-full px-2 py-1"
        data-testid="hud-gold"
      >
        <span className="inline-block w-4 h-3 rounded-xs bg-gradient-to-b from-[#FDE047] to-[#D97706] border-2 border-[#2D1E1A]" />
        <span className="font-display font-bold text-sm text-[#78350F]">
          {state.goldBars}
        </span>
      </div>

      {/* Power Pill */}
      <button
        type="button"
        onClick={onOpenPowerCo}
        aria-label="Power Meter"
        data-testid="hud-power"
        className={`flex items-center gap-1 cartoon-border-sm rounded-full px-2.5 min-h-[44px] -my-1.5 transition-colors cursor-pointer ${
          powerOut
            ? 'bg-[#FCA5A5] animate-pulse'
            : powerLow
              ? 'bg-[#FED7AA]'
              : 'bg-[#E0F2FE]'
        }`}
      >
        <Zap
          className={`w-4 h-4 stroke-[2.5] ${
            powerOut
              ? 'fill-[#DC2626] text-[#2D1E1A]'
              : powerLow
                ? 'fill-[#F97316] text-[#2D1E1A]'
                : 'fill-[#FACC15] text-[#2D1E1A]'
          }`}
        />
        <span className="font-display font-bold text-xs text-[#2D1E1A]">
          {Math.round(state.power)}%
        </span>
      </button>

      {/* Mute Button */}
      <button
        type="button"
        onClick={onToggleMute}
        aria-label={state.muted ? 'Unmute audio' : 'Mute audio'}
        className="flex items-center justify-center w-11 h-11 -my-1.5 rounded-xl bg-[#FDE68A] cartoon-border-sm cursor-pointer active:translate-y-0.5"
      >
        {state.muted ? (
          <VolumeX className="w-5 h-5 text-[#2D1E1A] stroke-[2.5]" />
        ) : (
          <Volume2 className="w-5 h-5 text-[#2D1E1A] stroke-[2.5]" />
        )}
      </button>
    </header>
  );
};
