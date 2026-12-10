import { gameStore } from '../game/store';

class SoundEngine {
  private ctx: AudioContext | null = null;

  private getContext(): AudioContext | null {
    if (gameStore.getState().muted) return null;
    if (typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    volume = 0.14,
    delay = 0,
    slideTo?: number
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // Ignore audio errors when autoplay is blocked
    }
  }

  public playCash(): void {
    this.tone(1046.5, 0.09, 'triangle', 0.14, 0);
    this.tone(1567.98, 0.18, 'sine', 0.16, 0.06);
  }

  public playHammer(): void {
    this.tone(180, 0.07, 'square', 0.1, 0, 75);
    this.tone(130, 0.06, 'triangle', 0.12, 0.08, 65);
  }

  public playPaint(): void {
    this.tone(320, 0.16, 'sine', 0.09, 0, 620);
    this.tone(520, 0.12, 'triangle', 0.07, 0.07, 380);
  }

  public playOpen(): void {
    this.tone(523.25, 0.1, 'triangle', 0.14, 0);
    this.tone(659.25, 0.1, 'triangle', 0.14, 0.08);
    this.tone(783.99, 0.14, 'triangle', 0.15, 0.16);
    this.tone(1046.5, 0.24, 'sine', 0.16, 0.24);
  }

  public playPower(): void {
    this.tone(240, 0.12, 'sawtooth', 0.07, 0, 560);
    this.tone(680, 0.08, 'sine', 0.08, 0.06, 920);
  }

  public playBurglarAlert(): void {
    this.tone(760, 0.12, 'square', 0.08, 0, 520);
    this.tone(520, 0.12, 'square', 0.08, 0.13, 760);
  }

  public playBurglarCaught(): void {
    this.tone(587.33, 0.09, 'triangle', 0.14, 0);
    this.tone(880, 0.1, 'triangle', 0.15, 0.08);
    this.tone(1174.66, 0.22, 'sine', 0.16, 0.16);
  }

  public playVipFanfare(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, idx) => {
      this.tone(n, idx === notes.length - 1 ? 0.34 : 0.12, 'triangle', 0.14, idx * 0.075);
    });
  }
}

export const sfx = new SoundEngine();
