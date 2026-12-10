import React, { useRef, useState } from 'react';
import { Scissors, Sparkles } from 'lucide-react';

interface RibbonCutOverlayProps {
  onCut: () => void;
}

export const RibbonCutOverlay: React.FC<RibbonCutOverlayProps> = ({ onCut }) => {
  const [cutting, setCutting] = useState(false);
  const swipeStartX = useRef<number | null>(null);

  const triggerCut = () => {
    if (cutting) return;
    setCutting(true);
    setTimeout(() => {
      onCut();
    }, 340);
  };

  return (
    <div
      className="absolute inset-0 z-40 flex flex-col items-center justify-between py-12 px-5 bg-[#2D1E1A]/65 backdrop-blur-[2px]"
      onPointerDown={(e) => {
        swipeStartX.current = e.clientX;
      }}
      onPointerMove={(e) => {
        if (swipeStartX.current !== null && Math.abs(e.clientX - swipeStartX.current) > 45) {
          swipeStartX.current = null;
          triggerCut();
        }
      }}
      onPointerUp={() => {
        swipeStartX.current = null;
      }}
    >
      {/* Grand Opening Header */}
      <div className="bg-[#FFF8EB] cartoon-panel rounded-3xl px-6 py-4 text-center max-w-[330px] animate-pop-in">
        <div className="inline-flex items-center gap-1.5 bg-[#FEF08A] cartoon-border-sm rounded-full px-3 py-0.5 text-xs font-black text-[#2D1E1A] mb-2">
          <Sparkles className="w-3.5 h-3.5 fill-[#F59E0B]" />
          GRAND OPENING
        </div>
        <h1 className="font-display font-bold text-3xl text-[#E11D48] text-stroke-sm leading-tight">
          STARLIGHT SUITES
        </h1>
        <p className="text-sm font-bold text-[#5C4033] mt-1.5">
          Cut the ribbon to open <span className="text-[#2D1E1A]">Sunset Strip Inn</span> and
          claim your <span className="text-[#15803D] font-black">$500</span> starter cash!
        </p>
      </div>

      {/* Giant Red Ribbon Across Screen */}
      <div className="relative w-full flex items-center justify-center my-4">
        {/* Left Ribbon Half */}
        <div
          className={`h-14 flex-1 bg-gradient-to-b from-[#F43F5E] via-[#E11D48] to-[#BE123C] border-y-[3.5px] border-[#2D1E1A] shadow-lg transition-transform duration-300 ${
            cutting ? '-translate-x-28 -rotate-12 opacity-0' : ''
          }`}
        />
        {/* Center Bow & Cut Button */}
        <button
          type="button"
          onClick={triggerCut}
          data-testid="btn-cut-ribbon"
          className={`relative z-10 -mx-4 flex flex-col items-center justify-center w-28 h-28 rounded-full bg-gradient-to-b from-[#FDE047] to-[#F59E0B] cartoon-btn cursor-pointer ${
            cutting ? 'scale-125 opacity-0 transition-all duration-300' : 'animate-cash-bounce'
          }`}
        >
          <Scissors className="w-10 h-10 text-[#2D1E1A] stroke-[2.75]" />
          <span className="font-display font-bold text-xs text-[#2D1E1A] mt-1 tracking-wide">
            CUT!
          </span>
        </button>
        {/* Right Ribbon Half */}
        <div
          className={`h-14 flex-1 bg-gradient-to-b from-[#F43F5E] via-[#E11D48] to-[#BE123C] border-y-[3.5px] border-[#2D1E1A] shadow-lg transition-transform duration-300 ${
            cutting ? 'translate-x-28 rotate-12 opacity-0' : ''
          }`}
        />
      </div>

      {/* Hint Footer */}
      <div className="bg-[#2D1E1A]/90 text-[#FFF8EB] rounded-full px-4 py-2 text-xs font-bold border-2 border-[#FDE047]">
        Tap or swipe across the ribbon to begin!
      </div>
    </div>
  );
};
