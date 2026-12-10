import React from 'react';
import { Star } from 'lucide-react';
import { ActiveVipVisit, GameState } from '../game/types';
import { ROOMS, VIPS } from '../game/data';

interface VipMarqueeBannerProps {
  state: GameState;
  activeVip: ActiveVipVisit;
  onJumpToVip: () => void;
}

export const VipMarqueeBanner: React.FC<VipMarqueeBannerProps> = ({
  state,
  activeVip,
  onJumpToVip,
}) => {
  const vip = VIPS[activeVip.vipId];
  const room = state.rooms.find((r) => r.uid === activeVip.roomUid);
  const roomName = room ? ROOMS[room.roomId].shortName : 'your hotel';

  return (
    <button
      type="button"
      onClick={onJumpToVip}
      data-testid="vip-marquee-banner"
      className="absolute top-[66px] left-[60px] right-2.5 z-30 flex items-center gap-2 bg-gradient-to-r from-[#FDE047] via-[#FACC15] to-[#F59E0B] cartoon-border rounded-2xl px-3 py-2 text-left cursor-pointer animate-marquee"
    >
      <div className="flex items-center justify-center w-8 h-8 shrink-0 rounded-full bg-[#EF4444] border-2 border-[#2D1E1A]">
        <Star className="w-4 h-4 fill-[#FDE047] text-[#2D1E1A]" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="font-display font-bold text-[11px] text-[#991B1B] leading-none">
          VIP CHECK-IN!
        </div>
        <div className="font-display font-bold text-xs text-[#2D1E1A] truncate mt-0.5">
          {vip.name} is in {roomName}!
        </div>
      </div>
    </button>
  );
};
