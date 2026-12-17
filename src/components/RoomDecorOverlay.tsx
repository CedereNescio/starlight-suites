import React from 'react';
import { RoomDecorId } from '../game/types';

interface RoomDecorOverlayProps {
  decor?: RoomDecorId;
  zoom?: boolean;
}

export const RoomDecorOverlay: React.FC<RoomDecorOverlayProps> = ({ decor, zoom = false }) => {
  if (!decor || decor === 'classic') return null;

  if (decor === 'fairy_lights') {
    const bulbCount = zoom ? 11 : 7;
    return (
      <div
        aria-hidden="true"
        data-testid="room-decor-fairy_lights"
        className="pointer-events-none absolute inset-0 z-[9] overflow-hidden"
        style={{
          boxShadow: 'inset 0 0 18px rgba(251, 191, 36, 0.45)',
        }}
      >
        {/* Warm golden cord + twinkling string lights along top ceiling trim */}
        <svg
          viewBox="0 0 100 18"
          preserveAspectRatio="none"
          className={`absolute top-0 inset-x-0 w-full ${zoom ? 'h-7' : 'h-4'}`}
        >
          <path
            d="M 0,2 Q 25,11 50,3 T 100,2"
            fill="none"
            stroke="#2D1E1A"
            strokeWidth="1.2"
            opacity="0.7"
          />
        </svg>
        <div
          className={`absolute inset-x-1.5 flex items-center justify-between ${
            zoom ? 'top-1.5' : 'top-0.5'
          }`}
        >
          {Array.from({ length: bulbCount }).map((_, idx) => (
            <span
              key={idx}
              style={{
                animationDelay: `${(idx % 3) * 0.45}s`,
                boxShadow: '0 0 7px 2px rgba(254, 240, 138, 0.95)',
              }}
              className={`rounded-full bg-[#FEF08A] border border-[#B45309] animate-fairy-twinkle ${
                zoom ? 'w-2.5 h-2.5' : 'w-1.5 h-1.5'
              }`}
            />
          ))}
        </div>
      </div>
    );
  }

  if (decor === 'neon_trim') {
    return (
      <div
        aria-hidden="true"
        data-testid="room-decor-neon_trim"
        className="pointer-events-none absolute inset-0 z-[9] rounded-[9px] decor-neon-trim"
      >
        <div className="absolute top-0 inset-x-2 h-[3px] rounded-full bg-gradient-to-r from-[#22D3EE] via-[#E879F9] to-[#22D3EE] opacity-90" />
        <div className="absolute bottom-0 inset-x-2 h-[3px] rounded-full bg-gradient-to-r from-[#F472B6] via-[#22D3EE] to-[#F472B6] opacity-85" />
      </div>
    );
  }

  if (decor === 'royal_velvet') {
    const swags = zoom ? 7 : 5;
    return (
      <div
        aria-hidden="true"
        data-testid="room-decor-royal_velvet"
        className="pointer-events-none absolute inset-0 z-[9] overflow-hidden"
        style={{
          boxShadow: 'inset 0 0 0 2.5px #D97706, inset 0 0 14px rgba(153, 27, 27, 0.35)',
        }}
      >
        {/* Burgundy Velvet Scalloped Top Valance */}
        <div className={`absolute top-0 inset-x-0 flex ${zoom ? 'h-5' : 'h-3'}`}>
          {Array.from({ length: swags }).map((_, i) => (
            <div
              key={i}
              className="flex-1 bg-gradient-to-b from-[#7F1D1D] to-[#B91C1C] border-b-2 border-[#FACC15] rounded-b-full"
            />
          ))}
        </div>
        {/* Ornate Gold Corner Trim Brackets */}
        <span className="absolute bottom-1 left-1 w-3 h-3 border-b-[2.5px] border-l-[2.5px] border-[#FACC15] rounded-bl-sm animate-royal-shimmer" />
        <span className="absolute bottom-1 right-1 w-3 h-3 border-b-[2.5px] border-r-[2.5px] border-[#FACC15] rounded-br-sm animate-royal-shimmer" />
      </div>
    );
  }

  return null;
};
