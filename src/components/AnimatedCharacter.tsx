import React from 'react';
import { getWalkStripForSrc } from '../game/data';

export type CharacterAnimMode = 'walk' | 'idle' | 'checkin' | 'checkout';

interface AnimatedCharacterProps {
  src: string;
  alt: string;
  mode?: CharacterAnimMode;
  facing?: 'left' | 'right';
  heightPx: number;
  phaseDelaySec?: number;
  className?: string;
  testId?: string;
}

export const AnimatedCharacter: React.FC<AnimatedCharacterProps> = ({
  src,
  alt,
  mode = 'idle',
  facing = 'right',
  heightPx,
  phaseDelaySec = 0,
  className = '',
  testId,
}) => {
  const isMoving = mode === 'walk' || mode === 'checkin' || mode === 'checkout';
  const walkStripSrc = isMoving ? getWalkStripForSrc(src) : null;
  const transitionClass =
    mode === 'checkin'
      ? 'animate-char-checkin'
      : mode === 'checkout'
        ? 'animate-char-checkout'
        : '';

  const frameWidthPx = Math.round(heightPx * 0.8); // matches 320x400 (4:5) frame ratio

  return (
    <div
      data-testid={testId}
      className={`relative inline-flex flex-col items-center justify-end pointer-events-none select-none ${transitionClass} ${className}`}
    >
      {/* Facing Wrapper */}
      <div
        style={{
          transform: facing === 'left' ? 'scaleX(-1)' : 'scaleX(1)',
        }}
        className="relative flex flex-col items-center justify-end"
      >
        {walkStripSrc ? (
          <div
            style={{ width: `${frameWidthPx}px`, height: `${heightPx}px` }}
            className="overflow-hidden drop-shadow-[0_2px_0_rgba(45,30,26,0.5)]"
          >
            <img
              src={walkStripSrc}
              alt={alt}
              style={{
                width: `${frameWidthPx * 4}px`,
                height: `${heightPx}px`,
                maxWidth: 'none',
                animationDelay: `${phaseDelaySec}s`,
              }}
              className="block animate-walk-strip-4"
            />
          </div>
        ) : (
          <img
            src={src}
            alt={alt}
            style={{ height: `${heightPx}px` }}
            className="w-auto object-contain drop-shadow-[0_2px_0_rgba(45,30,26,0.5)]"
          />
        )}
      </div>

      {/* Steady Grounded Contact Shadow */}
      <span
        aria-hidden="true"
        style={{
          width: `${Math.round(heightPx * 0.56)}px`,
          height: `${Math.max(5, Math.round(heightPx * 0.12))}px`,
        }}
        className={`-mt-1 rounded-full bg-[#2D1E1A]/35 blur-[0.8px] ${
          mode === 'checkout' ? 'opacity-10' : 'opacity-30'
        }`}
      />
    </div>
  );
};
