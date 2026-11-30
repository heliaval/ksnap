import { useCallback, useEffect, useRef } from 'react';
import { useSpring, type MotionValue } from 'motion/react';

export const TILT_SPRING = { stiffness: 220, damping: 24, mass: 0.6 };

export type Rect = { left: number; top: number; width: number; height: number };

const clamp = (v: number) => Math.min(1, Math.max(-1, v));

/** Lean in degrees toward (x, y), as tear-ticket's tilt; fades to 0 at `reach` px outside the rect. */
export function tiltFor(r: Rect, x: number, y: number, reach: number, max: number): { rx: number; ry: number } {
  const hw = r.width / 2;
  const hh = r.height / 2;
  const dx = x - (r.left + hw);
  const dy = y - (r.top + hh);
  const dist = Math.hypot(Math.max(0, Math.abs(dx) - hw), Math.max(0, Math.abs(dy) - hh));
  // Reach 0 leans only while the pointer is over the rect.
  if (dist > 0 && dist >= reach) return { rx: 0, ry: 0 };
  const k = dist ? max * (1 - dist / reach) : max;
  // `|| 0` turns -0 into 0.
  return {
    rx: -clamp(dy / Math.max(1, hh + reach)) * k || 0,
    ry: clamp(dx / Math.max(1, hw + reach)) * k || 0,
  };
}

const media = (q: string) => window.matchMedia?.(q).matches ?? false;

export function useProximityTilt<T extends HTMLElement>(
  max: number,
  reach = 120,
): { ref: (el: T | null) => void; rotateX: MotionValue<number>; rotateY: MotionValue<number> } {
  const rotateX = useSpring(0, TILT_SPRING);
  const rotateY = useSpring(0, TILT_SPRING);
  const el = useRef<T | null>(null);
  const ref = useCallback((node: T | null) => {
    el.current = node;
  }, []);

  useEffect(() => {
    if (max <= 0 || !media('(pointer: fine)') || media('(prefers-reduced-motion: reduce)')) return undefined;
    let frame = 0;
    let last: PointerEvent | null = null;
    const rest = () => {
      rotateX.set(0);
      rotateY.set(0);
    };
    const apply = () => {
      frame = 0;
      if (!el.current || !last) return;
      const t = tiltFor(el.current.getBoundingClientRect(), last.clientX, last.clientY, reach, max);
      rotateX.set(t.rx);
      rotateY.set(t.ry);
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      last = e;
      if (!frame) frame = requestAnimationFrame(apply);
    };
    // ponytail: one listener per card; move to a single shared listener if a library passes about 200 cards.
    window.addEventListener('pointermove', move);
    document.documentElement.addEventListener('pointerleave', rest);
    return () => {
      window.removeEventListener('pointermove', move);
      document.documentElement.removeEventListener('pointerleave', rest);
      cancelAnimationFrame(frame);
      rest();
    };
  }, [max, reach, rotateX, rotateY]);

  return { ref, rotateX, rotateY };
}
