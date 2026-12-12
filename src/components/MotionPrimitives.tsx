import { useEffect, useRef, useState, type ReactNode } from 'react';
import { motion, useInView } from 'motion/react';

export const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const;

/**
 * Interactive card that tracks cursor coordinates using compositor-friendly CSS vars
 * so hovering illuminates a subtle radial spotlight matching the active palette.
 */
export function SpotlightCard({
  children,
  className = '',
  asButton = false,
  onClick,
  type = 'button',
}: {
  children: ReactNode;
  className?: string;
  asButton?: boolean;
  onClick?: () => void;
  type?: 'button' | 'submit' | 'reset';
}) {
  const ref = useRef<HTMLDivElement & HTMLButtonElement>(null);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    el.style.setProperty('--mx', `${x}px`);
    el.style.setProperty('--my', `${y}px`);

    if (
      !asButton &&
      rect.width > 0 &&
      rect.height > 0 &&
      typeof window !== 'undefined' &&
      window.matchMedia('(pointer: fine)').matches &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      const px = x / rect.width - 0.5;
      const py = y / rect.height - 0.5;
      el.style.setProperty('--tilt-x', `${(-py * 3.8).toFixed(2)}deg`);
      el.style.setProperty('--tilt-y', `${(px * 3.8).toFixed(2)}deg`);
    }
  };

  const handlePointerLeave = () => {
    const el = ref.current;
    if (!el || asButton) return;
    el.style.setProperty('--tilt-x', '0deg');
    el.style.setProperty('--tilt-y', '0deg');
  };

  if (asButton) {
    return (
      <motion.button
        ref={ref as React.RefObject<HTMLButtonElement>}
        type={type}
        onClick={onClick}
        onPointerMove={handlePointerMove}
        whileHover={{ y: -3 }}
        whileTap={{ scale: 0.99 }}
        transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
        className={`surface-panel surface-panel-interactive spotlight-card ${className}`}
      >
        {children}
      </motion.button>
    );
  }

  return (
    <div
      ref={ref as React.RefObject<HTMLDivElement>}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`surface-panel spotlight-card spotlight-tilt ${className}`}
    >
      {children}
    </div>
  );
}

/**
 * Smoothly animates an integer counter from 0 (or previous value) to target value.
 */
export function AnimatedNumber({
  value,
  durationMs = 650,
  className = '',
}: {
  value: number;
  durationMs?: number;
  className?: string;
}) {
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(0);
  const elRef = useRef<HTMLSpanElement | null>(null);
  const inView = useInView(elRef, { once: true });

  useEffect(() => {
    if (!inView) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setDisplay(value);
      prevRef.current = value;
      return;
    }

    const startVal = prevRef.current;
    const delta = value - startVal;
    if (delta === 0) {
      setDisplay(value);
      return;
    }

    let rafId = 0;
    const startTime = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(startVal + delta * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        prevRef.current = value;
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, durationMs, inView]);

  return (
    <span ref={elRef} className={`tabular-nums ${className}`}>
      {display}
    </span>
  );
}

const SCRAMBLE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=';

/**
 * Brief cryptographic scramble-reveal text for generated passwords or cipher previews.
 */
export function CipherText({
  text,
  className = '',
}: {
  text: string;
  className?: string;
}) {
  const [shown, setShown] = useState(text);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !text) {
      setShown(text);
      return;
    }

    let frame = 0;
    const totalFrames = 12;
    const interval = window.setInterval(() => {
      frame += 1;
      const revealedCount = Math.floor((frame / totalFrames) * text.length);
      const scrambled = text
        .split('')
        .map((ch, idx) => {
          if (idx < revealedCount || ch === ' ') return ch;
          return SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)];
        })
        .join('');
      setShown(scrambled);
      if (frame >= totalFrames) {
        window.clearInterval(interval);
        setShown(text);
      }
    }, 24);

    return () => window.clearInterval(interval);
  }, [text]);

  return <span className={className}>{shown}</span>;
}

export function StaggerGrid({
  children,
  className = '',
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.1 }}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: 0.06,
            delayChildren: delay,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 14 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.38, ease: EASE_OUT_EXPO },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
