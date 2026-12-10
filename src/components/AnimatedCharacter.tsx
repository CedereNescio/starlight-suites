import React from 'react';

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
  const animClass =
    mode === 'walk'
      ? 'animate-char-waddle'
      : mode === 'checkin'
        ? 'animate-char-checkin'
        : mode === 'checkout'
          ? 'animate-char-checkout'
          : 'animate-char-idle';

  const delayStyle =
    mode === 'walk' || mode === 'idle'
      ? { animationDelay: `${phaseDelaySec}s` }
      : undefined;

  return (
    <div
      data-testid={testId}
      className={`relative inline-flex flex-col items-center justify-end pointer-events-none select-none ${className}`}
    >
      {/* Facing Wrapper */}
      <div
        style={{
          transform: facing === 'left' ? 'scaleX(-1)' : 'scaleX(1)',
        }}
        className="relative flex flex-col items-center justify-end"
      >
        <img
          src={src}
          alt={alt}
          style={{ height: `${heightPx}px`, ...delayStyle }}
          className={`w-auto object-contain drop-shadow-[0_2px_0_rgba(45,30,26,0.5)] ${animClass}`}
        />
      </div>

      {/* Grounded Contact Shadow (shrinks at walk step peaks) */}
      <span
        aria-hidden="true"
        style={{
          width: `${Math.round(heightPx * 0.56)}px`,
          height: `${Math.max(5, Math.round(heightPx * 0.12))}px`,
          ...delayStyle,
        }}
        className={`-mt-1 rounded-full bg-[#2D1E1A]/35 blur-[0.8px] ${
          mode === 'walk' ? 'animate-shadow-step' : mode === 'checkout' ? 'opacity-10' : 'opacity-30'
        }`}
      />
    </div>
  );
};
