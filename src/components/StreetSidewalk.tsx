import React from 'react';
import { PartyPopper, Clock, Sparkles } from 'lucide-react';
import { GameState, HotelId } from '../game/types';
import { GUEST_SPRITE_FILES, STREET_EVENTS, assetUrl } from '../game/data';
import { getActiveStreetEvent } from '../game/store';
import { formatCountdown } from './TopHud';

interface StreetSidewalkProps {
  state: GameState;
  hotelId: HotelId;
  onOpenStreetEvents: () => void;
}

export const StreetSidewalk: React.FC<StreetSidewalkProps> = ({
  state,
  hotelId,
  onOpenStreetEvents,
}) => {
  const activeEvent = getActiveStreetEvent(state, hotelId);
  const eventDef = activeEvent ? STREET_EVENTS[activeEvent.id] : null;
  const extraTraffic = Boolean(eventDef?.extraTraffic);

  // Diverse randomized pedestrians strolling along the sidewalk in both directions
  const pedestrians = [
    { file: GUEST_SPRITE_FILES[0], dir: 'right', delay: '0s', duration: '15s' },
    { file: GUEST_SPRITE_FILES[2], dir: 'left', delay: '-5s', duration: '17s' },
    { file: GUEST_SPRITE_FILES[4], dir: 'right', delay: '-9s', duration: '16s' },
    ...(extraTraffic
      ? [
          { file: GUEST_SPRITE_FILES[1], dir: 'left', delay: '-2s', duration: '13s' },
          { file: GUEST_SPRITE_FILES[3], dir: 'right', delay: '-6s', duration: '14s' },
          { file: GUEST_SPRITE_FILES[5], dir: 'left', delay: '-11s', duration: '15s' },
        ]
      : [{ file: GUEST_SPRITE_FILES[1], dir: 'left', delay: '-12s', duration: '18s' }]),
  ];

  return (
    <div
      className="relative w-full max-w-[366px] mt-1 rounded-b-2xl overflow-hidden border-[3px] border-[#2D1E1A] bg-gradient-to-b from-[#E5D5C5] via-[#D6C2AE] to-[#6B5B53] shadow-md"
      data-testid="street-sidewalk"
    >
      {/* Festive String Lights Overhead when a Street Event is Active */}
      {eventDef && (
        <div className="relative z-20 flex items-center justify-around px-3 py-1 bg-[#2D1E1A]/90 border-b-2 border-[#2D1E1A]">
          {['#FDE047', '#FF5666', '#48D196', '#4BB8FF', '#FDE047', '#F472B6', '#FDE047'].map(
            (color, idx) => (
              <span
                key={idx}
                style={{ backgroundColor: color, boxShadow: `0 0 8px ${color}` }}
                className="w-2.5 h-2.5 rounded-full border border-[#2D1E1A] animate-pulse"
              />
            )
          )}
        </div>
      )}

      {/* Sidewalk Promenade & Active Street Event Stage */}
      <div className="relative h-[78px] w-full overflow-hidden">
        {/* Paved Sidewalk Stripes */}
        <div className="absolute inset-x-0 bottom-[18px] h-[2px] bg-[#2D1E1A]/25" />
        {/* Curb & Road Strip */}
        <div className="absolute inset-x-0 bottom-0 h-[18px] bg-[#4A423F] border-t-2 border-[#2D1E1A] flex items-center justify-around px-4">
          <span className="w-7 h-1 rounded-full bg-[#FDE047]/80" />
          <span className="w-7 h-1 rounded-full bg-[#FDE047]/80" />
          <span className="w-7 h-1 rounded-full bg-[#FDE047]/80" />
          <span className="w-7 h-1 rounded-full bg-[#FDE047]/80" />
        </div>

        {/* Active Street Event Prop Rendered on Sidewalk */}
        {eventDef && activeEvent && (
          <div
            data-testid={`sidewalk-event-${eventDef.id}`}
            className="absolute left-3 bottom-[16px] z-20 flex items-end gap-1.5"
          >
            <img
              src={assetUrl(eventDef.assetFile)}
              alt={eventDef.name}
              className="h-[58px] w-auto object-contain drop-shadow-[0_3px_0_rgba(45,30,26,0.65)]"
            />
            <span className="mb-1 inline-flex items-center gap-1 bg-[#2D1E1A] text-[#FDE047] border-2 border-[#FDE047] rounded-full px-2 py-0.5 font-display font-bold text-[10px] tabular-nums shadow-sm">
              <Clock className="w-3 h-3" />
              {formatCountdown(activeEvent.endsAt)}
            </span>
          </div>
        )}

        {/* Strolling Cartoon Pedestrians */}
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
          {pedestrians.map((ped, idx) => (
            <img
              key={`${ped.file}-${idx}`}
              src={assetUrl(ped.file)}
              alt="Hotel pedestrian"
              style={{
                animationDelay: ped.delay,
                animationDuration: ped.duration,
              }}
              className={`absolute bottom-[14px] left-0 h-[44px] w-auto object-contain drop-shadow-[0_2px_0_rgba(45,30,26,0.45)] ${
                ped.dir === 'right' ? 'animate-stroll-right' : 'animate-stroll-left'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Host / Extend Street Event Action Bar */}
      <div className="relative z-20 px-2.5 py-2 bg-[#FFF8EB] border-t-2 border-[#2D1E1A] flex items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="font-display font-bold text-[11px] text-[#2D1E1A] truncate flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-[#F59E0B] fill-[#FDE047] shrink-0" />
            {eventDef ? `${eventDef.shortName} Active!` : 'Sidewalk Promenade'}
          </div>
          <div className="text-[10px] font-bold text-[#6B4F44] truncate">
            {eventDef ? eventDef.benefitBadge : 'Host Gold events for rent & VIP boosts'}
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenStreetEvents}
          data-testid="btn-open-street-events"
          className="min-h-[44px] px-3 rounded-xl bg-gradient-to-r from-[#FEF08A] via-[#FACC15] to-[#F97316] text-[#2D1E1A] font-display font-bold text-xs cartoon-btn flex items-center gap-1.5 shrink-0 cursor-pointer"
        >
          <PartyPopper className="w-4 h-4 stroke-[2.5]" />
          {eventDef ? 'Extend' : 'Street Events'}
        </button>
      </div>
    </div>
  );
};
