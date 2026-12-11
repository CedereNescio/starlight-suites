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

const AnimatedCharacterInner: React.FC<AnimatedCharacterProps> = ({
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

  // Clean integer pixel dimensions matching 320x400 (4:5) frame aspect ratio (zero sub-pixel jitter)
  const intHeightPx = Math.round(heightPx);
  const frameWidthPx = Math.round(intHeightPx * 0.8);

  return (
    <div
      data-testid={testId}
      className={`relative inline-flex flex-col items-center justify-end pointer-events-none select-none ${transitionClass} ${className}`}
    >
      {/* Facing Wrapper */}
      <div
        style={{
          transform: facing === 'left' ? 'scaleX(-1) translateZ(0)' : 'scaleX(1) translateZ(0)',
        }}
        className="relative flex flex-col items-center justify-end"
      >
        {walkStripSrc ? (
          <div
            style={{
              width: `${frameWidthPx}px`,
              height: `${intHeightPx}px`,
              contain: 'strict',
            }}
            className="overflow-hidden relative"
          >
            <img
              src={walkStripSrc}
              alt={alt}
              draggable={false}
              style={{
                width: '400%',
                height: `${intHeightPx}px`,
                maxWidth: 'none',
                imageRendering: 'auto',
                animationDelay: `${phaseDelaySec}s`,
              }}
              className="block animate-walk-strip-4"
            />
          </div>
        ) : (
          <img
            src={src}
            alt={alt}
            draggable={false}
            style={{ height: `${intHeightPx}px` }}
            className="w-auto object-contain drop-shadow-[0_2px_0_rgba(45,30,26,0.45)]"
          />
        )}
      </div>

      {/* Steady Grounded Contact Shadow */}
      <span
        aria-hidden="true"
        style={{
          width: `${Math.round(intHeightPx * 0.56)}px`,
          height: `${Math.max(5, Math.round(intHeightPx * 0.12))}px`,
        }}
        className={`-mt-1 rounded-full bg-[#2D1E1A]/35 blur-[0.8px] ${
          mode === 'checkout' ? 'opacity-10' : 'opacity-30'
        }`}
      />
    </div>
  );
};

export const AnimatedCharacter = React.memo(AnimatedCharacterInner);
