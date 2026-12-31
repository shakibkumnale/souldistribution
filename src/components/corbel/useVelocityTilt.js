'use client';

import { useCallback, useEffect, useRef } from 'react';
import { animate, useMotionValue, useReducedMotion } from 'motion/react';
import { SPRING_SOFT, TILT_MAX_DEG, clamp } from '@/lib/motion';

/**
 * Tracks pointer velocity (mouse & touch) and optional scroll velocity,
 * driving GPU-composited rotateX/rotateY motion values clamped to [-maxTilt, maxTilt]
 * that spring back to 0 when movement stops.
 */
export function useVelocityTilt({
  maxTilt = TILT_MAX_DEG,
  pointerFactor = 6.5,
  scrollFactor = 0.14,
  idleMs = 95,
  disabled = false,
} = {}) {
  const reduced = useReducedMotion();
  const rotateX = useMotionValue(0);
  const rotateY = useMotionValue(0);
  const liftY = useMotionValue(0);
  const lastPointerRef = useRef({ x: 0, y: 0, t: 0 });
  const idleTimerRef = useRef(0);
  const clampedMax = Math.min(TILT_MAX_DEG, Math.max(0, Number(maxTilt) || 0));

  const springBack = useCallback(() => {
    animate(rotateX, 0, SPRING_SOFT);
    animate(rotateY, 0, SPRING_SOFT);
    animate(liftY, 0, SPRING_SOFT);
  }, [rotateX, rotateY, liftY]);

  const scheduleReset = useCallback(() => {
    window.clearTimeout(idleTimerRef.current);
    idleTimerRef.current = window.setTimeout(springBack, idleMs);
  }, [idleMs, springBack]);

  const onPointerMove = useCallback(
    (e) => {
      if (disabled || reduced || clampedMax <= 0) return;
      const now = performance.now();
      const prev = lastPointerRef.current;

      if (prev.t > 0) {
        const dt = Math.max(8, now - prev.t);
        const vx = (e.clientX - prev.x) / dt; // px/ms
        const vy = (e.clientY - prev.y) / dt;
        const targetRY = clamp(vx * pointerFactor, -clampedMax, clampedMax);
        const targetRX = clamp(-vy * pointerFactor, -clampedMax, clampedMax);
        animate(rotateY, targetRY, SPRING_SOFT);
        animate(rotateX, targetRX, SPRING_SOFT);
        if (e.pointerType === 'mouse') {
          animate(liftY, -2, SPRING_SOFT);
        }
        scheduleReset();
      }

      lastPointerRef.current = { x: e.clientX, y: e.clientY, t: now };
    },
    [disabled, reduced, clampedMax, pointerFactor, rotateX, rotateY, liftY, scheduleReset]
  );

  const onPointerLeave = useCallback(() => {
    lastPointerRef.current = { x: 0, y: 0, t: 0 };
    window.clearTimeout(idleTimerRef.current);
    springBack();
  }, [springBack]);

  const onPointerCancel = onPointerLeave;

  const applyScrollVelocity = useCallback(
    (dx = 0, dy = 0) => {
      if (disabled || reduced || clampedMax <= 0) return;
      if (Math.abs(dx) > 0.25) {
        animate(rotateY, clamp(-dx * scrollFactor, -clampedMax, clampedMax), SPRING_SOFT);
      }
      if (Math.abs(dy) > 0.25) {
        animate(rotateX, clamp(dy * scrollFactor, -clampedMax, clampedMax), SPRING_SOFT);
      }
      scheduleReset();
    },
    [disabled, reduced, clampedMax, scrollFactor, rotateX, rotateY, scheduleReset]
  );

  useEffect(() => {
    return () => {
      window.clearTimeout(idleTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (reduced || disabled) {
      rotateX.set(0);
      rotateY.set(0);
      liftY.set(0);
    }
  }, [reduced, disabled, rotateX, rotateY, liftY]);

  return {
    rotateX,
    rotateY,
    liftY,
    applyScrollVelocity,
    handlers: {
      onPointerMove,
      onPointerLeave,
      onPointerUp: onPointerLeave,
      onPointerCancel,
    },
  };
}
