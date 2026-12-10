import React from 'react';
import { Sparkles } from 'lucide-react';
import { OfflineEarningsReport } from '../game/types';

interface WelcomeBackModalProps {
  report: OfflineEarningsReport;
  onClaim: () => void;
}

function formatDuration(sec: number): string {
  const mins = Math.floor(sec / 60);
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return `${hrs}h ${rem}m`;
}

export const WelcomeBackModal: React.FC<WelcomeBackModalProps> = ({ report, onClaim }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-5 bg-[#1B1210]/70 backdrop-blur-[2px]">
      <div className="w-full max-w-[330px] bg-[#FFF8EB] cartoon-panel rounded-3xl p-5 text-center animate-pop-in">
        <div className="mx-auto w-16 h-16 rounded-2xl bg-[#DCFCE7] cartoon-border flex items-center justify-center mb-3">
          <Sparkles className="w-8 h-8 text-[#15803D] fill-[#86EFAC]" />
        </div>
        <h2 className="font-display font-bold text-2xl text-[#2D1E1A]">Welcome Back!</h2>
        <p className="text-xs font-bold text-[#6B4F44] mt-1">
          While you were away for <span className="text-[#2D1E1A]">{formatDuration(report.secondsAway)}</span>, your suites earned:
        </p>

        <div className="my-4 bg-[#DCFCE7] cartoon-border rounded-2xl py-3">
          <span className="font-display font-bold text-3xl text-[#15803D]">
            +${report.cashEarned.toLocaleString()}
          </span>
        </div>

        <button
          type="button"
          onClick={onClaim}
          className="w-full py-3 rounded-2xl bg-[#22C55E] text-white font-display font-bold text-base cartoon-btn cursor-pointer"
        >
          AWESOME!
        </button>
      </div>
    </div>
  );
};
