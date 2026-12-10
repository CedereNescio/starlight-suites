import React, { useState } from 'react';
import { Zap, Sparkles, AlertTriangle } from 'lucide-react';
import { GameState } from '../game/types';
import { POWER_SURGE_COST_GOLD } from '../game/data';
import { isPowerSurgeActive } from '../game/store';
import { formatCountdown } from './TopHud';

interface PowerCoViewProps {
  state: GameState;
  onTapDynamo: (e: React.MouseEvent) => void;
  onActivatePowerSurge: () => void;
}

export const PowerCoView: React.FC<PowerCoViewProps> = ({
  state,
  onTapDynamo,
  onActivatePowerSurge,
}) => {
  const [cranking, setCranking] = useState(false);
  const surgeActive = isPowerSurgeActive(state);
  const power = surgeActive ? 100 : Math.round(state.power);
  const isFull = power >= 100;
  const isBoosted = power > 50 || surgeActive;
  const isOut = !surgeActive && power <= 0;
  const canAffordSurge = state.goldBars >= POWER_SURGE_COST_GOLD;

  const handlePress = (e: React.MouseEvent) => {
    setCranking(true);
    onTapDynamo(e);
    setTimeout(() => setCranking(false), 110);
  };

  return (
    <div className="relative flex-1 overflow-y-auto no-scrollbar bg-gradient-to-b from-[#0EA5E9] via-[#38BDF8] to-[#BAE6FD] flex flex-col items-center justify-start pl-[60px] pr-3 py-4">
      <div className="w-full max-w-[320px] bg-[#FFF8EB] cartoon-panel rounded-3xl p-4 flex flex-col items-center text-center">
        {/* Header Badge */}
        <div className="inline-flex items-center gap-1.5 bg-[#FDE047] cartoon-border-sm rounded-full px-3 py-1 font-display font-bold text-xs text-[#2D1E1A]">
          <Zap className="w-4 h-4 fill-[#F97316] text-[#2D1E1A]" />
          POWER CO. STATION
        </div>

        <h2 className="font-display font-bold text-xl text-[#2D1E1A] mt-1.5">City Grid Dynamo</h2>

        {/* Status Pill */}
        <div
          className={`mt-1.5 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-black border-2 border-[#2D1E1A] ${
            surgeActive
              ? 'bg-gradient-to-r from-[#FEF08A] via-[#FACC15] to-[#38BDF8] text-[#2D1E1A]'
              : isOut
                ? 'bg-[#FCA5A5] text-[#7F1D1D]'
                : isBoosted
                  ? 'bg-[#BBF7D0] text-[#14532D]'
                  : 'bg-[#FEF08A] text-[#78350F]'
          }`}
        >
          {surgeActive ? (
            <>
              <Sparkles className="w-3.5 h-3.5" />
              SURGE ACTIVE! 0% Drain & +25% Speed
            </>
          ) : isOut ? (
            <>
              <AlertTriangle className="w-3.5 h-3.5" />
              BLACKOUT! Rent paused until recharged
            </>
          ) : isBoosted ? (
            <>
              <Sparkles className="w-3.5 h-3.5" />
              +20% Rent Speed Boost Active!
            </>
          ) : (
            <span>Normal Speed (Keep above 50% for boost)</span>
          )}
        </div>

        {/* Big Power Gauge */}
        <div className="w-full mt-3.5">
          <div className="flex items-center justify-between text-xs font-black text-[#2D1E1A] mb-1">
            <span>{surgeActive ? 'GOLDEN SURGE' : 'POWER LEVEL'}</span>
            <span data-testid="power-co-percent" className="tabular-nums">
              {surgeActive ? `⚡ ${formatCountdown(state.powerSurgeUntil)}` : `${power}%`}
            </span>
          </div>
          <div
            className={`w-full h-7 bg-[#2D1E1A] rounded-full p-1 transition-shadow ${
              surgeActive ? 'shadow-[0_0_16px_rgba(250,204,21,0.9)]' : ''
            }`}
          >
            <div
              className={`h-full rounded-full transition-all duration-150 ${
                surgeActive
                  ? 'bg-gradient-to-r from-[#FACC15] via-[#FEF08A] to-[#38BDF8] animate-pulse'
                  : power <= 20
                    ? 'bg-[#EF4444]'
                    : power <= 50
                      ? 'bg-[#F59E0B]'
                      : 'bg-gradient-to-r from-[#22C55E] to-[#86EFAC]'
              }`}
              style={{ width: `${power}%` }}
            />
          </div>
          <div className="flex justify-between text-[10px] font-bold text-[#6B4F44] mt-1">
            <span>0% Paused</span>
            <span>50% Boost</span>
            <span>100% Full</span>
          </div>
        </div>

        {/* Gold Bar Power Surge Card */}
        <div className="w-full mt-3.5 bg-gradient-to-br from-[#FEF9C3] to-[#FDE68A] cartoon-border-sm rounded-2xl p-3 text-left">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="font-display font-bold text-sm text-[#2D1E1A] flex items-center gap-1">
                <Zap className="w-4 h-4 fill-[#FACC15] text-[#2D1E1A]" />
                12-Min Power Surge
              </div>
              <div className="text-[11px] font-bold text-[#78350F] leading-tight mt-0.5">
                0% power drain + 25% faster rent across all hotels!
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onActivatePowerSurge}
            disabled={!canAffordSurge}
            data-testid="btn-power-surge"
            className={`mt-2.5 w-full min-h-[44px] rounded-xl font-display font-bold text-xs cartoon-btn flex items-center justify-center gap-1.5 cursor-pointer ${
              canAffordSurge
                ? 'bg-gradient-to-r from-[#FACC15] via-[#F59E0B] to-[#F97316] text-[#2D1E1A]'
                : 'bg-[#E5E7EB] text-[#6B7280] opacity-75 cursor-not-allowed'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            {surgeActive
              ? `EXTEND +12 MIN (${POWER_SURGE_COST_GOLD} Gold)`
              : `ACTIVATE SURGE (${POWER_SURGE_COST_GOLD} Gold)`}
          </button>
        </div>

        {/* Giant Dynamo Lever Button */}
        <button
          type="button"
          onClick={handlePress}
          disabled={isFull}
          data-testid="btn-dynamo-tap"
          className={`mt-4 w-36 h-36 rounded-full cartoon-btn flex flex-col items-center justify-center transition-transform cursor-pointer ${
            cranking ? 'scale-95' : ''
          } ${
            isFull
              ? 'bg-[#D1D5DB] text-[#6B7280] cursor-not-allowed'
              : 'bg-gradient-to-b from-[#FDE047] via-[#FACC15] to-[#F97316] text-[#2D1E1A]'
          }`}
        >
          <Zap
            className={`w-12 h-12 stroke-[2.5] ${
              isFull ? 'text-[#6B7280]' : 'fill-white text-[#2D1E1A]'
            }`}
          />
          <span className="font-display font-bold text-base mt-1 leading-none">
            {isFull ? 'FULL!' : 'TAP LEVER!'}
          </span>
          <span className="text-[10.5px] font-extrabold mt-0.5 opacity-90">
            {isFull ? 'Grid at 100%' : '+12% Power & Cash'}
          </span>
        </button>

        <p className="text-[11px] font-bold text-[#6B4F44] mt-3">
          Rapid-tap the dynamo to recharge for free, or spend Gold Bars for a hands-free Power
          Surge!
        </p>
      </div>
    </div>
  );
};
