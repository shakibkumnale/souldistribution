'use client';

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { clamp, OVERSCROLL_MAX_PX, prefersReducedMotion, rubberBand, TILT_MAX_DEG } from '@/lib/motion';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/* ── Smart page window helper (e.g. [1, '…', 4, 5, 6, '…', 12]) ─────────── */
function buildPageTokens(current, total) {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const tokens = [1];
  const left = Math.max(2, current - 1);
  const right = Math.min(total - 1, current + 1);
  if (left > 2) tokens.push('ellipsis-left');
  for (let p = left; p <= right; p += 1) tokens.push(p);
  if (right < total - 1) tokens.push('ellipsis-right');
  tokens.push(total);
  return tokens;
}

/**
 * GSAP-powered Corbel Pagination Bar with a gliding ink pill indicator,
 * smart ellipsis, Prev/Next buttons, optional page-size selector, and
 * smooth press squash feedback.
 */
export function GsapPagination({
  currentPage = 1,
  totalItems = 0,
  pageSize = 12,
  onPageChange,
  pageSizeOptions = [],
  onPageSizeChange,
  scrollTargetRef = null,
  className = '',
  label = 'Pagination',
}) {
  const totalPages = Math.max(1, Math.ceil(totalItems / Math.max(1, pageSize)));
  const page = clamp(Math.floor(Number(currentPage) || 1), 1, totalPages);
  const tokens = useMemo(() => buildPageTokens(page, totalPages), [page, totalPages]);

  const trackRef = useRef(null);
  const pillRef = useRef(null);
  const btnRefs = useRef(new Map());
  const firstRunRef = useRef(true);

  const glidePill = useCallback(
    (animate = true) => {
      const track = trackRef.current;
      const pill = pillRef.current;
      const activeBtn = btnRefs.current.get(page);
      if (!track || !pill || !activeBtn) return;

      const tr = track.getBoundingClientRect();
      const br = activeBtn.getBoundingClientRect();
      const targetX = br.left - tr.left;
      const targetW = br.width;
      const reduced = prefersReducedMotion();

      if (!animate || reduced || firstRunRef.current) {
        gsap.set(pill, { x: targetX, width: targetW, opacity: 1, scaleY: 1 });
        firstRunRef.current = false;
        return;
      }

      gsap.killTweensOf(pill);
      gsap.to(pill, {
        x: targetX,
        width: targetW,
        opacity: 1,
        duration: 0.62,
        delay: 0.03,
        ease: 'power3.out',
      });
      gsap.fromTo(
        pill,
        { scaleX: 1.12, scaleY: 0.9 },
        { scaleX: 1, scaleY: 1, duration: 0.72, delay: 0.03, ease: 'elastic.out(1, 0.68)' }
      );
    },
    [page]
  );

  useEffect(() => {
    const rafId = requestAnimationFrame(() => glidePill(true));
    return () => cancelAnimationFrame(rafId);
  }, [glidePill, tokens.length]);

  useEffect(() => {
    let rafId = 0;
    const onResize = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => glidePill(false));
    };
    window.addEventListener('resize', onResize);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
    };
  }, [glidePill]);

  if (totalItems === 0 || (totalPages <= 1 && !pageSizeOptions.length)) {
    return null;
  }

  const goTo = (nextPage) => {
    const clamped = clamp(nextPage, 1, totalPages);
    if (clamped === page) return;
    onPageChange?.(clamped);
    if (scrollTargetRef?.current) {
      requestAnimationFrame(() => {
        const el = scrollTargetRef.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        if (rect.top < 0 || rect.top > window.innerHeight * 0.7) {
          el.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
        }
      });
    }
  };

  const startIdx = (page - 1) * pageSize + 1;
  const endIdx = Math.min(totalItems, page * pageSize);

  return (
    <nav
      aria-label={label}
      className={`cb-pane flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-5 ${className}`}
    >
      <p className="cb-faint text-xs font-medium tabular-nums">
        Showing <b className="text-[var(--cb-text)]">{startIdx}–{endIdx}</b> of{' '}
        <b className="text-[var(--cb-text)]">{totalItems.toLocaleString('en-US')}</b>
      </p>

      {totalPages > 1 ? (
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => goTo(page - 1)}
            aria-label="Previous page"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[var(--cb-well)] text-[var(--cb-text)] transition-transform active:scale-90 disabled:cursor-not-allowed disabled:opacity-35"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>

          <div
            ref={trackRef}
            className="relative inline-flex items-center gap-0.5 rounded-full bg-[var(--cb-well)] p-1"
          >
            <span
              ref={pillRef}
              aria-hidden="true"
              className="pointer-events-none absolute left-0 top-1 bottom-1 rounded-full bg-[var(--cb-pill)] opacity-0"
            />
            {tokens.map((tok) => {
              if (typeof tok === 'string') {
                return (
                  <span key={tok} className="cb-faint px-1.5 text-xs select-none" aria-hidden="true">
                    …
                  </span>
                );
              }
              const active = tok === page;
              return (
                <button
                  key={tok}
                  ref={(el) => {
                    if (el) btnRefs.current.set(tok, el);
                    else btnRefs.current.delete(tok);
                  }}
                  type="button"
                  onClick={() => goTo(tok)}
                  aria-label={`Page ${tok}`}
                  aria-current={active ? 'page' : undefined}
                  className={`relative z-[1] inline-flex h-7 min-w-[28px] items-center justify-center rounded-full px-2 text-xs font-bold tabular-nums transition-colors active:scale-90 ${active ? 'text-[var(--cb-on-pill)]' : 'cb-muted hover:text-[var(--cb-text)]'
                    }`}
                >
                  {tok}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => goTo(page + 1)}
            aria-label="Next page"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[var(--cb-well)] text-[var(--cb-text)] transition-transform active:scale-90 disabled:cursor-not-allowed disabled:opacity-35"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {pageSizeOptions.length > 0 && typeof onPageSizeChange === 'function' ? (
        <label className="inline-flex items-center gap-2 text-xs cb-faint">
          <span>Per page</span>
          <select
            aria-label="Items per page"
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            className="cb-input h-8 w-auto rounded-full px-2.5 text-xs font-semibold"
          >
            {pageSizeOptions.map((sz) => (
              <option key={sz} value={sz}>
                {sz}
              </option>
            ))}
          </select>
        </label>
      ) : null}
    </nav>
  );
}

/**
 * GSAP-powered Horizontal Velocity Slider with:
 * - Native horizontal scroll + pointer drag momentum (without breaking links/clicks)
 * - Scroll-velocity card tilt/skew (rotateY + skewX clamped to ±maxTilt deg, elastic spring back)
 * - Elastic rubber-band overscroll past either end (max 60px, springing back smoothly)
 * - Gliding scroll-progress pill bar underneath
 */
export function GsapVelocitySlider({
  children,
  scrollRef: externalRef,
  onScrollState,
  className = '',
  trackClassName = '',
  maxTilt = TILT_MAX_DEG,
  maxOverscroll = OVERSCROLL_MAX_PX,
  showProgress = true,
}) {
  const internalRef = useRef(null);
  const scrollRef = externalRef || internalRef;
  const trackRef = useRef(null);
  const progressThumbRef = useRef(null);

  const lastScrollRef = useRef({ pos: 0, t: 0 });
  const pullRef = useRef(0);
  const dragRef = useRef({ active: false, moved: false, startX: 0, startScroll: 0, lastX: 0, lastT: 0, vx: 0 });
  const resetTimerRef = useRef(0);
  const [hasOverflow, setHasOverflow] = useState(false);

  const updateProgress = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const { scrollLeft, scrollWidth, clientWidth } = el;
    const maxScroll = Math.max(0, scrollWidth - clientWidth);
    const overflow = maxScroll > 6;
    setHasOverflow(overflow);
    onScrollState?.({
      canLeft: scrollLeft > 4,
      canRight: scrollLeft < maxScroll - 4,
      progress: maxScroll > 0 ? scrollLeft / maxScroll : 0,
    });
    if (progressThumbRef.current && overflow) {
      const thumbRatio = clamp(clientWidth / scrollWidth, 0.16, 0.85);
      const travel = 1 - thumbRatio;
      const pct = maxScroll > 0 ? scrollLeft / maxScroll : 0;
      gsap.set(progressThumbRef.current, {
        width: `${(thumbRatio * 100).toFixed(2)}%`,
        left: `${(pct * travel * 100).toFixed(2)}%`,
      });
    }
  }, [onScrollState, scrollRef]);

  useEffect(() => {
    updateProgress();
    window.addEventListener('resize', updateProgress);
    return () => window.removeEventListener('resize', updateProgress);
  }, [updateProgress, children]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return undefined;
    const ctx = gsap.context(() => { }, track);
    return () => {
      window.clearTimeout(resetTimerRef.current);
      ctx.revert();
    };
  }, []);

  const springReset = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    pullRef.current = 0;
    gsap.to(track, {
      x: 0,
      skewX: 0,
      rotateY: 0,
      duration: 0.92,
      ease: 'elastic.out(1, 0.62)',
      overwrite: 'auto',
    });
  }, []);

  const applyVelocityTilt = useCallback(
    (pxPerMs) => {
      if (prefersReducedMotion() || !trackRef.current) return;
      const clampedSkew = clamp(-pxPerMs * 2.2, -maxTilt, maxTilt);
      const clampedRY = clamp(pxPerMs * 2.6, -maxTilt, maxTilt);
      gsap.to(trackRef.current, {
        skewX: clampedSkew,
        rotateY: clampedRY,
        duration: 0.28,
        ease: 'power2.out',
        overwrite: 'auto',
      });
      window.clearTimeout(resetTimerRef.current);
      resetTimerRef.current = window.setTimeout(springReset, 135);
    },
    [maxTilt, springReset]
  );

  const onScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    updateProgress();
    const now = performance.now();
    const prev = lastScrollRef.current;
    if (prev.t > 0) {
      const dt = Math.max(8, now - prev.t);
      const vx = (el.scrollLeft - prev.pos) / dt;
      if (Math.abs(vx) > 0.08) applyVelocityTilt(vx);
    }
    lastScrollRef.current = { pos: el.scrollLeft, t: now };
  }, [applyVelocityTilt, scrollRef, updateProgress]);

  const onWheel = useCallback(
    (e) => {
      if (prefersReducedMotion()) return;
      const el = scrollRef.current;
      const track = trackRef.current;
      if (!el || !track) return;
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 0.5) return;

      const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
      const atStart = el.scrollLeft <= 1 && e.deltaX < 0;
      const atEnd = el.scrollLeft >= maxScroll - 1 && e.deltaX > 0;
      if (atStart || atEnd) {
        pullRef.current += -e.deltaX;
        gsap.set(track, { x: rubberBand(pullRef.current, maxOverscroll, 0.45) });
        window.clearTimeout(resetTimerRef.current);
        resetTimerRef.current = window.setTimeout(springReset, 120);
      }
    },
    [maxOverscroll, scrollRef, springReset]
  );

  const onPointerDown = useCallback(
    (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      const el = scrollRef.current;
      if (!el) return;
      dragRef.current = {
        active: true,
        moved: false,
        startX: e.clientX,
        startScroll: el.scrollLeft,
        lastX: e.clientX,
        lastT: performance.now(),
        vx: 0,
      };
    },
    [scrollRef]
  );

  const onPointerMove = useCallback(
    (e) => {
      const d = dragRef.current;
      const el = scrollRef.current;
      const track = trackRef.current;
      if (!d.active || !el || !track) return;

      const totalDx = e.clientX - d.startX;
      if (Math.abs(totalDx) > 6) d.moved = true;

      const now = performance.now();
      const dt = Math.max(8, now - d.lastT);
      d.vx = (e.clientX - d.lastX) / dt;
      d.lastX = e.clientX;
      d.lastT = now;

      const desired = d.startScroll - totalDx;
      const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
      if (desired < 0) {
        el.scrollLeft = 0;
        if (!prefersReducedMotion()) {
          pullRef.current = -desired;
          gsap.set(track, { x: rubberBand(pullRef.current, maxOverscroll, 0.5) });
        }
      } else if (desired > maxScroll) {
        el.scrollLeft = maxScroll;
        if (!prefersReducedMotion()) {
          pullRef.current = maxScroll - desired;
          gsap.set(track, { x: rubberBand(pullRef.current, maxOverscroll, 0.5) });
        }
      } else {
        el.scrollLeft = desired;
        if (!prefersReducedMotion()) {
          pullRef.current = 0;
          gsap.set(track, { x: 0 });
        }
      }
      applyVelocityTilt(-d.vx);
    },
    [applyVelocityTilt, maxOverscroll, scrollRef]
  );

  const endDrag = useCallback(() => {
    const d = dragRef.current;
    if (!d.active) return;
    d.active = false;
    const el = scrollRef.current;
    if (el && d.moved && Math.abs(d.vx) > 0.25 && !prefersReducedMotion()) {
      const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
      const target = clamp(el.scrollLeft - d.vx * 260, 0, maxScroll);
      gsap.to(el, {
        scrollLeft: target,
        duration: 0.85,
        ease: 'power3.out',
        onUpdate: updateProgress,
      });
    }
    springReset();
    // Reset click suppression on next frame
    window.setTimeout(() => {
      d.moved = false;
    }, 0);
  }, [scrollRef, springReset, updateProgress]);

  const onClickCapture = useCallback((e) => {
    if (dragRef.current.moved) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, []);

  // Touch elastic overscroll
  const touchRef = useRef({ lastX: 0, active: false });
  const onTouchStart = useCallback((e) => {
    const t = e.touches?.[0];
    if (!t) return;
    touchRef.current = { lastX: t.clientX, active: true };
  }, []);

  const onTouchMove = useCallback(
    (e) => {
      if (prefersReducedMotion() || !touchRef.current.active) return;
      const el = scrollRef.current;
      const track = trackRef.current;
      const t = e.touches?.[0];
      if (!el || !track || !t) return;
      const dx = t.clientX - touchRef.current.lastX;
      touchRef.current.lastX = t.clientX;
      const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
      if ((el.scrollLeft <= 1 && dx > 0) || (el.scrollLeft >= maxScroll - 1 && dx < 0) || pullRef.current !== 0) {
        pullRef.current += dx;
        gsap.set(track, { x: rubberBand(pullRef.current, maxOverscroll, 0.55) });
      }
    },
    [maxOverscroll, scrollRef]
  );

  return (
    <div className={className}>
      <div
        ref={scrollRef}
        onScroll={onScroll}
        onWheel={onWheel}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onPointerLeave={endDrag}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={() => {
          touchRef.current.active = false;
          springReset();
        }}
        onClickCapture={onClickCapture}
        className="overflow-x-auto scrollbar-hide cursor-grab active:cursor-grabbing"
        style={{ overscrollBehaviorX: 'contain', perspective: '960px' }}
      >
        <div
          ref={trackRef}
          className={`will-change-transform ${trackClassName}`}
          style={{ transformStyle: 'preserve-3d' }}
        >
          {children}
        </div>
      </div>

      {showProgress && hasOverflow ? (
        <div className="mt-3 flex justify-center" aria-hidden="true">
          <div className="relative h-1.5 w-32 overflow-hidden rounded-full bg-[var(--cb-well)] sm:w-44">
            <span
              ref={progressThumbRef}
              className="absolute top-0 bottom-0 left-0 rounded-full bg-[var(--cb-pill)] opacity-80"
              style={{ width: '28%' }}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}

/**
 * GSAP Slider-Velocity Feedback Readout: tilts & pops subtly based on how fast
 * the user drags a range input slider, then springs cleanly back to rest.
 */
export function useGsapSliderVelocity(maxTilt = 6) {
  const badgeRef = useRef(null);
  const lastRef = useRef({ val: 0, t: 0 });
  const resetRef = useRef(0);

  const onVelocityValue = useCallback(
    (value) => {
      const el = badgeRef.current;
      if (!el || prefersReducedMotion()) return;
      const now = performance.now();
      const prev = lastRef.current;
      if (prev.t > 0) {
        const dt = Math.max(10, now - prev.t);
        const dv = (Number(value) - prev.val) / dt;
        const normalized = clamp(dv * 0.0028, -1, 1);
        gsap.to(el, {
          rotateZ: clamp(normalized * maxTilt, -maxTilt, maxTilt),
          scale: 1 + Math.min(0.08, Math.abs(normalized) * 0.08),
          duration: 0.24,
          ease: 'power2.out',
          overwrite: 'auto',
        });
        window.clearTimeout(resetRef.current);
        resetRef.current = window.setTimeout(() => {
          gsap.to(el, {
            rotateZ: 0,
            scale: 1,
            duration: 0.78,
            ease: 'elastic.out(1, 0.6)',
            overwrite: 'auto',
          });
        }, 160);
      }
      lastRef.current = { val: Number(value), t: now };
    },
    [maxTilt]
  );

  useEffect(() => () => window.clearTimeout(resetRef.current), []);

  return { badgeRef, onVelocityValue };
}

/**
 * GSAP pointer-velocity tilt hook for cards & interactive surfaces.
 */
export function useGsapCardTilt({ maxTilt = TILT_MAX_DEG } = {}) {
  const ref = useRef(null);
  const lastRef = useRef({ x: 0, y: 0, t: 0 });
  const resetRef = useRef(0);

  const handlers = useMemo(() => {
    const reset = () => {
      if (!ref.current) return;
      gsap.to(ref.current, {
        rotateX: 0,
        rotateY: 0,
        y: 0,
        duration: 0.85,
        ease: 'elastic.out(1, 0.65)',
        overwrite: 'auto',
      });
    };
    return {
      onPointerMove: (e) => {
        if (!ref.current || prefersReducedMotion()) return;
        const now = performance.now();
        const prev = lastRef.current;
        if (prev.t > 0) {
          const dt = Math.max(8, now - prev.t);
          const vx = (e.clientX - prev.x) / dt;
          const vy = (e.clientY - prev.y) / dt;
          gsap.to(ref.current, {
            rotateY: clamp(vx * 5.2, -maxTilt, maxTilt),
            rotateX: clamp(-vy * 5.2, -maxTilt, maxTilt),
            y: e.pointerType === 'mouse' ? -2 : 0,
            duration: 0.24,
            ease: 'power2.out',
            overwrite: 'auto',
          });
          window.clearTimeout(resetRef.current);
          resetRef.current = window.setTimeout(reset, 140);
        }
        lastRef.current = { x: e.clientX, y: e.clientY, t: now };
      },
      onPointerLeave: () => {
        lastRef.current = { x: 0, y: 0, t: 0 };
        window.clearTimeout(resetRef.current);
        reset();
      },
    };
  }, [maxTilt]);

  useEffect(() => () => window.clearTimeout(resetRef.current), []);

  return { ref, handlers };
}

/**
 * GSAP animated numeric readout hook (smooth rolling transition on slider drag / preset jump).
 */
export function useGsapNumber(target, { duration = 0.42 } = {}) {
  const numTarget = Number(target) || 0;
  const [display, setDisplay] = useState(numTarget);
  const proxyRef = useRef({ val: numTarget });

  useEffect(() => {
    if (prefersReducedMotion()) {
      proxyRef.current.val = numTarget;
      setDisplay(numTarget);
      return undefined;
    }
    const tween = gsap.to(proxyRef.current, {
      val: numTarget,
      duration,
      ease: 'power3.out',
      onUpdate: () => setDisplay(proxyRef.current.val),
    });
    return () => tween.kill();
  }, [numTarget, duration]);

  return display;
}

/**
 * Tactile GSAP Velocity Range Slider:
 * - Full pointer drag capture (mouse + touch) + native keyboard/SR <input type="range">
 * - Velocity-driven thumb squash/stretch (scaleX/scaleY) + floating pill tilt/skew
 * - Elastic rubber-band overscroll past min/max ends
 * - Smooth inertial flick coasting on fast drag release
 * - Animated GSAP jump when presets or keyboard keys change the value
 */
export function GsapVelocityRange({
  id,
  label,
  value,
  min = 0,
  max = 100,
  step = 1,
  onChange,
  formatTooltip,
  ticks = [],
  compact = false,
  className = '',
}) {
  const trackWrapRef = useRef(null);
  const trackInnerRef = useRef(null);
  const fillRef = useRef(null);
  const thumbRef = useRef(null);
  const thumbCoreRef = useRef(null);
  const bubbleRef = useRef(null);
  const bubblePillRef = useRef(null);

  const [dragging, setDragging] = useState(false);
  const [hovered, setHovered] = useState(false);

  const stateRef = useRef({
    value: Number(value) || min,
    lastX: 0,
    lastT: 0,
    vx: 0, // px/ms
    overPull: 0,
    resetTimer: 0,
    coastTween: null,
  });

  const clampSnap = useCallback(
    (raw) => {
      const clamped = clamp(raw, min, max);
      const snapped = min + Math.round((clamped - min) / step) * step;
      return clamp(snapped, min, max);
    },
    [min, max, step]
  );

  const ratioOf = useCallback(
    (v) => (max > min ? clamp((Number(v) - min) / (max - min), 0, 1) : 0),
    [min, max]
  );

  const applyVisualPosition = useCallback(
    (ratio, { immediate = false } = {}) => {
      const fill = fillRef.current;
      const thumb = thumbRef.current;
      const bubble = bubbleRef.current;
      const wrap = trackWrapRef.current;
      if (!wrap) return;
      const pct = ratio * 100;
      const dur = immediate || prefersReducedMotion() ? 0 : 0.36;
      const ease = 'power3.out';

      if (fill) {
        if (dur === 0) gsap.set(fill, { scaleX: ratio });
        else gsap.to(fill, { scaleX: ratio, duration: dur, ease, overwrite: 'auto' });
      }
      if (thumb) {
        if (dur === 0) gsap.set(thumb, { left: `${pct}%` });
        else gsap.to(thumb, { left: `${pct}%`, duration: dur, ease, overwrite: 'auto' });
      }
      if (bubble) {
        if (dur === 0) gsap.set(bubble, { left: `${pct}%` });
        else gsap.to(bubble, { left: `${pct}%`, duration: dur, ease, overwrite: 'auto' });
      }
    },
    []
  );

  const triggerVelocityImpulse = useCallback((pxPerMs) => {
    if (prefersReducedMotion()) return;
    const mag = Math.min(1.6, Math.abs(pxPerMs));
    const dir = pxPerMs >= 0 ? 1 : -1;

    if (thumbCoreRef.current) {
      gsap.to(thumbCoreRef.current, {
        scaleX: 1 + Math.min(0.42, mag * 0.28),
        scaleY: 1 - Math.min(0.18, mag * 0.12),
        duration: 0.16,
        ease: 'power2.out',
        overwrite: 'auto',
      });
    }
    if (bubblePillRef.current) {
      gsap.to(bubblePillRef.current, {
        rotateZ: clamp(dir * mag * 11, -12, 12),
        skewX: clamp(-dir * mag * 9, -10, 10),
        scale: 1 + Math.min(0.1, mag * 0.06),
        duration: 0.18,
        ease: 'power2.out',
        overwrite: 'auto',
      });
    }
  }, []);

  const springRest = useCallback(() => {
    stateRef.current.vx = 0;
    stateRef.current.overPull = 0;
    if (prefersReducedMotion()) {
      if (trackInnerRef.current) gsap.set(trackInnerRef.current, { x: 0, scaleX: 1 });
      if (thumbCoreRef.current) gsap.set(thumbCoreRef.current, { scaleX: 1, scaleY: 1 });
      if (bubblePillRef.current) gsap.set(bubblePillRef.current, { rotateZ: 0, skewX: 0, scale: 1 });
      return;
    }
    if (trackInnerRef.current) {
      gsap.to(trackInnerRef.current, {
        x: 0,
        scaleX: 1,
        duration: 0.85,
        ease: 'elastic.out(1, 0.56)',
        overwrite: 'auto',
      });
    }
    if (thumbCoreRef.current) {
      gsap.to(thumbCoreRef.current, {
        scaleX: 1,
        scaleY: 1,
        duration: 0.72,
        ease: 'elastic.out(1, 0.58)',
        overwrite: 'auto',
      });
    }
    if (bubblePillRef.current) {
      gsap.to(bubblePillRef.current, {
        rotateZ: 0,
        skewX: 0,
        scale: 1,
        duration: 0.88,
        ease: 'elastic.out(1, 0.52)',
        overwrite: 'auto',
      });
    }
  }, []);

  // Sync visual track when parent value changes (e.g. preset click or keyboard)
  useIsomorphicLayoutEffect(() => {
    const prev = stateRef.current.value;
    const next = Number(value) || min;
    stateRef.current.value = next;
    applyVisualPosition(ratioOf(next), { immediate: dragging });

    if (!dragging && prev !== next && !prefersReducedMotion()) {
      const span = Math.max(1, max - min);
      const jumpRatio = (next - prev) / span;
      triggerVelocityImpulse(clamp(jumpRatio * 2.2, -1.6, 1.6));
      window.clearTimeout(stateRef.current.resetTimer);
      stateRef.current.resetTimer = window.setTimeout(springRest, 170);
    }
  }, [value, min, max, dragging, ratioOf, applyVisualPosition, triggerVelocityImpulse, springRest]);

  useEffect(() => () => {
    window.clearTimeout(stateRef.current.resetTimer);
    stateRef.current.coastTween?.kill();
  }, []);

  const updateFromClientX = useCallback(
    (clientX, { trackVelocity = true } = {}) => {
      const wrap = trackWrapRef.current;
      if (!wrap) return;
      const rect = wrap.getBoundingClientRect();
      const width = Math.max(1, rect.width);
      const rawPx = clientX - rect.left;
      const rawRatio = rawPx / width;
      const clampedRatio = clamp(rawRatio, 0, 1);

      // Rubber-band stretch when dragging past min or max
      if (!prefersReducedMotion() && trackInnerRef.current) {
        if (rawRatio < 0) {
          const pull = rawPx;
          gsap.set(trackInnerRef.current, {
            x: rubberBand(pull, 18, 0.55),
            scaleX: 1 + Math.min(0.035, Math.abs(pull) * 0.0005),
          });
        } else if (rawRatio > 1) {
          const pull = rawPx - width;
          gsap.set(trackInnerRef.current, {
            x: rubberBand(pull, 18, 0.55),
            scaleX: 1 + Math.min(0.035, Math.abs(pull) * 0.0005),
          });
        } else {
          gsap.set(trackInnerRef.current, { x: 0, scaleX: 1 });
        }
      }

      if (trackVelocity) {
        const now = performance.now();
        const dt = Math.max(8, now - (stateRef.current.lastT || now - 16));
        const vx = (clientX - (stateRef.current.lastX || clientX)) / dt;
        // Blend velocity slightly for smoother feel across mouse polling rates
        stateRef.current.vx = stateRef.current.vx * 0.45 + vx * 0.55;
        stateRef.current.lastX = clientX;
        stateRef.current.lastT = now;
        if (Math.abs(stateRef.current.vx) > 0.04) {
          triggerVelocityImpulse(stateRef.current.vx);
        }
        window.clearTimeout(stateRef.current.resetTimer);
        stateRef.current.resetTimer = window.setTimeout(springRest, 120);
      }

      const nextVal = clampSnap(min + clampedRatio * (max - min));
      stateRef.current.value = nextVal;
      applyVisualPosition(clampedRatio, { immediate: true });
      if (nextVal !== value) {
        onChange?.(nextVal);
      }
    },
    [min, max, value, clampSnap, onChange, applyVisualPosition, triggerVelocityImpulse, springRest]
  );

  const handlePointerDown = (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    stateRef.current.coastTween?.kill();
    stateRef.current.lastX = e.clientX;
    stateRef.current.lastT = performance.now();
    stateRef.current.vx = 0;
    setDragging(true);
    e.currentTarget.setPointerCapture?.(e.pointerId);
    updateFromClientX(e.clientX, { trackVelocity: false });
    if (!prefersReducedMotion() && thumbCoreRef.current) {
      gsap.to(thumbCoreRef.current, { scaleX: 1.24, scaleY: 0.9, duration: 0.16, ease: 'power2.out', overwrite: 'auto' });
    }
  };

  const handlePointerMove = (e) => {
    if (!dragging) return;
    updateFromClientX(e.clientX, { trackVelocity: true });
  };

  const handlePointerUp = (e) => {
    if (!dragging) return;
    setDragging(false);
    e.currentTarget.releasePointerCapture?.(e.pointerId);

    // Inertial flick coasting on fast release
    const wrap = trackWrapRef.current;
    const vx = stateRef.current.vx;
    if (wrap && !prefersReducedMotion() && Math.abs(vx) > 0.45) {
      const width = Math.max(1, wrap.getBoundingClientRect().width);
      const projectedRatio = clamp(ratioOf(stateRef.current.value) + (vx * 110) / width, 0, 1);
      const targetVal = clampSnap(min + projectedRatio * (max - min));
      if (targetVal !== stateRef.current.value) {
        const proxy = { v: stateRef.current.value };
        stateRef.current.coastTween = gsap.to(proxy, {
          v: targetVal,
          duration: 0.52,
          ease: 'power3.out',
          onUpdate: () => {
            const snapped = clampSnap(proxy.v);
            stateRef.current.value = snapped;
            applyVisualPosition(ratioOf(snapped), { immediate: true });
            onChange?.(snapped);
          },
          onComplete: springRest,
        });
        return;
      }
    }

    springRest();
  };

  const displayBubble =
    typeof formatTooltip === 'function' ? formatTooltip(value) : String(value);

  return (
    <div className={`select-none ${className}`}>
      <div
        ref={trackWrapRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => setHovered(false)}
        className={`relative flex touch-none items-center cursor-grab active:cursor-grabbing ${compact ? 'h-9 pt-2' : 'h-12 pt-3'
          }`}
      >
        {/* Native range input for full keyboard & screen-reader accessibility */}
        <input
          id={id}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          aria-label={label}
          onChange={(e) => onChange?.(clampSnap(Number(e.target.value)))}
          className="peer sr-only"
        />

        <div
          ref={trackInnerRef}
          className="relative w-full origin-center rounded-full peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-8 peer-focus-visible:outline-[var(--cb-pill)] will-change-transform"
        >
          {/* Floating velocity-tilted value pill */}
          <div
            ref={bubbleRef}
            aria-hidden="true"
            className="pointer-events-none absolute -top-9 z-10 -translate-x-1/2"
            style={{ left: `${ratioOf(value) * 100}%` }}
          >
            <div
              ref={bubblePillRef}
              className={`origin-bottom whitespace-nowrap rounded-full bg-[var(--cb-pill)] px-2.5 py-1 text-[11px] font-bold tabular-nums text-[var(--cb-on-pill)] shadow-[0_8px_20px_rgba(0,0,0,0.22)] transition-opacity duration-200 will-change-transform ${dragging || hovered ? 'opacity-100' : 'opacity-0'
                }`}
            >
              {displayBubble}
            </div>
          </div>

          {/* Track Background */}
          <div
            className={`relative w-full overflow-hidden rounded-full bg-[var(--cb-well)] shadow-[inset_0_1px_2px_rgba(0,0,0,0.12)] ${compact ? 'h-2' : 'h-2.5'
              }`}
          >
            <div
              ref={fillRef}
              className="h-full w-full origin-left rounded-full bg-[var(--cb-pill)] will-change-transform"
              style={{ transform: `scaleX(${ratioOf(value)})` }}
            />
          </div>

          {/* Velocity-squash Thumb */}
          <div
            ref={thumbRef}
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${ratioOf(value) * 100}%` }}
          >
            <div
              ref={thumbCoreRef}
              className={`rounded-full border-2 border-[var(--cb-surface)] bg-[var(--cb-pill)] shadow-[0_4px_14px_rgba(0,0,0,0.28)] transition-shadow duration-200 will-change-transform ${compact ? 'h-5 w-5' : 'h-6 w-6'
                } ${dragging
                  ? 'shadow-[0_0_0_6px_rgba(128,128,128,0.2),0_8px_20px_rgba(0,0,0,0.32)]'
                  : 'group-hover:shadow-[0_0_0_4px_rgba(128,128,128,0.14)]'
                }`}
            />
          </div>
        </div>
      </div>

      {/* Optional subtle tick labels */}
      {ticks.length > 0 ? (
        <div className="mt-0.5 flex justify-between text-[11px] font-medium tabular-nums cb-faint">
          {ticks.map((t) => (
            <button
              key={t.value}
              type="button"
              onClick={() => onChange?.(t.value)}
              className={`rounded px-1 py-0.5 transition-colors hover:text-[var(--cb-text)] ${value === t.value ? 'font-bold text-[var(--cb-text)]' : ''
                }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
