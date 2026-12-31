'use client';

import { useCallback, useEffect, useRef } from 'react';
import { animate, useMotionValue, useReducedMotion } from 'motion/react';
import { OVERSCROLL_MAX_PX, SPRING_SOFT, rubberBand } from '@/lib/motion';

/**
 * Elastic rubber-band overscroll hook for horizontal ('x') or vertical ('y')
 * scrollable containers. Keeps native scrolling untouched with
 * overscroll-behavior: contain, stretches up to maxPx (60px) past either end,
 * and springs smoothly back to 0 on release.
 */
export function useElasticOverscroll({
  axis = 'x',
  maxPx = OVERSCROLL_MAX_PX,
  scrollRef: externalRef,
  onScrollDelta,
} = {}) {
  const reduced = useReducedMotion();
  const internalRef = useRef(null);
  const scrollRef = externalRef || internalRef;
  const offset = useMotionValue(0);
  const rawPullRef = useRef(0);
  const resetTimerRef = useRef(0);
  const touchRef = useRef({ active: false, lastPos: 0, startCross: 0, startMain: 0 });
  const lastScrollRef = useRef(0);

  const springToRest = useCallback(() => {
    rawPullRef.current = 0;
    window.clearTimeout(resetTimerRef.current);
    animate(offset, 0, SPRING_SOFT);
  }, [offset]);

  const scheduleSpringBack = useCallback(
    (delay = 140) => {
      window.clearTimeout(resetTimerRef.current);
      resetTimerRef.current = window.setTimeout(springToRest, delay);
    },
    [springToRest]
  );

  const onScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const pos = axis === 'x' ? el.scrollLeft : el.scrollTop;
    const delta = pos - lastScrollRef.current;
    lastScrollRef.current = pos;
    onScrollDelta?.(delta, el);
  }, [axis, onScrollDelta, scrollRef]);

  const onWheel = useCallback(
    (e) => {
      if (reduced) return;
      const el = scrollRef.current;
      if (!el) return;

      const mainDelta = axis === 'x' ? e.deltaX : e.deltaY;
      const crossDelta = axis === 'x' ? e.deltaY : e.deltaX;
      if (Math.abs(mainDelta) <= Math.abs(crossDelta) || Math.abs(mainDelta) < 0.5) return;

      const maxScroll =
        axis === 'x'
          ? Math.max(0, el.scrollWidth - el.clientWidth)
          : Math.max(0, el.scrollHeight - el.clientHeight);
      const pos = axis === 'x' ? el.scrollLeft : el.scrollTop;
      const atStart = pos <= 1 && mainDelta < 0;
      const atEnd = pos >= maxScroll - 1 && mainDelta > 0;

      if (atStart || atEnd) {
        rawPullRef.current += -mainDelta;
        offset.set(rubberBand(rawPullRef.current, maxPx, 0.45));
        scheduleSpringBack(130);
      } else if (rawPullRef.current !== 0) {
        springToRest();
      }
    },
    [axis, maxPx, offset, reduced, scheduleSpringBack, scrollRef, springToRest]
  );

  const onTouchStart = useCallback(
    (e) => {
      const t = e.touches?.[0];
      if (!t) return;
      window.clearTimeout(resetTimerRef.current);
      const mainPos = axis === 'x' ? t.clientX : t.clientY;
      const crossPos = axis === 'x' ? t.clientY : t.clientX;
      touchRef.current = {
        active: true,
        lastPos: mainPos,
        startMain: mainPos,
        startCross: crossPos,
      };
      rawPullRef.current = 0;
    },
    [axis]
  );

  const onTouchMove = useCallback(
    (e) => {
      if (reduced || !touchRef.current.active) return;
      const el = scrollRef.current;
      const t = e.touches?.[0];
      if (!el || !t) return;

      const mainPos = axis === 'x' ? t.clientX : t.clientY;
      const crossPos = axis === 'x' ? t.clientY : t.clientX;
      const mainShift = Math.abs(mainPos - touchRef.current.startMain);
      const crossShift = Math.abs(crossPos - touchRef.current.startCross);
      if (crossShift > mainShift * 1.2 && rawPullRef.current === 0) return;

      const fingerDelta = mainPos - touchRef.current.lastPos;
      touchRef.current.lastPos = mainPos;

      const maxScroll =
        axis === 'x'
          ? Math.max(0, el.scrollWidth - el.clientWidth)
          : Math.max(0, el.scrollHeight - el.clientHeight);
      const pos = axis === 'x' ? el.scrollLeft : el.scrollTop;
      const pullingStart = pos <= 1 && fingerDelta > 0;
      const pullingEnd = pos >= maxScroll - 1 && fingerDelta < 0;

      if (pullingStart || pullingEnd || rawPullRef.current !== 0) {
        rawPullRef.current += fingerDelta;
        offset.set(rubberBand(rawPullRef.current, maxPx, 0.55));
      }
    },
    [axis, maxPx, offset, reduced, scrollRef]
  );

  const onTouchEnd = useCallback(() => {
    touchRef.current.active = false;
    springToRest();
  }, [springToRest]);

  useEffect(() => {
    return () => {
      window.clearTimeout(resetTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (reduced) {
      rawPullRef.current = 0;
      offset.set(0);
    }
  }, [reduced, offset]);

  return {
    scrollRef,
    offset,
    handlers: {
      onScroll,
      onWheel,
      onTouchStart,
      onTouchMove,
      onTouchEnd,
      onTouchCancel: onTouchEnd,
    },
  };
}
