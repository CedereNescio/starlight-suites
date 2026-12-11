import React from 'react';
import { Settings, Zap, Star, Check } from 'lucide-react';
import { GameState } from '../game/types';
import { ROOM_LIST } from '../game/data';
import { getUniqueOpenRoomTypes, isPowerSurgeActive } from '../game/store';

interface TopHudProps {
  state: GameState;
  savedFlash: boolean;
  onOpenPowerCo: () => void;
  onOpenSettings: () => void;
}

export function formatCash(amount: number): string {
  if (amount >= 1_000_000) return `$${(amount / 1_000_000).toFixed(1)}M`;
  if (amount >= 10_000) return `$${(amount / 1_000).toFixed(1)}K`;
  return `$${Math.floor(amount).toLocaleString()}`;
}

export function formatCountdown(targetMs: number): string {
  const remainingSec = Math.max(0, Math.ceil((targetMs - Date.now()) / 1000));
  const mins = Math.floor(remainingSec / 60);
  const secs = remainingSec % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export const TopHud: React.FC<TopHudProps> = ({
  state,
  savedFlash,
  onOpenPowerCo,
  onOpenSettings,
}) => {
  const uniqueCount = getUniqueOpenRoomTypes(state).size;
  const surgeActive = isPowerSurgeActive(state);
  const powerLow = !surgeActive && state.power < 40;
  const powerOut = !surgeActive && state.power <= 0;

  return (
    <header className="relative z-30 flex items-center justify-between gap-1.5 px-2 safe-pt-hud pb-2 bg-[#FFF8EB] border-b-[3px] border-[#2D1E1A] shadow-[0_3px_0_rgba(45,30,26,0.2)] gpu-layer">
      {/* Cash Counter */}
      <div
        className="flex items-center gap-1 bg-[#DCFCE7] cartoon-border-sm rounded-full px-2 py-1 min-w-[78px]"
        data-testid="hud-cash"
      >
        <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[#22C55E] border-2 border-[#2D1E1A] text-white text-xs font-black leading-none shrink-0">
          $
        </span>
        <span className="font-display font-bold text-sm text-[#14532D] tracking-tight truncate">
          {formatCash(state.cash)}
        </span>
      </div>

      {/* Center Variety / Level Badge */}
      <div
        className="flex items-center gap-1 bg-[#FEF3C7] cartoon-border-sm rounded-full px-2 py-1 shrink-0"
        title="Unique room types built (Variety Bonus)"
      >
        <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#2D1E1A] stroke-[2.5]" />
        <span className="font-display font-bold text-xs text-[#2D1E1A]">
          {uniqueCount}/{ROOM_LIST.length}
        </span>
      </div>

      {/* Gold Bars Counter */}
      <div
        className="flex items-center gap-1 bg-[#FEF08A] cartoon-border-sm rounded-full px-2 py-1 shrink-0"
        data-testid="hud-gold"
      >
        <span className="inline-block w-3.5 h-3 rounded-xs bg-gradient-to-b from-[#FDE047] to-[#D97706] border-2 border-[#2D1E1A]" />
        <span className="font-display font-bold text-sm text-[#78350F]">{state.goldBars}</span>
      </div>

      {/* Power Pill (Glowing Golden-Electric during Power Surge) */}
      <button
        type="button"
        onClick={onOpenPowerCo}
        aria-label="Power Meter"
        data-testid="hud-power"
        className={`flex items-center gap-1 cartoon-border-sm rounded-full px-2 min-h-[44px] -my-1.5 transition-all cursor-pointer shrink-0 ${
          surgeActive
            ? 'bg-gradient-to-r from-[#FEF08A] via-[#FACC15] to-[#38BDF8] shadow-[0_0_12px_rgba(250,204,21,0.85)]'
            : powerOut
              ? 'bg-[#FCA5A5] animate-pulse'
              : powerLow
                ? 'bg-[#FED7AA]'
                : 'bg-[#E0F2FE]'
        }`}
      >
        <Zap
          className={`w-4 h-4 stroke-[2.5] ${
            surgeActive
              ? 'fill-white text-[#2D1E1A] animate-pulse'
              : powerOut
                ? 'fill-[#DC2626] text-[#2D1E1A]'
                : powerLow
                  ? 'fill-[#F97316] text-[#2D1E1A]'
                  : 'fill-[#FACC15] text-[#2D1E1A]'
          }`}
        />
        <span className="font-display font-bold text-xs text-[#2D1E1A] tabular-nums">
          {surgeActive ? formatCountdown(state.powerSurgeUntil) : `${Math.round(state.power)}%`}
        </span>
      </button>

      {/* Settings & Save Button */}
      <button
        type="button"
        onClick={onOpenSettings}
        aria-label="Open Settings and Save"
        data-testid="btn-settings"
        className="flex items-center justify-center w-11 h-11 -my-1.5 rounded-xl bg-[#FDE68A] cartoon-border-sm cursor-pointer active:translate-y-0.5 shrink-0"
      >
        <Settings className="w-5 h-5 text-[#2D1E1A] stroke-[2.5]" />
      </button>

      {/* Subtle "Saved ✓" Indicator */}
      <div
        data-testid="saved-indicator"
        className={`pointer-events-none absolute -bottom-6 right-2.5 flex items-center gap-1 bg-[#14532D]/90 text-[#DCFCE7] border-2 border-[#2D1E1A] rounded-full px-2 py-0.5 text-[10px] font-extrabold transition-opacity duration-300 ${
          savedFlash ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <Check className="w-3 h-3 stroke-[3]" />
        Saved
      </div>
    </header>
  );
};
