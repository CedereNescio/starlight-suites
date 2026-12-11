import React from 'react';
import { X, Sparkles, Clock, PartyPopper } from 'lucide-react';
import { GameState, HotelId, StreetEventId } from '../game/types';
import { HOTELS, STREET_EVENT_LIST, assetUrl } from '../game/data';
import { getActiveStreetEvent } from '../game/store';
import { formatCountdown } from './TopHud';

interface StreetEventsModalProps {
  state: GameState;
  hotelId: HotelId;
  onStartOrExtend: (eventId: StreetEventId) => void;
  onClose: () => void;
}

export const StreetEventsModal: React.FC<StreetEventsModalProps> = ({
  state,
  hotelId,
  onStartOrExtend,
  onClose,
}) => {
  const hotel = HOTELS[hotelId];
  const activeEvent = getActiveStreetEvent(state, hotelId);

  return (
    <div
      className="absolute inset-0 z-50 flex items-end justify-center bg-[#1B1210]/70 backdrop-blur-[2px] safe-sheet-pt"
      onClick={onClose}
      data-testid="street-events-modal"
    >
      <div
        className="w-full max-w-[460px] max-h-full flex flex-col bg-[#FFF8EB] cartoon-panel rounded-t-3xl border-b-0 overflow-hidden animate-pop-in safe-sheet-pb"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-[#FEF08A] via-[#FACC15] to-[#FB923C] border-b-[3px] border-[#2D1E1A]">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-[#FFF8EB] cartoon-border-sm flex items-center justify-center">
              <PartyPopper className="w-5 h-5 text-[#EA580C] stroke-[2.5]" />
            </div>
            <div>
              <h2 className="font-display font-bold text-lg text-[#2D1E1A] leading-tight">
                Street Events
              </h2>
              <p className="text-[11px] font-extrabold text-[#78350F]">
                Stage out front of {hotel.shortName} • You have {state.goldBars} Gold
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Street Events"
            data-testid="btn-close-street-events"
            className="flex items-center justify-center w-11 h-11 rounded-xl bg-[#FFF8EB] cartoon-border-sm cursor-pointer"
          >
            <X className="w-5 h-5 text-[#2D1E1A] stroke-[3]" />
          </button>
        </div>

        {/* Event List */}
        <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
          {STREET_EVENT_LIST.map((ev) => {
            const isThisActive = activeEvent?.id === ev.id;
            const canAfford = state.goldBars >= ev.costGold;

            return (
              <div
                key={ev.id}
                style={{ backgroundColor: ev.accentBg }}
                className={`rounded-2xl cartoon-border p-3 flex flex-col gap-2 ${
                  isThisActive ? 'ring-3 ring-[#FACC15]' : ''
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-20 h-16 shrink-0 rounded-xl bg-white/85 border-2 border-[#2D1E1A] flex items-center justify-center p-1 overflow-hidden">
                    <img
                      src={assetUrl(ev.assetFile)}
                      alt={ev.name}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <h3 className="font-display font-bold text-sm text-[#2D1E1A] truncate">
                        {ev.name}
                      </h3>
                      {isThisActive && activeEvent && (
                        <span
                          data-testid={`event-active-timer-${ev.id}`}
                          className="inline-flex items-center gap-1 bg-[#2D1E1A] text-[#FDE047] rounded-full px-2 py-0.5 text-[10px] font-black tabular-nums shrink-0"
                        >
                          <Clock className="w-3 h-3" />
                          {formatCountdown(activeEvent.endsAt)}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] font-bold text-[#4B362E] leading-snug mt-0.5">
                      {ev.description}
                    </p>
                    <div className="mt-1 inline-flex items-center gap-1 bg-white/90 border-2 border-[#2D1E1A] rounded-full px-2 py-0.5 text-[10px] font-black text-[#15803D]">
                      <Sparkles className="w-3 h-3 text-[#F59E0B] fill-[#FDE047]" />
                      {ev.benefitBadge}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onStartOrExtend(ev.id)}
                  disabled={!canAfford}
                  data-testid={`btn-host-event-${ev.id}`}
                  className={`w-full min-h-[44px] rounded-xl font-display font-bold text-xs cartoon-btn flex items-center justify-center gap-1.5 cursor-pointer ${
                    canAfford
                      ? isThisActive
                        ? 'bg-[#22C55E] text-white'
                        : 'bg-gradient-to-r from-[#FACC15] to-[#F97316] text-[#2D1E1A]'
                      : 'bg-[#E5E7EB] text-[#6B7280] opacity-75 cursor-not-allowed'
                  }`}
                >
                  <Sparkles className="w-4 h-4" />
                  {isThisActive
                    ? `EXTEND +10 MIN (${ev.costGold} Gold)`
                    : `STAGE EVENT (${ev.costGold} Gold)`}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
