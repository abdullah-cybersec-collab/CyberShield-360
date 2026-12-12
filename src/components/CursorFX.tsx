import { useEffect, useRef } from 'react';
import type { ColorMode, ThemeKey } from '../types';
import { THEMES } from '../lib/themes';

interface CursorFXProps {
  enabled?: boolean;
  themeKey: ThemeKey;
  colorMode?: ColorMode;
}

interface TrailSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  alt: boolean;
}

interface ClickRing {
  x: number;
  y: number;
  life: number;
  maxLife: number;
}

/**
 * Custom animated pointer (zero-lag core dot + trailing spring ring + ambient aura
 * + kinetic spark trail + click shockwaves). Hides the native OS mouse cursor on
 * fine-pointer devices when enabled so only the animated cursor tracks pointer motion.
 */
export function CursorFX({
  enabled = true,
  themeKey,
  colorMode = 'dark',
}: CursorFXProps) {
  const auraRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const dotRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const rootEl = document.documentElement;
    if (typeof window === 'undefined' || !enabled) {
      rootEl.classList.remove('cs-custom-cursor');
      return;
    }
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!finePointer || reducedMotion) {
      rootEl.classList.remove('cs-custom-cursor');
      return;
    }

    rootEl.classList.add('cs-custom-cursor');

    const palette = THEMES[themeKey] || THEMES.cyber;
    const isDark = colorMode === 'dark';
    const accentRgb = (isDark ? palette.accent400 : palette.accent600).split(' ').join(',');
    const secRgb = (isDark ? palette.sec400 : palette.sec500).split(' ').join(',');

    const cv = canvasRef.current;
    const ctx = cv ? cv.getContext('2d') : null;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let targetX = -500;
    let targetY = -500;
    let auraX = -500;
    let auraY = -500;
    let ringX = -500;
    let ringY = -500;
    let ringScale = 1;
    let targetScale = 1;
    let dotScale = 1;
    let visible = false;
    let pressed = false;
    let hoveringInteractive = false;
    let hoveringText = false;
    let lastSpawnX = -500;
    let lastSpawnY = -500;
    let rafId = 0;

    const sparks: TrailSpark[] = [];
    const rings: ClickRing[] = [];

    const resize = () => {
      if (!cv || !ctx) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      width = window.innerWidth;
      height = window.innerHeight;
      cv.width = width * dpr;
      cv.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const isInteractiveTarget = (el: EventTarget | null): boolean => {
      if (!(el instanceof Element)) return false;
      return Boolean(
        el.closest('a, button, select, [role="button"], [tabindex]:not([tabindex="-1"])')
      );
    };

    const isTextTarget = (el: EventTarget | null): boolean => {
      if (!(el instanceof Element)) return false;
      return Boolean(el.closest('input, textarea, [contenteditable="true"]'));
    };

    const updateDotInstant = () => {
      if (!dotRef.current) return;
      dotRef.current.style.opacity = visible ? '1' : '0';
      if (hoveringText) {
        dotRef.current.style.width = '2px';
        dotRef.current.style.height = '18px';
        dotRef.current.style.borderRadius = '2px';
        dotRef.current.style.transform = `translate3d(${targetX - 1}px, ${targetY - 9}px, 0) scale(${pressed ? 0.85 : 1})`;
      } else {
        const size = 10;
        dotRef.current.style.width = `${size}px`;
        dotRef.current.style.height = `${size}px`;
        dotRef.current.style.borderRadius = '9999px';
        dotScale = pressed ? 0.72 : hoveringInteractive ? 1.35 : 1;
        dotRef.current.style.transform = `translate3d(${targetX - size / 2}px, ${targetY - size / 2}px, 0) scale(${dotScale})`;
      }
      dotRef.current.style.backgroundColor = hoveringInteractive
        ? `rgb(${secRgb})`
        : isDark
          ? `rgb(${secRgb})`
          : `rgb(${accentRgb})`;
    };

    const onPointerMove = (e: PointerEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
      if (!visible) {
        visible = true;
        auraX = targetX;
        auraY = targetY;
        ringX = targetX;
        ringY = targetY;
      }

      hoveringText = isTextTarget(e.target);
      hoveringInteractive = !hoveringText && isInteractiveTarget(e.target);
      targetScale = pressed ? 0.78 : hoveringInteractive ? 1.55 : hoveringText ? 0.75 : 1;

      updateDotInstant();

      const distMoved = Math.hypot(targetX - lastSpawnX, targetY - lastSpawnY);
      if (distMoved > 12 && sparks.length < 52) {
        lastSpawnX = targetX;
        lastSpawnY = targetY;
        sparks.push({
          x: targetX + (Math.random() - 0.5) * 6,
          y: targetY + (Math.random() - 0.5) * 6,
          vx: (Math.random() - 0.5) * 0.8,
          vy: (Math.random() - 0.5) * 0.8 - 0.25,
          life: 0,
          maxLife: 24 + Math.random() * 14,
          size: 1.6 + Math.random() * 1.9,
          alt: Math.random() > 0.45,
        });
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      pressed = true;
      targetScale = 0.74;
      updateDotInstant();
      if (rings.length < 10) {
        rings.push({ x: e.clientX, y: e.clientY, life: 0, maxLife: 28 });
      }
    };

    const onPointerUp = () => {
      pressed = false;
      targetScale = hoveringInteractive ? 1.55 : hoveringText ? 0.75 : 1;
      updateDotInstant();
    };

    const onPointerLeave = () => {
      visible = false;
      if (auraRef.current) auraRef.current.style.opacity = '0';
      if (ringRef.current) ringRef.current.style.opacity = '0';
      if (dotRef.current) dotRef.current.style.opacity = '0';
    };

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    document.addEventListener('mouseleave', onPointerLeave);
    window.addEventListener('blur', onPointerLeave);

    const tick = () => {
      rafId = requestAnimationFrame(tick);
      if (document.hidden) return;

      // Smooth spring-like interpolation for aura and outer ring
      auraX += (targetX - auraX) * 0.14;
      auraY += (targetY - auraY) * 0.14;
      ringX += (targetX - ringX) * 0.28;
      ringY += (targetY - ringY) * 0.28;
      ringScale += (targetScale - ringScale) * 0.24;

      if (auraRef.current) {
        auraRef.current.style.opacity = visible ? (isDark ? '0.95' : '0.65') : '0';
        auraRef.current.style.transform = `translate3d(${auraX - 180}px, ${auraY - 180}px, 0)`;
      }

      if (ringRef.current) {
        ringRef.current.style.opacity = visible ? (hoveringInteractive ? '0.95' : '0.72') : '0';
        ringRef.current.style.transform = `translate3d(${ringX - 16}px, ${ringY - 16}px, 0) scale(${ringScale})`;
        ringRef.current.style.borderColor = hoveringInteractive
          ? `rgba(${secRgb}, 0.9)`
          : `rgba(${accentRgb}, 0.65)`;
      }

      if (ctx) {
        ctx.clearRect(0, 0, width, height);

        for (let i = sparks.length - 1; i >= 0; i--) {
          const s = sparks[i];
          s.life += 1;
          if (s.life >= s.maxLife) {
            sparks.splice(i, 1);
            continue;
          }
          s.x += s.vx;
          s.y += s.vy;
          const alpha = (1 - s.life / s.maxLife) * (isDark ? 0.78 : 0.68);
          ctx.fillStyle = s.alt ? `rgba(${secRgb}, ${alpha})` : `rgba(${accentRgb}, ${alpha})`;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.size * (1 - s.life / (s.maxLife * 1.4)), 0, Math.PI * 2);
          ctx.fill();
        }

        for (let i = rings.length - 1; i >= 0; i--) {
          const r = rings[i];
          r.life += 1;
          if (r.life >= r.maxLife) {
            rings.splice(i, 1);
            continue;
          }
          const progress = r.life / r.maxLife;
          const easeOut = 1 - Math.pow(1 - progress, 3);
          const radius = 8 + easeOut * 38;
          ctx.strokeStyle = `rgba(${secRgb}, ${(1 - progress) * 0.65})`;
          ctx.lineWidth = 1.6 * (1 - progress * 0.5);
          ctx.beginPath();
          ctx.arc(r.x, r.y, radius, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      rootEl.classList.remove('cs-custom-cursor');
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      document.removeEventListener('mouseleave', onPointerLeave);
      window.removeEventListener('blur', onPointerLeave);
    };
  }, [enabled, themeKey, colorMode]);

  if (!enabled) return null;

  return (
    <div
      className="fixed inset-0 pointer-events-none z-[120] overflow-hidden"
      aria-hidden="true"
    >
      {/* Kinetic spark trail & click shockwave canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />

      {/* Soft ambient cursor illumination aura */}
      <div
        ref={auraRef}
        className="absolute top-0 left-0 w-[360px] h-[360px] rounded-full opacity-0 transition-opacity duration-300 will-change-transform"
        style={{
          background:
            'radial-gradient(circle, rgb(var(--cs-accent-sec-400) / 0.14) 0%, rgb(var(--cs-accent-500) / 0.08) 38%, transparent 70%)',
        }}
      />

      {/* Precision spring-follower ring */}
      <div
        ref={ringRef}
        className="absolute top-0 left-0 w-8 h-8 rounded-full border-[1.5px] opacity-0 transition-opacity duration-200 will-change-transform"
        style={{
          boxShadow: '0 0 18px rgb(var(--cs-accent-sec-400) / 0.28)',
        }}
      />

      {/* Zero-lag custom animated core cursor dot */}
      <div
        ref={dotRef}
        className="absolute top-0 left-0 opacity-0 transition-[width,height,border-radius,opacity] duration-150 will-change-transform"
        style={{
          width: 10,
          height: 10,
          borderRadius: 9999,
          boxShadow:
            '0 0 14px rgb(var(--cs-accent-sec-400) / 0.9), 0 0 4px rgba(255, 255, 255, 0.95)',
        }}
      />
    </div>
  );
}
