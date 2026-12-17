import React from 'react';
import { PartyPopper, Clock, Sparkles, Star } from 'lucide-react';
import { CameoId, GameState, HotelId } from '../game/types';
import { CAMEOS, STREET_EVENTS, WALKING_GUEST_SPRITE_FILES, assetUrl } from '../game/data';
import { getActiveStreetEvent } from '../game/store';
import { useGuestTurnover } from '../game/guestTurnover';
import { formatCountdown } from './TopHud';
import { AnimatedCharacter } from './AnimatedCharacter';

interface StreetSidewalkProps {
  state: GameState;
  hotelId: HotelId;
  fullWidth?: boolean;
  onOpenStreetEvents: () => void;
  onRecruitCameo?: (cameoId: CameoId, e: React.MouseEvent) => void;
}

export const StreetSidewalk: React.FC<StreetSidewalkProps> = ({
  state,
  hotelId,
  fullWidth = false,
  onOpenStreetEvents,
  onRecruitCameo,
}) => {
  const activeEvent = getActiveStreetEvent(state, hotelId);
  const eventDef = activeEvent ? STREET_EVENTS[activeEvent.id] : null;
  const extraTraffic = Boolean(eventDef?.extraTraffic);
  const turnover = useGuestTurnover();
  const exitingForHotel = turnover.exitingGuests.filter((g) => g.hotelId === hotelId);
  const activeCameo =
    state.activeSidewalkCameo && state.activeSidewalkCameo.hotelId === hotelId
      ? CAMEOS[state.activeSidewalkCameo.cameoId]
      : null;

  // Relaxed strolling pedestrians matching the lobby's character scale (58px tall)
  const hotelOffsetMap: Record<HotelId, number> = {
    sunset_inn: 0,
    grand_palace: 3,
    boardwalk_pier: 6,
    mega_resort: 9,
  };
  const hotelOffset = hotelOffsetMap[hotelId] ?? 0;
  const pickGuest = (idx: number) =>
    WALKING_GUEST_SPRITE_FILES[(hotelOffset + idx) % WALKING_GUEST_SPRITE_FILES.length];
  const pedestrians = [
    { file: pickGuest(0), dir: 'right' as const, delay: '0s', duration: '20s', phase: 0 },
    { file: pickGuest(2), dir: 'left' as const, delay: '-7s', duration: '22s', phase: -0.3 },
    { file: pickGuest(4), dir: 'right' as const, delay: '-13s', duration: '21s', phase: -0.6 },
    ...(extraTraffic
      ? [
          { file: pickGuest(1), dir: 'left' as const, delay: '-3s', duration: '18s', phase: -0.2 },
          { file: pickGuest(3), dir: 'right' as const, delay: '-9s', duration: '19s', phase: -0.5 },
          { file: pickGuest(5), dir: 'left' as const, delay: '-15s', duration: '20s', phase: -0.8 },
        ]
      : [{ file: pickGuest(1), dir: 'left' as const, delay: '-16s', duration: '23s', phase: -0.45 }]),
  ];

  return (
    <div
      className={`relative z-20 -mt-4 w-full pointer-events-none ${
        fullWidth ? '' : 'max-w-[382px]'
      }`}
      data-testid="street-sidewalk"
    >
      {/* Full Lobby-Scale Orthographic Sidewalk & Street Foreground */}
      <div className="relative h-[132px] w-full overflow-hidden">
        {/* Generous Paved Sidewalk Promenade (matches lobby floor scale) */}
        <div className="absolute inset-x-0 bottom-[38px] h-[54px] rounded-t-xl bg-gradient-to-b from-[#EFE3D3] via-[#DFCDB8] to-[#CEB89E] border-t-[3px] border-x-[3px] border-[#2D1E1A] shadow-[0_-4px_12px_rgba(45,30,26,0.28)]">
          {/* Subtle Sidewalk Paving Slab Lines */}
          <div className="w-full h-full grid grid-cols-4 opacity-20">
            <div className="border-r-2 border-[#2D1E1A]" />
            <div className="border-r-2 border-[#2D1E1A]" />
            <div className="border-r-2 border-[#2D1E1A]" />
            <div />
          </div>
        </div>

        {/* Thick Sandstone Curb Lip */}
        <div className="absolute inset-x-0 bottom-[30px] h-[9px] bg-[#B79F88] border-t-2 border-x-[3px] border-[#2D1E1A]" />

        {/* Full-Scale Street Asphalt & Bold Road Dashes */}
        <div className="absolute inset-x-0 bottom-0 h-[31px] bg-[#4A423F] border-t-[3px] border-x-[3px] border-[#2D1E1A] flex items-center justify-around px-4">
          <span className="w-10 h-1.5 rounded-full bg-[#FDE047]/90" />
          <span className="w-10 h-1.5 rounded-full bg-[#FDE047]/90" />
          <span className="w-10 h-1.5 rounded-full bg-[#FDE047]/90" />
          <span className="w-10 h-1.5 rounded-full bg-[#FDE047]/90" />
        </div>

        {/* Festive String Lights Overhead when a Street Event is Active */}
        {eventDef && (
          <div className="absolute inset-x-3 top-[10px] z-20 flex items-center justify-around">
            {['#FDE047', '#FF5666', '#48D196', '#4BB8FF', '#FDE047', '#F472B6', '#FDE047'].map(
              (color, idx) => (
                <span
                  key={idx}
                  style={{ backgroundColor: color, boxShadow: `0 0 8px ${color}` }}
                  className="w-3 h-3 rounded-full border-2 border-[#2D1E1A] animate-pulse"
                />
              )
            )}
          </div>
        )}

        {/* Active Street Event Prop Scaled Proportionally to Lobby & Pedestrians */}
        {eventDef && activeEvent && (
          <div
            data-testid={`sidewalk-event-${eventDef.id}`}
            className="absolute left-3 bottom-[36px] z-20 flex items-end gap-2"
          >
            <img
              src={assetUrl(eventDef.assetFile)}
              alt={eventDef.name}
              className="h-[88px] w-auto object-contain drop-shadow-[0_3px_0_rgba(45,30,26,0.65)]"
            />
            <span className="mb-1.5 inline-flex items-center gap-1 bg-[#2D1E1A] text-[#FDE047] border-2 border-[#FDE047] rounded-full px-2.5 py-0.5 font-display font-bold text-[10.5px] tabular-nums shadow-sm">
              <Clock className="w-3 h-3" />
              {formatCountdown(activeEvent.endsAt)}
            </span>
          </div>
        )}

        {/* Lobby-Scale Strolling Pedestrians (58px tall, gentle stroll) */}
        <div className="pointer-events-none absolute inset-0 z-15 overflow-hidden gpu-layer">
          {pedestrians.map((ped, idx) => (
            <div
              key={`${ped.file}-${idx}`}
              style={{
                animationDelay: ped.delay,
                animationDuration: ped.duration,
              }}
              className={`absolute bottom-[36px] left-0 ${
                ped.dir === 'right' ? 'animate-stroll-right' : 'animate-stroll-left'
              }`}
            >
              <AnimatedCharacter
                src={assetUrl(ped.file)}
                alt="Hotel pedestrian"
                mode="walk"
                facing="right"
                heightPx={58}
                phaseDelaySec={ped.phase}
              />
            </div>
          ))}

          {/* Newly Checked-Out Guests Walking Out From Lobby Onto Sidewalk */}
          {exitingForHotel.map((eg) => (
            <div
              key={eg.id}
              style={{ animationDuration: '6.5s' }}
              data-testid="exiting-sidewalk-guest"
              className="absolute bottom-[36px] left-1/2 animate-stroll-right"
            >
              <AnimatedCharacter
                src={assetUrl(
                  WALKING_GUEST_SPRITE_FILES[eg.spriteIndex % WALKING_GUEST_SPRITE_FILES.length]
                )}
                alt="Exiting hotel guest"
                mode="walk"
                facing="right"
                heightPx={58}
                phaseDelaySec={-0.15}
              />
            </div>
          ))}
        </div>

        {/* Tappable Sidewalk Cameo with Golden Sparkle Aura & ! Star Badge */}
        {activeCameo && (
          <div
            key={`cameo-${activeCameo.id}-${state.activeSidewalkCameo?.spawnedAt ?? 0}`}
            style={{ animationDuration: '26s', animationDelay: '-4s' }}
            className="pointer-events-none absolute bottom-[34px] left-0 z-30 animate-stroll-right"
          >
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onRecruitCameo?.(activeCameo.id, e);
              }}
              aria-label={`Recruit ${activeCameo.name} to hotel`}
              data-testid={`sidewalk-cameo-${activeCameo.id}`}
              className="pointer-events-auto relative flex flex-col items-center justify-end min-w-[58px] min-h-[78px] px-1 cursor-pointer group active:scale-95 transition-transform"
            >
              {/* Golden Sparkle Halo */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-1 inset-x-1 h-12 rounded-full bg-[#FDE047]/65 blur-[6px] animate-pulse"
              />
              {/* Bouncing Golden ! / Star Recruit Badge */}
              <span className="relative z-10 mb-0.5 inline-flex items-center gap-0.5 bg-gradient-to-b from-[#FEF08A] to-[#F59E0B] border-2 border-[#2D1E1A] rounded-full px-1.5 py-0.5 shadow-sm animate-bounce">
                <Star className="w-2.5 h-2.5 fill-[#EF4444] text-[#2D1E1A] stroke-[2.5]" />
                <span className="font-display font-black text-[9px] text-[#2D1E1A] leading-none">
                  !
                </span>
              </span>
              <div className="relative z-10 drop-shadow-[0_0_6px_rgba(250,204,21,0.95)]">
                <AnimatedCharacter
                  src={assetUrl(activeCameo.assetFile)}
                  alt={activeCameo.name}
                  mode="walk"
                  facing="right"
                  heightPx={activeCameo.isPet ? 52 : 60}
                />
              </div>
            </button>
          </div>
        )}
      </div>

      {/* Host / Extend Street Event Action Bar (pointer-events-auto) */}
      <div className="pointer-events-auto px-2.5 py-2 bg-[#FFF8EB] border-[3px] border-t-2 border-[#2D1E1A] rounded-b-2xl shadow-md flex items-center justify-between gap-2">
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
