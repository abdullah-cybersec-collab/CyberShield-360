import { useEffect, useRef } from 'react';
import type { ColorMode, ThemeKey } from '../types';
import { THEMES } from '../lib/themes';

export function ParticleCanvas({
  enabled,
  themeKey,
  colorMode = 'dark',
}: {
  enabled: boolean;
  themeKey: ThemeKey;
  colorMode?: ColorMode;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!enabled || prefersReduced) return;

    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    const isDark = colorMode === 'dark';
    const palette = THEMES[themeKey] || THEMES.cyber;
    const accentRgb = (isDark ? palette.accent400 : palette.accent600).split(' ').join(',');
    const secRgb = (isDark ? palette.sec400 : palette.sec500).split(' ').join(',');

    let width = window.innerWidth;
    let height = window.innerHeight;
    let rafId = 0;
    const pointer = { x: -9999, y: -9999, lastWaveX: -9999, lastWaveY: -9999, active: false };

    interface Particle {
      x: number;
      y: number;
      vx: number;
      vy: number;
      r: number;
      alt: boolean;
    }

    interface WakeWave {
      x: number;
      y: number;
      life: number;
      maxLife: number;
      maxRadius: number;
      strong: boolean;
    }

    let pts: Particle[] = [];
    const waves: WakeWave[] = [];

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      width = window.innerWidth;
      height = window.innerHeight;
      cv.width = width * dpr;
      cv.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(width < 700 ? 32 : 70, Math.round((width * height) / 20000));
      pts = Array.from({ length: count }, (_, idx) => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.48,
        vy: (Math.random() - 0.5) * 0.48,
        r: 1 + Math.random() * 1.45,
        alt: idx % 4 === 0,
      }));
    };

    const onPointerMove = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;

      if (Math.hypot(pointer.x - pointer.lastWaveX, pointer.y - pointer.lastWaveY) > 52) {
        pointer.lastWaveX = pointer.x;
        pointer.lastWaveY = pointer.y;
        if (waves.length < 14) {
          waves.push({
            x: pointer.x,
            y: pointer.y,
            life: 0,
            maxLife: 34,
            maxRadius: 68,
            strong: false,
          });
        }
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (waves.length < 18) {
        waves.push({
          x: e.clientX,
          y: e.clientY,
          life: 0,
          maxLife: 42,
          maxRadius: 135,
          strong: true,
        });
      }
      for (const p of pts) {
        const dx = p.x - e.clientX;
        const dy = p.y - e.clientY;
        const dist = Math.hypot(dx, dy);
        if (dist > 4 && dist < 170) {
          const impulse = ((170 - dist) / 170) * 1.1;
          p.vx += (dx / dist) * impulse;
          p.vy += (dy / dist) * impulse;
        }
      }
    };

    const onPointerLeave = () => {
      pointer.active = false;
    };

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave);

    const draw = () => {
      rafId = requestAnimationFrame(draw);
      if (document.hidden) return;
      ctx.clearRect(0, 0, width, height);

      for (const p of pts) {
        if (pointer.active) {
          const dx = pointer.x - p.x;
          const dy = pointer.y - p.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 20 && dist < 175) {
            const pull = ((175 - dist) / 175) * 0.016;
            // Subtle swirl + attraction around cursor
            p.vx += (dx / dist) * pull - (dy / dist) * pull * 0.38;
            p.vy += (dy / dist) * pull + (dx / dist) * pull * 0.38;
          }
        }

        // Smoothly damp high velocities back toward gentle drift
        const speed = Math.hypot(p.vx, p.vy);
        if (speed > 1.35) {
          p.vx *= 0.96;
          p.vy *= 0.96;
        } else if (speed > 0.72) {
          p.vx = (p.vx / speed) * 0.72;
          p.vy = (p.vy / speed) * 0.72;
        }

        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > width) p.vx *= -1;
        if (p.y < 0 || p.y > height) p.vy *= -1;
      }

      // Draw kinetic pointer wake rings & click ripples
      for (let i = waves.length - 1; i >= 0; i--) {
        const w = waves[i];
        w.life += 1;
        if (w.life >= w.maxLife) {
          waves.splice(i, 1);
          continue;
        }
        const progress = w.life / w.maxLife;
        const easeOut = 1 - Math.pow(1 - progress, 3);
        const r = 6 + easeOut * w.maxRadius;
        const alpha = (1 - progress) * (w.strong ? 0.42 : 0.2);
        ctx.strokeStyle = w.strong ? `rgba(${secRgb}, ${alpha})` : `rgba(${accentRgb}, ${alpha})`;
        ctx.lineWidth = w.strong ? 1.5 : 1;
        ctx.beginPath();
        ctx.arc(w.x, w.y, r, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.lineWidth = 0.85;
      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          const d = Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y);
          if (d < 130) {
            ctx.strokeStyle = `rgba(${accentRgb}, ${(1 - d / 130) * (isDark ? 0.24 : 0.18)})`;
            ctx.beginPath();
            ctx.moveTo(pts[i].x, pts[i].y);
            ctx.lineTo(pts[j].x, pts[j].y);
            ctx.stroke();
          }
        }
        if (pointer.active) {
          const dp = Math.hypot(pts[i].x - pointer.x, pts[i].y - pointer.y);
          if (dp < 165) {
            ctx.strokeStyle = `rgba(${secRgb}, ${(1 - dp / 165) * (isDark ? 0.38 : 0.3)})`;
            ctx.beginPath();
            ctx.moveTo(pts[i].x, pts[i].y);
            ctx.lineTo(pointer.x, pointer.y);
            ctx.stroke();
          }
        }
      }

      for (const p of pts) {
        const dp = pointer.active ? Math.hypot(p.x - pointer.x, p.y - pointer.y) : 9999;
        const boost = dp < 165 ? 1 + (1 - dp / 165) * 0.9 : 1;
        if (dp < 140) {
          ctx.fillStyle = `rgba(${secRgb}, ${(1 - dp / 140) * 0.24})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * boost * 2.1, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = p.alt
          ? `rgba(${secRgb}, ${isDark ? 0.68 : 0.56})`
          : `rgba(${accentRgb}, ${isDark ? 0.6 : 0.5})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * boost, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerleave', onPointerLeave);
    };
  }, [enabled, themeKey, colorMode]);

  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden" aria-hidden="true">
      {/* Subtle architectural perspective grid */}
      <div className="absolute inset-0 cyber-grid-bg" />

      {/* Theme-aware atmospheric aurora glows */}
      <div
        className="absolute -top-40 -left-32 w-[36rem] h-[36rem] rounded-full blur-[120px] animate-aurora"
        style={{ background: 'radial-gradient(circle, rgb(var(--cs-accent-500) / 0.20), transparent 70%)' }}
      />
      <div
        className="absolute top-1/3 -right-36 w-[32rem] h-[32rem] rounded-full blur-[120px] animate-aurora-reverse"
        style={{ background: 'radial-gradient(circle, rgb(var(--cs-accent-sec-400) / 0.16), transparent 70%)' }}
      />

      {enabled && <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />}
    </div>
  );
}
