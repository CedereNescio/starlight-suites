import React from 'react';
import { PartyPopper, Clock, Sparkles } from 'lucide-react';
import { GameState, HotelId } from '../game/types';
import { GUEST_SPRITE_FILES, STREET_EVENTS, assetUrl } from '../game/data';
import { getActiveStreetEvent } from '../game/store';
import { useGuestTurnover } from '../game/guestTurnover';
import { formatCountdown } from './TopHud';
import { AnimatedCharacter } from './AnimatedCharacter';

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
  const turnover = useGuestTurnover();
  const exitingForHotel = turnover.exitingGuests.filter((g) => g.hotelId === hotelId);

  // Randomized pedestrians strolling along the foreground sidewalk in both directions
  const pedestrians = [
    { file: GUEST_SPRITE_FILES[0], dir: 'right' as const, delay: '0s', duration: '15s', phase: 0 },
    { file: GUEST_SPRITE_FILES[2], dir: 'left' as const, delay: '-5s', duration: '17s', phase: -0.2 },
    { file: GUEST_SPRITE_FILES[4], dir: 'right' as const, delay: '-9s', duration: '16s', phase: -0.4 },
    ...(extraTraffic
      ? [
          { file: GUEST_SPRITE_FILES[1], dir: 'left' as const, delay: '-2s', duration: '13s', phase: -0.15 },
          { file: GUEST_SPRITE_FILES[3], dir: 'right' as const, delay: '-6s', duration: '14s', phase: -0.35 },
          { file: GUEST_SPRITE_FILES[5], dir: 'left' as const, delay: '-11s', duration: '15s', phase: -0.5 },
        ]
      : [{ file: GUEST_SPRITE_FILES[1], dir: 'left' as const, delay: '-12s', duration: '18s', phase: -0.3 }]),
  ];

  return (
    <div
      className="relative z-20 -mt-6 w-full max-w-[382px] pointer-events-none"
      data-testid="street-sidewalk"
    >
      {/* Orthographic Foreground Sidewalk & Street Plane (overlaps bottom lip of lobby entrance) */}
      <div className="relative h-[84px] w-full overflow-hidden">
        {/* Paved Foreground Sidewalk Slab */}
        <div className="absolute inset-x-1 bottom-[18px] h-[30px] rounded-t-xl bg-gradient-to-b from-[#EDE0D0] to-[#D6C2AE] border-t-[3px] border-x-[3px] border-[#2D1E1A] shadow-[0_-4px_10px_rgba(45,30,26,0.28)]" />
        {/* Sidewalk Curb Lip */}
        <div className="absolute inset-x-1 bottom-[15px] h-[4px] bg-[#B8A28E] border-x-[3px] border-[#2D1E1A]" />
        {/* Street Asphalt & Dashed Center Line */}
        <div className="absolute inset-x-1 bottom-0 h-[16px] bg-[#4A423F] border-t-2 border-x-[3px] border-[#2D1E1A] flex items-center justify-around px-5">
          <span className="w-7 h-1 rounded-full bg-[#FDE047]/85" />
          <span className="w-7 h-1 rounded-full bg-[#FDE047]/85" />
          <span className="w-7 h-1 rounded-full bg-[#FDE047]/85" />
          <span className="w-7 h-1 rounded-full bg-[#FDE047]/85" />
        </div>

        {/* Festive String Lights Overhead when a Street Event is Active */}
        {eventDef && (
          <div className="absolute inset-x-4 top-[14px] z-20 flex items-center justify-around">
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

        {/* Active Street Event Prop Rendered Out Front on the Foreground Sidewalk */}
        {eventDef && activeEvent && (
          <div
            data-testid={`sidewalk-event-${eventDef.id}`}
            className="absolute left-3 bottom-[20px] z-20 flex items-end gap-1.5"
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

        {/* Strolling Cartoon Pedestrians with Procedural Walk Cycle & Contact Shadows */}
        <div className="pointer-events-none absolute inset-0 z-15 overflow-hidden">
          {pedestrians.map((ped, idx) => (
            <div
              key={`${ped.file}-${idx}`}
              style={{
                animationDelay: ped.delay,
                animationDuration: ped.duration,
              }}
              className={`absolute bottom-[19px] left-0 ${
                ped.dir === 'right' ? 'animate-stroll-right' : 'animate-stroll-left'
              }`}
            >
              <AnimatedCharacter
                src={assetUrl(ped.file)}
                alt="Hotel pedestrian"
                mode="walk"
                facing="right"
                heightPx={42}
                phaseDelaySec={ped.phase}
              />
            </div>
          ))}

          {/* Newly Checked-Out Guests Walking Out From Lobby Onto Sidewalk */}
          {exitingForHotel.map((eg) => (
            <div
              key={eg.id}
              style={{ animationDuration: '5.5s' }}
              data-testid="exiting-sidewalk-guest"
              className="absolute bottom-[19px] left-1/2 animate-stroll-right"
            >
              <AnimatedCharacter
                src={assetUrl(GUEST_SPRITE_FILES[eg.spriteIndex % GUEST_SPRITE_FILES.length])}
                alt="Exiting hotel guest"
                mode="walk"
                facing="right"
                heightPx={42}
                phaseDelaySec={-0.1}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Host / Extend Street Event Action Bar (pointer-events-auto) */}
      <div className="pointer-events-auto mx-1 px-2.5 py-2 bg-[#FFF8EB] border-[3px] border-t-2 border-[#2D1E1A] rounded-b-2xl shadow-md flex items-center justify-between gap-2">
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
