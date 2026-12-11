import React from 'react';
import { Star, ShieldAlert, HelpCircle, Sparkles, X } from 'lucide-react';
import { QueuedBanner } from '../game/types';

interface BannerQueueBarProps {
  banner: QueuedBanner | null;
  onAction: (banner: QueuedBanner) => void;
  onDismiss: () => void;
}

export const BannerQueueBar: React.FC<BannerQueueBarProps> = ({ banner, onAction, onDismiss }) => {
  if (!banner) return null;

  const styleByKind = {
    vip: {
      bg: 'bg-gradient-to-r from-[#FDE047] via-[#FACC15] to-[#F59E0B] text-[#2D1E1A]',
      iconBg: 'bg-[#EF4444]',
      titleColor: 'text-[#991B1B]',
      icon: <Star className="w-4 h-4 fill-[#FDE047] text-[#2D1E1A]" />,
      testId: 'vip-marquee-banner',
    },
    burglar: {
      bg: 'bg-[#EF4444] text-white',
      iconBg: 'bg-[#7F1D1D]',
      titleColor: 'text-[#FEF08A]',
      icon: <ShieldAlert className="w-4 h-4 text-[#FDE047]" />,
      testId: 'burglar-alert-banner',
    },
    chance: {
      bg: 'bg-gradient-to-r from-[#FEF08A] via-[#FDE047] to-[#FB923C] text-[#2D1E1A]',
      iconBg: 'bg-[#9F1239]',
      titleColor: 'text-[#9F1239]',
      icon: <HelpCircle className="w-4 h-4 text-[#FDE047]" />,
      testId: 'chance-alert-banner',
    },
    unlock: {
      bg: 'bg-gradient-to-r from-[#BBF7D0] via-[#4ADE80] to-[#22C55E] text-[#14532D]',
      iconBg: 'bg-[#14532D]',
      titleColor: 'text-[#14532D]',
      icon: <Sparkles className="w-4 h-4 text-[#FDE047]" />,
      testId: 'unlock-alert-banner',
    },
  }[banner.kind];

  return (
    <div
      data-testid={styleByKind.testId}
      className={`absolute safe-top-dock left-[60px] right-2.5 z-30 flex items-center gap-2 cartoon-border rounded-2xl pl-2.5 pr-1.5 py-1.5 animate-marquee ${styleByKind.bg}`}
    >
      <button
        type="button"
        onClick={() => onAction(banner)}
        className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer min-h-[38px]"
      >
        <div
          className={`flex items-center justify-center w-8 h-8 shrink-0 rounded-full border-2 border-[#2D1E1A] ${styleByKind.iconBg}`}
        >
          {styleByKind.icon}
        </div>
        <div className="min-w-0 flex-1">
          <div className={`font-display font-bold text-[10.5px] leading-none ${styleByKind.titleColor}`}>
            {banner.title}
          </div>
          <div className="font-display font-bold text-xs truncate mt-0.5">{banner.subtitle}</div>
        </div>
      </button>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss alert"
        className="flex items-center justify-center w-9 h-9 shrink-0 rounded-xl bg-white/30 hover:bg-white/50 cursor-pointer"
      >
        <X className="w-4 h-4 stroke-[2.5]" />
      </button>
    </div>
  );
};
