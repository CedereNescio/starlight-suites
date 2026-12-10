import React, { useState } from 'react';
import { Zap, Sparkles, AlertTriangle } from 'lucide-react';
import { GameState } from '../game/types';

interface PowerCoViewProps {
  state: GameState;
  onTapDynamo: (e: React.MouseEvent) => void;
}

export const PowerCoView: React.FC<PowerCoViewProps> = ({ state, onTapDynamo }) => {
  const [cranking, setCranking] = useState(false);
  const power = Math.round(state.power);
  const isFull = power >= 100;
  const isBoosted = power > 50;
  const isOut = power <= 0;

  const handlePress = (e: React.MouseEvent) => {
    setCranking(true);
    onTapDynamo(e);
    setTimeout(() => setCranking(false), 110);
  };

  return (
    <div className="relative flex-1 overflow-y-auto no-scrollbar bg-gradient-to-b from-[#0EA5E9] via-[#38BDF8] to-[#BAE6FD] flex flex-col items-center justify-center pl-[60px] pr-3 py-5">
      <div className="w-full max-w-[320px] bg-[#FFF8EB] cartoon-panel rounded-3xl p-4 flex flex-col items-center text-center">
        {/* Header Badge */}
        <div className="inline-flex items-center gap-1.5 bg-[#FDE047] cartoon-border-sm rounded-full px-3 py-1 font-display font-bold text-xs text-[#2D1E1A]">
          <Zap className="w-4 h-4 fill-[#F97316] text-[#2D1E1A]" />
          POWER CO. STATION
        </div>

        <h2 className="font-display font-bold text-2xl text-[#2D1E1A] mt-2">
          City Grid Dynamo
        </h2>

        {/* Status Pill */}
        <div
          className={`mt-2 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-black border-2 border-[#2D1E1A] ${
            isOut
              ? 'bg-[#FCA5A5] text-[#7F1D1D]'
              : isBoosted
                ? 'bg-[#BBF7D0] text-[#14532D]'
                : 'bg-[#FEF08A] text-[#78350F]'
          }`}
        >
          {isOut ? (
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
        <div className="w-full mt-5">
          <div className="flex items-center justify-between text-xs font-black text-[#2D1E1A] mb-1">
            <span>POWER LEVEL</span>
            <span data-testid="power-co-percent">{power}%</span>
          </div>
          <div className="w-full h-7 bg-[#2D1E1A] rounded-full p-1">
            <div
              className={`h-full rounded-full transition-all duration-150 ${
                power <= 20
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

        {/* Giant Dynamo Lever Button */}
        <button
          type="button"
          onClick={handlePress}
          disabled={isFull}
          data-testid="btn-dynamo-tap"
          className={`mt-6 w-44 h-44 rounded-full cartoon-btn flex flex-col items-center justify-center transition-transform cursor-pointer ${
            cranking ? 'scale-95' : ''
          } ${
            isFull
              ? 'bg-[#D1D5DB] text-[#6B7280] cursor-not-allowed'
              : 'bg-gradient-to-b from-[#FDE047] via-[#FACC15] to-[#F97316] text-[#2D1E1A]'
          }`}
        >
          <Zap
            className={`w-14 h-14 stroke-[2.5] ${
              isFull ? 'text-[#6B7280]' : 'fill-white text-[#2D1E1A]'
            }`}
          />
          <span className="font-display font-bold text-lg mt-1 leading-none">
            {isFull ? 'FULL!' : 'TAP LEVER!'}
          </span>
          <span className="text-[11px] font-extrabold mt-1 opacity-90">
            {isFull ? 'Grid at 100%' : '+12% Power & Cash'}
          </span>
        </button>

        <p className="text-[11px] font-bold text-[#6B4F44] mt-4">
          Power drains slowly while your hotels operate. Rapid-tap the dynamo whenever you drop
          below 80% to earn bonus cash!
        </p>
      </div>
    </div>
  );
};
