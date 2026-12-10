import React, { useEffect, useRef, useState } from 'react';
import { GameEffectEvent, gameStore } from '../game/store';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  vRot: number;
  life: number;
  maxLife: number;
  shape: 'rect' | 'circle' | 'star';
}

interface DriftingBill {
  id: string;
  x: number; // px inside container
  y: number;
  baseX: number;
  phase: number;
  speedY: number;
  swayAmp: number;
  swayFreq: number;
  rot: number;
}

interface EffectsCanvasProps {
  ribbonCut: boolean;
  onCollectBill: (clientX: number, clientY: number) => void;
  debugBillTrigger?: number;
}

const CONFETTI_COLORS = ['#F43F5E', '#FACC15', '#22C55E', '#38BDF8', '#A855F7', '#FB923C'];

export const EffectsCanvas: React.FC<EffectsCanvasProps> = ({
  ribbonCut,
  onCollectBill,
  debugBillTrigger = 0,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const billsRef = useRef<DriftingBill[]>([]);
  const [billHitBoxes, setBillHitBoxes] = useState<Array<{ id: string; x: number; y: number }>>([]);
  const nextBillSpawnRef = useRef<number>(Date.now() + 35000);

  const spawnBurst = (
    count: number,
    originX: number,
    originY: number,
    colors: string[],
    shape: Particle['shape'],
    spread = 220
  ) => {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 60 + Math.random() * spread;
      particlesRef.current.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 90,
        size: 5 + Math.random() * 6,
        color: colors[Math.floor(Math.random() * colors.length)],
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 10,
        life: 0,
        maxLife: 0.65 + Math.random() * 0.55,
        shape,
      });
    }
  };

  const spawnDriftingBills = (count: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const width = canvas.clientWidth || 390;
    for (let i = 0; i < count; i++) {
      const baseX = 56 + Math.random() * Math.max(80, width - 112);
      billsRef.current.push({
        id: `bill_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        x: baseX,
        y: -24 - i * 48,
        baseX,
        phase: Math.random() * Math.PI * 2,
        speedY: 44 + Math.random() * 18,
        swayAmp: 22 + Math.random() * 18,
        swayFreq: 2.1 + Math.random() * 1.1,
        rot: 0,
      });
    }
  };

  // Debug trigger to spawn drifting bills immediately for QA
  useEffect(() => {
    if (debugBillTrigger > 0) {
      spawnDriftingBills(2);
    }
  }, [debugBillTrigger]);

  // Subscribe to store visual effects
  useEffect(() => {
    return gameStore.subscribeEffects((ev: GameEffectEvent) => {
      if (ev.type === 'elevator_trip') return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const w = canvas.clientWidth || 390;
      const h = canvas.clientHeight || 844;
      const cx = ev.x ?? w * 0.5;
      const cy = ev.y ?? h * 0.45;

      switch (ev.type) {
        case 'confetti':
          spawnBurst(38, cx, cy, CONFETTI_COLORS, 'rect', 260);
          break;
        case 'coins':
          spawnBurst(16, cx, cy, ['#FACC15', '#22C55E', '#FEF08A'], 'circle', 180);
          break;
        case 'paint':
          spawnBurst(20, cx, cy, [ev.color ?? '#38BDF8', '#FFFFFF', '#FDE047'], 'circle', 160);
          break;
        case 'hammer':
          spawnBurst(12, cx, cy, ['#FB923C', '#FDE047', '#FFF8EB'], 'rect', 140);
          break;
        case 'power':
          spawnBurst(14, w * 0.55, h * 0.55, ['#38BDF8', '#FDE047', '#FFFFFF'], 'star', 200);
          break;
        case 'vip':
          spawnBurst(45, w * 0.5, h * 0.25, ['#FDE047', '#F43F5E', '#38BDF8', '#FFFFFF'], 'star', 280);
          break;
        case 'burglar_caught':
          spawnBurst(28, cx, cy, ['#FACC15', '#38BDF8', '#EF4444'], 'star', 240);
          break;
        case 'water':
          spawnBurst(18, cx, cy, ['#38BDF8', '#BAE6FD', '#FFFFFF'], 'circle', 170);
          break;
      }
    });
  }, []);

  // Main animation loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let uiSyncAccum = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const canvas = canvasRef.current;
      if (canvas) {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const w = canvas.clientWidth;
        const h = canvas.clientHeight;
        if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
          canvas.width = Math.floor(w * dpr);
          canvas.height = Math.floor(h * dpr);
        }

        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.clearRect(0, 0, w, h);

          // Spawn drifting bills every 60-95s (cozy multi-session pacing)
          if (ribbonCut && Date.now() >= nextBillSpawnRef.current) {
            const count = 1 + Math.floor(Math.random() * 2);
            spawnDriftingBills(count);
            nextBillSpawnRef.current = Date.now() + (60000 + Math.random() * 35000);
          }

          // Update & draw drifting bills
          const aliveBills: DriftingBill[] = [];
          for (const b of billsRef.current) {
            b.y += b.speedY * dt;
            b.phase += b.swayFreq * dt;
            b.x = Math.max(36, Math.min(w - 36, b.baseX + Math.sin(b.phase) * b.swayAmp));
            b.rot = Math.cos(b.phase) * 0.28;

            if (b.y < h + 40) {
              aliveBills.push(b);
              ctx.save();
              ctx.translate(b.x, b.y);
              ctx.rotate(b.rot);
              // Cartoon green cash bill
              ctx.fillStyle = '#4ADE80';
              ctx.strokeStyle = '#2D1E1A';
              ctx.lineWidth = 2.5;
              ctx.beginPath();
              ctx.roundRect(-22, -12, 44, 24, 5);
              ctx.fill();
              ctx.stroke();

              ctx.fillStyle = '#DCFCE7';
              ctx.beginPath();
              ctx.arc(0, 0, 7, 0, Math.PI * 2);
              ctx.fill();

              ctx.fillStyle = '#14532D';
              ctx.font = '900 13px Fredoka, sans-serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText('$', 0, 1);
              ctx.restore();
            }
          }
          billsRef.current = aliveBills;

          // Update & draw particles
          const aliveParticles: Particle[] = [];
          for (const p of particlesRef.current) {
            p.life += dt;
            if (p.life >= p.maxLife) continue;
            p.vy += 420 * dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.rotation += p.vRot * dt;

            const alpha = 1 - p.life / p.maxLife;
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rotation);
            ctx.fillStyle = p.color;
            ctx.strokeStyle = '#2D1E1A';
            ctx.lineWidth = 1.5;

            if (p.shape === 'circle') {
              ctx.beginPath();
              ctx.arc(0, 0, p.size * 0.65, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
            } else if (p.shape === 'star') {
              ctx.beginPath();
              for (let s = 0; s < 5; s++) {
                const a = (s * 4 * Math.PI) / 5 - Math.PI / 2;
                const r = p.size * 0.85;
                if (s === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
                else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
              }
              ctx.closePath();
              ctx.fill();
              ctx.stroke();
            } else {
              ctx.fillRect(-p.size * 0.5, -p.size * 0.35, p.size, p.size * 0.7);
              ctx.strokeRect(-p.size * 0.5, -p.size * 0.35, p.size, p.size * 0.7);
            }
            ctx.restore();
            aliveParticles.push(p);
          }
          particlesRef.current = aliveParticles;

          // Sync interactive hit targets for active drifting bills (~15fps)
          uiSyncAccum += dt;
          if (uiSyncAccum >= 0.065) {
            uiSyncAccum = 0;
            setBillHitBoxes(billsRef.current.map((b) => ({ id: b.id, x: b.x, y: b.y })));
          }
        }
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [ribbonCut]);

  const handleTapBill = (billId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const target = billsRef.current.find((b) => b.id === billId);
    if (!target) return;
    billsRef.current = billsRef.current.filter((b) => b.id !== billId);
    setBillHitBoxes((prev) => prev.filter((b) => b.id !== billId));
    spawnBurst(14, target.x, target.y, ['#4ADE80', '#FACC15', '#DCFCE7'], 'circle', 160);
    onCollectBill(e.clientX, e.clientY);
  };

  return (
    <div className="pointer-events-none absolute inset-0 z-35 overflow-hidden">
      <canvas ref={canvasRef} className="w-full h-full block pointer-events-none" />
      {billHitBoxes.map((bill) => (
        <button
          key={bill.id}
          type="button"
          aria-label="Catch drifting cash bill"
          data-testid="drifting-bill"
          onClick={(e) => handleTapBill(bill.id, e)}
          style={{
            left: `${bill.x - 28}px`,
            top: `${bill.y - 28}px`,
          }}
          className="pointer-events-auto absolute w-14 h-14 rounded-full bg-transparent cursor-pointer"
        />
      ))}
    </div>
  );
};
