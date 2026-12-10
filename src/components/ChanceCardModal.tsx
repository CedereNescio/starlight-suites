import React, { useState } from 'react';
import { Sparkles, Flame, Zap, Star, Coins, Wrench, X } from 'lucide-react';
import { ChanceCardOutcome } from '../game/types';
import { assetUrl } from '../game/data';

interface ChanceCardModalProps {
  onDrawCard: () => ChanceCardOutcome;
  onClose: () => void;
}

export const ChanceCardModal: React.FC<ChanceCardModalProps> = ({ onDrawCard, onClose }) => {
  const [outcome, setOutcome] = useState<ChanceCardOutcome | null>(null);
  const [flipping, setFlipping] = useState(false);

  const handleTapCard = () => {
    if (outcome || flipping) return;
    setFlipping(true);
    window.setTimeout(() => {
      const result = onDrawCard();
      setOutcome(result);
      setFlipping(false);
    }, 240);
  };

  const renderOutcomeIcon = (type: ChanceCardOutcome['type']) => {
    switch (type) {
      case 'room_fire':
        return <Flame className="w-9 h-9 text-[#EF4444] fill-[#FB923C] stroke-[2.5]" />;
      case 'gold_windfall':
        return <Sparkles className="w-9 h-9 text-[#D97706] fill-[#FDE047] stroke-[2.5]" />;
      case 'rush_boost':
        return <Zap className="w-9 h-9 text-[#0284C7] fill-[#38BDF8] stroke-[2.5]" />;
      case 'vip_buzz':
        return <Star className="w-9 h-9 text-[#E11D48] fill-[#FDE047] stroke-[2.5]" />;
      case 'plumbing_bill':
        return <Wrench className="w-9 h-9 text-[#475569] stroke-[2.5]" />;
      default:
        return <Coins className="w-9 h-9 text-[#15803D] fill-[#4ADE80] stroke-[2.5]" />;
    }
  };

  return (
    <div
      className="absolute inset-0 z-50 flex items-center justify-center bg-[#1B1210]/75 backdrop-blur-[2px] p-4"
      data-testid="chance-card-modal"
    >
      <div className="w-full max-w-[345px] bg-[#FFF8EB] cartoon-panel rounded-3xl overflow-hidden animate-pop-in">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-2.5 bg-gradient-to-r from-[#FDE047] via-[#FACC15] to-[#F59E0B] border-b-[3px] border-[#2D1E1A]">
          <div className="flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-[#2D1E1A] fill-white" />
            <span className="font-display font-bold text-sm text-[#2D1E1A] tracking-wide uppercase">
              Dr. Monu-Pli&apos;s Chance!
            </span>
          </div>
          {!outcome && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Chance Card"
              className="flex items-center justify-center w-9 h-9 rounded-xl bg-[#FFF8EB] cartoon-border-sm cursor-pointer"
            >
              <X className="w-4 h-4 text-[#2D1E1A] stroke-[3]" />
            </button>
          )}
        </div>

        {/* Mascot + Speech Bubble */}
        <div className="px-4 pt-3 pb-2 flex items-center gap-3">
          <img
            src={assetUrl('npc-dr-monupli.png')}
            alt="Dr. Monu-Pli"
            data-testid="dr-monupli-sprite"
            className="w-24 h-24 shrink-0 object-contain animate-gentle-bob drop-shadow-[0_3px_0_rgba(45,30,26,0.45)]"
          />
          <div className="relative flex-1 bg-white cartoon-border-sm rounded-2xl p-2.5 text-left">
            <div className="font-display font-bold text-xs text-[#9F1239]">Dr. Monu-Pli</div>
            <p className="text-[11px] font-bold text-[#2D1E1A] leading-snug mt-0.5">
              {!outcome
                ? '"Step right up, hotelier! Tap my golden Chance Card to test your fortune!"'
                : outcome.isPositive
                  ? '"Splendid luck! Fortune smiles upon Starlight Suites today!"'
                  : '"Hoo-boy! Even grand hotels hit a little bump now and then!"'}
            </p>
          </div>
        </div>

        {/* Interactive Card Area */}
        <div className="px-4 pb-4 pt-1">
          {!outcome ? (
            <button
              type="button"
              onClick={handleTapCard}
              data-testid="btn-flip-chance-card"
              className={`w-full min-h-[164px] rounded-2xl cartoon-btn bg-gradient-to-b from-[#FEF08A] via-[#FACC15] to-[#F59E0B] flex flex-col items-center justify-center p-4 cursor-pointer transition-transform duration-200 ${
                flipping ? 'scale-x-0' : 'scale-x-100 hover:scale-[1.02]'
              }`}
            >
              <div className="w-16 h-16 rounded-full bg-[#FFF8EB] border-[3px] border-[#2D1E1A] flex items-center justify-center shadow-inner mb-2">
                <span className="font-display font-black text-4xl text-[#EA580C] leading-none">
                  ?
                </span>
              </div>
              <div className="font-display font-bold text-lg text-[#2D1E1A]">
                TAP TO FLIP CARD!
              </div>
              <div className="text-xs font-extrabold text-[#78350F] mt-0.5">
                Surprise reward or hotel surprise awaits
              </div>
            </button>
          ) : (
            <div
              data-testid="chance-card-result"
              className={`w-full rounded-2xl cartoon-border p-4 text-center animate-pop-in ${
                outcome.isPositive
                  ? 'bg-gradient-to-b from-[#DCFCE7] to-[#FEF9C3]'
                  : 'bg-gradient-to-b from-[#FEE2E2] to-[#FFEDD5]'
              }`}
            >
              <div className="mx-auto w-16 h-16 rounded-2xl bg-white cartoon-border-sm flex items-center justify-center mb-2">
                {renderOutcomeIcon(outcome.type)}
              </div>
              <h3 className="font-display font-bold text-xl text-[#2D1E1A]">{outcome.title}</h3>
              <p className="text-xs font-extrabold text-[#4B362E] mt-1 leading-snug">
                {outcome.subtitle}
              </p>

              <button
                type="button"
                onClick={onClose}
                data-testid="btn-claim-chance-card"
                className={`mt-4 w-full min-h-[46px] rounded-2xl font-display font-bold text-sm cartoon-btn cursor-pointer ${
                  outcome.isPositive ? 'bg-[#22C55E] text-white' : 'bg-[#F97316] text-white'
                }`}
              >
                {outcome.type === 'room_fire'
                  ? 'GO EXTINGUISH FIRE!'
                  : outcome.isPositive
                    ? 'AWESOME!'
                    : 'GOT IT!'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
