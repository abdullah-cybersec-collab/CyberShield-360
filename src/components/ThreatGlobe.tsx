import { useEffect, useRef } from 'react';
import type { ColorMode, ThemeKey } from '../types';
import { THEMES } from '../lib/themes';

const CITIES: Array<[string, number, number]> = [
  ['Islamabad', 33.7, 73.1],
  ['New York', 40.7, -74],
  ['London', 51.5, -0.1],
  ['Tokyo', 35.7, 139.7],
  ['Sydney', -33.9, 151.2],
  ['Sao Paulo', -23.5, -46.6],
  ['Lagos', 6.5, 3.4],
  ['Singapore', 1.35, 103.8],
  ['San Francisco', 37.8, -122.4],
  ['Dubai', 25.2, 55.3],
];

const ARCS: Array<[number, number]> = [
  [1, 2],
  [2, 0],
  [3, 8],
  [0, 9],
  [4, 7],
  [5, 1],
  [6, 2],
  [8, 1],
  [9, 7],
  [3, 7],
];

function latLonToXyz(lat: number, lon: number): [number, number, number] {
  const a = (lat * Math.PI) / 180;
  const b = (lon * Math.PI) / 180;
  return [Math.cos(a) * Math.sin(b), Math.sin(a), Math.cos(a) * Math.cos(b)];
}

const CITY_XYZ = CITIES.map((c) => latLonToXyz(c[1], c[2]));

const GLOBE_POINTS: Array<[number, number, number, boolean]> = (() => {
  const count = 950;
  const pts: Array<[number, number, number, boolean]> = [];
  for (let i = 0; i < count; i++) {
    const y = 1 - (2 * (i + 0.5)) / count;
    const r = Math.sqrt(1 - y * y);
    const th = i * 2.399963;
    const x = Math.cos(th) * r;
    const z = Math.sin(th) * r;
    const n =
      Math.sin(x * 3.1 + 1.3) * Math.cos(y * 2.7 - 0.4) +
      Math.sin(z * 3.7 + 0.7) * Math.cos(x * 2.3) +
      Math.sin((x + y + z) * 4.2) * 0.5;
    pts.push([x, y, z, n > 0.35]);
  }
  return pts;
})();

export function ThreatGlobe({
  size = 240,
  themeKey = 'cyber',
  animate = true,
  colorMode = 'dark',
  showRadar = true,
}: {
  size?: number;
  themeKey?: ThemeKey;
  animate?: boolean;
  colorMode?: ColorMode;
  showRadar?: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    const isDark = colorMode === 'dark';
    const palette = THEMES[themeKey] || THEMES.cyber;
    const accentRgb = (isDark ? palette.accent400 : palette.accent600).split(' ').join(',');
    const accent500Rgb = palette.accent500.split(' ').join(',');
    const secRgb = (isDark ? palette.sec400 : palette.sec500).split(' ').join(',');

    let rot = 0.8;
    let tilt = 0.36;
    let inertia = 0;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let hoverActive = false;
    let targetHoverX = 0;
    let targetHoverY = 0;
    let hoverX = 0;
    let hoverY = 0;
    let rafId = 0;
    let lastTime = performance.now();

    const onDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      cv.setPointerCapture(e.pointerId);
      cv.style.cursor = 'grabbing';
    };
    const onMove = (e: PointerEvent) => {
      const rect = cv.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        hoverActive = true;
        targetHoverX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
        targetHoverY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      }

      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      rot += dx * 0.008;
      inertia = dx * 0.0009;
      tilt = Math.max(-0.9, Math.min(0.9, tilt + dy * 0.005));
    };
    const onUp = () => {
      dragging = false;
      cv.style.cursor = 'grab';
    };
    const onLeave = () => {
      hoverActive = false;
      targetHoverX = 0;
      targetHoverY = 0;
    };

    cv.addEventListener('pointerdown', onDown);
    cv.addEventListener('pointermove', onMove);
    cv.addEventListener('pointerup', onUp);
    cv.addEventListener('pointercancel', onUp);
    cv.addEventListener('pointerleave', onLeave);

    const render = (now: number) => {
      rafId = requestAnimationFrame(render);
      const dt = Math.min(50, now - lastTime);
      lastTime = now;

      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = cv.clientWidth || size;
      const h = cv.clientHeight || size;
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
        cv.width = Math.round(w * dpr);
        cv.height = Math.round(h * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      hoverX += (targetHoverX - hoverX) * 0.09;
      hoverY += (targetHoverY - hoverY) * 0.09;

      if (!dragging && animate) {
        rot += (0.004 * dt) / 16 + inertia + hoverX * 0.0045;
      }
      inertia *= 0.94;

      const effectiveTilt = Math.max(-0.95, Math.min(0.95, tilt + hoverY * 0.14));
      const R = (Math.min(w, h) / 2) * 0.84;
      const cx = w / 2;
      const cy = h / 2;
      const cr = Math.cos(rot);
      const sr = Math.sin(rot);
      const ct = Math.cos(effectiveTilt);
      const st = Math.sin(effectiveTilt);

      const project = (x: number, y: number, z: number, k = 1): [number, number, number] => {
        const sx = x * k;
        const sy = y * k;
        const sz = z * k;
        const x1 = sx * cr + sz * sr;
        const z1 = -sx * sr + sz * cr;
        return [cx + x1 * R, cy - (sy * ct - z1 * st) * R, sy * st + z1 * ct];
      };

      const breathe = animate ? 1 + Math.sin(now * 0.0018) * 0.04 : 1;
      const glow = ctx.createRadialGradient(
        cx + hoverX * R * 0.18,
        cy + hoverY * R * 0.18,
        R * 0.68,
        cx,
        cy,
        R * 1.28 * breathe
      );
      glow.addColorStop(0, `rgba(${accent500Rgb}, ${hoverActive ? 0.3 : 0.24})`);
      glow.addColorStop(0.55, `rgba(${secRgb}, ${hoverActive ? 0.14 : 0.08})`);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.28 * breathe, 0, Math.PI * 2);
      ctx.fill();

      const sphere = ctx.createRadialGradient(
        cx - R * 0.35 + hoverX * R * 0.28,
        cy - R * 0.35 + hoverY * R * 0.28,
        R * 0.1,
        cx,
        cy,
        R
      );
      if (isDark) {
        sphere.addColorStop(0, 'rgba(30, 41, 59, 0.78)');
        sphere.addColorStop(1, 'rgba(6, 11, 19, 0.92)');
      } else {
        sphere.addColorStop(0, 'rgba(241, 245, 249, 0.92)');
        sphere.addColorStop(1, 'rgba(203, 213, 225, 0.95)');
      }
      ctx.fillStyle = sphere;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(${accentRgb}, ${isDark ? (hoverActive ? 0.7 : 0.5) : 0.55})`;
      ctx.lineWidth = hoverActive ? 1.6 : 1.25;
      ctx.stroke();

      ctx.strokeStyle = `rgba(${accentRgb}, ${isDark ? 0.12 : 0.18})`;
      ctx.lineWidth = 0.7;
      for (let lat = -60; lat <= 60; lat += 30) {
        ctx.beginPath();
        let pen = false;
        for (let lon = 0; lon <= 360; lon += 10) {
          const [x, y, z] = latLonToXyz(lat, lon);
          const p = project(x, y, z);
          if (p[2] > 0) {
            if (pen) ctx.lineTo(p[0], p[1]);
            else ctx.moveTo(p[0], p[1]);
            pen = true;
          } else {
            pen = false;
          }
        }
        ctx.stroke();
      }

      for (const [x, y, z, land] of GLOBE_POINTS) {
        const p = project(x, y, z);
        if (p[2] <= 0) continue;
        const dotSize = land ? 1.9 : 0.95;
        ctx.fillStyle = land
          ? `rgba(${accentRgb}, ${0.38 + 0.62 * p[2]})`
          : isDark
          ? `rgba(148, 163, 184, ${0.12 + 0.2 * p[2]})`
          : `rgba(100, 116, 139, ${0.16 + 0.18 * p[2]})`;
        ctx.fillRect(p[0] - dotSize / 2, p[1] - dotSize / 2, dotSize, dotSize);
      }

      ARCS.forEach(([i, j], idx) => {
        const A = CITY_XYZ[i];
        const B = CITY_XYZ[j];
        const omega = Math.acos(Math.max(-1, Math.min(1, A[0] * B[0] + A[1] * B[1] + A[2] * B[2])));
        const sinOmega = Math.sin(omega) || 1;
        const height = 0.12 + (0.2 * omega) / Math.PI;
        const arcPts: Array<[number, number, number]> = [];
        for (let k = 0; k <= 24; k++) {
          const tt = k / 24;
          const a = Math.sin((1 - tt) * omega) / sinOmega;
          const b = Math.sin(tt * omega) / sinOmega;
          arcPts.push(
            project(
              a * A[0] + b * B[0],
              a * A[1] + b * B[1],
              a * A[2] + b * B[2],
              1 + height * Math.sin(Math.PI * tt)
            )
          );
        }
        ctx.strokeStyle = `rgba(${secRgb}, 0.48)`;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        let pen = false;
        for (const p of arcPts) {
          if (p[2] > 0) {
            if (pen) ctx.lineTo(p[0], p[1]);
            else ctx.moveTo(p[0], p[1]);
            pen = true;
          } else {
            pen = false;
          }
        }
        ctx.stroke();

        if (animate) {
          const step = Math.floor(((now * 0.00042 + idx * 0.17) % 1) * 24);
          const packet = arcPts[Math.min(24, step)];
          if (packet && packet[2] > 0) {
            ctx.fillStyle = `rgba(${secRgb}, 0.35)`;
            ctx.beginPath();
            ctx.arc(packet[0], packet[1], 4.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(packet[0], packet[1], 1.9, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      });

      const pointerPxX = cx + hoverX * (w / 2);
      const pointerPxY = cy + hoverY * (h / 2);

      CITY_XYZ.forEach((c, idx) => {
        const p = project(c[0], c[1], c[2], 1.005);
        if (p[2] <= 0) return;

        const nearPointer = hoverActive && Math.hypot(p[0] - pointerPxX, p[1] - pointerPxY) < 34;

        if (animate && (idx % 2 === 0 || nearPointer)) {
          const phase = (now * 0.0008 + idx * 0.25) % 1;
          ctx.strokeStyle =
            idx === 0
              ? `rgba(251, 113, 133, ${(1 - phase) * 0.55})`
              : `rgba(${nearPointer ? secRgb : accentRgb}, ${(1 - phase) * (nearPointer ? 0.78 : 0.5)})`;
          ctx.lineWidth = nearPointer ? 1.5 : 1;
          ctx.beginPath();
          ctx.arc(p[0], p[1], 2.5 + phase * (nearPointer ? 12 : 8.5), 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.fillStyle = idx === 0 ? 'rgb(251, 113, 133)' : nearPointer ? `rgb(${secRgb})` : `rgb(${accentRgb})`;
        ctx.beginPath();
        ctx.arc(p[0], p[1], nearPointer ? 3.4 : 2.4, 0, Math.PI * 2);
        ctx.fill();
        if ((R > 88 && p[2] > 0.35) || nearPointer) {
          ctx.fillStyle = isDark ? 'rgba(226, 232, 240, 0.94)' : 'rgba(15, 23, 42, 0.92)';
          ctx.font = nearPointer ? '600 11px "DM Sans", sans-serif' : '10px "DM Sans", sans-serif';
          ctx.fillText(CITIES[idx][0], p[0] + 6, p[1] - 4);
        }
      });
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      cv.removeEventListener('pointerdown', onDown);
      cv.removeEventListener('pointermove', onMove);
      cv.removeEventListener('pointerup', onUp);
      cv.removeEventListener('pointercancel', onUp);
      cv.removeEventListener('pointerleave', onLeave);
    };
  }, [size, themeKey, animate, colorMode]);

  return (
    <div
      className="relative flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      {/* Outer dotted telemetry halo */}
      <div
        className={`absolute -inset-2.5 rounded-full border border-dotted pointer-events-none ${
          animate ? 'animate-orbit-slow' : ''
        }`}
        style={{
          borderColor: 'rgb(var(--cs-accent-400) / 0.24)',
          animationDuration: '42s',
        }}
      />
      {/* Dashed primary satellite ring with bright orbital dot */}
      <div
        className={`absolute inset-0.5 rounded-full border border-dashed pointer-events-none ${
          animate ? 'animate-orbit-slow' : ''
        }`}
        style={{ borderColor: 'rgb(var(--cs-accent-400) / 0.34)' }}
      >
        <span
          className="absolute -top-1 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full shadow-md"
          style={{
            backgroundColor: 'rgb(var(--cs-accent-sec-400))',
            boxShadow: '0 0 8px rgb(var(--cs-accent-sec-400) / 0.85)',
          }}
        />
      </div>
      {/* Inner reverse fast radar arc */}
      <div
        className={`absolute inset-3 rounded-full border pointer-events-none ${
          animate ? 'animate-orbit-reverse' : ''
        }`}
        style={{
          borderColor: 'rgb(var(--cs-accent-sec-400) / 0.14)',
          borderTopColor: 'rgb(var(--cs-accent-sec-400) / 0.72)',
          animationDuration: '7s',
        }}
      />
      {/* Subtle conic radar sweep overlay */}
      {showRadar && animate && (
        <div
          aria-hidden="true"
          className="absolute inset-[14%] rounded-full pointer-events-none animate-orbit-slow opacity-60"
          style={{
            background:
              'conic-gradient(from 0deg, transparent 0deg 305deg, rgb(var(--cs-accent-sec-400) / 0.18) 360deg)',
            animationDuration: '5.5s',
          }}
        />
      )}
      <canvas
        ref={canvasRef}
        className="w-full h-full cursor-grab touch-pan-y relative z-10"
        role="img"
        aria-label="Interactive 3D security telemetry globe. Drag to rotate."
      />
    </div>
  );
}
