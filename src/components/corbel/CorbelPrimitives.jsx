'use client';

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import Link from 'next/link';
import {
  AnimatePresence,
  animate,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
} from 'motion/react';
import { ArrowUp, ChevronDown, Info, Moon, Sun, X } from 'lucide-react';
import {
  BACKDROP_VARIANTS,
  CROSSFADE,
  EXPO_EASE,
  FADE,
  MODAL_VARIANTS,
  OVERSCROLL_MAX_PX,
  POPOVER_VARIANTS,
  PRESS_SCALE,
  REDUCED_FADE,
  SHEET_VARIANTS,
  SKELETON_SKIP_MS,
  SPRING_SNAPPY,
  SPRING_SOFT,
  STAGGER_DELAY_S,
  TILT_MAX_DEG,
  TOGGLE_SQUASH_Y,
  TOGGLE_STRETCH_X,
  computeOriginFromRect,
} from '@/lib/motion';
import { useVelocityTilt } from './useVelocityTilt';
import { useElasticOverscroll } from './useElasticOverscroll';

const MotionLink = motion.create(Link);

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export function CorbelLogo({ className = '' }) {
  return (
    <img
      src="/images/soul-logo.webp"
      alt="Soul Distribution"
      width={64}
      height={64}
      className={`h-full w-full rounded-[inherit] object-cover ${className}`}
    />
  );
}

export function formatMoney(n) {
  const num = Number(n) || 0;
  if (Math.abs(num) > 0 && Math.abs(num) < 0.01) return `$${num.toFixed(4)}`;
  if (Math.abs(num) > 0 && Math.abs(num) < 10) {
    return `$${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  return `$${Math.round(num).toLocaleString('en-US')}`;
}

export function formatMoneyDetailed(n) {
  const num = Number(n) || 0;
  if (Math.abs(num) > 0 && Math.abs(num) < 0.01) return `$${num.toFixed(4)}`;
  return `$${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function formatCompactNumber(n) {
  const num = Number(n) || 0;
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
  if (num >= 10000) return `${(num / 1000).toFixed(1)}K`;
  return Math.round(num).toLocaleString('en-US');
}

export function formatInt(n) {
  return Math.round(Number(n) || 0).toLocaleString('en-US');
}

export function initialsOf(name = '') {
  return (
    String(name)
      .replace(/&/g, '')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w.charAt(0).toUpperCase())
      .join('') || 'SD'
  );
}

export function hueOf(str = '') {
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) % 360;
  }
  return Math.abs(hash);
}

/**
 * Displays numeric value immediately on SSR (SEO/LCP safe), smoothly interpolates
 * on dynamic updates, and optionally counts up once from 0 when revealed.
 */
export function CorbelCount({
  value = 0,
  format = formatInt,
  className = '',
  countOnMount = false,
}) {
  const target = Number(value) || 0;
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.2 });
  const reduced = useReducedMotion();
  const [display, setDisplay] = useState(target);
  const prevRef = useRef(target);
  const didMountCountRef = useRef(false);
  const motionVal = useMotionValue(target);

  useEffect(() => {
    const unsub = motionVal.on('change', (v) => setDisplay(v));
    return () => unsub();
  }, [motionVal]);

  useEffect(() => {
    if (reduced) {
      prevRef.current = target;
      didMountCountRef.current = true;
      motionVal.set(target);
      setDisplay(target);
      return;
    }

    if (countOnMount && !didMountCountRef.current) {
      if (!inView) return;
      didMountCountRef.current = true;
      prevRef.current = target;
      if (target === 0) {
        motionVal.set(0);
        return;
      }
      motionVal.set(0);
      const ctrl = animate(motionVal, target, { duration: 0.72, ease: EXPO_EASE });
      return () => ctrl.stop();
    }

    const start = prevRef.current;
    if (start === target) {
      motionVal.set(target);
      setDisplay(target);
      return;
    }
    prevRef.current = target;
    const ctrl = animate(motionVal, target, { duration: 0.52, ease: EXPO_EASE });
    return () => ctrl.stop();
  }, [target, countOnMount, inView, reduced, motionVal]);

  return (
    <span ref={ref} className={className}>
      {format(display)}
    </span>
  );
}

const FORMATTERS = {
  int: formatInt,
  compact: formatCompactNumber,
  money: formatMoney,
  moneyDetailed: formatMoneyDetailed,
  percent: (n) => `${Math.round(Number(n) || 0)}%`,
  plus: (n) => `${Math.round(Number(n) || 0)}+`,
};

/** Rolling digit strip odometer from Corbel */
export function CorbelOdometer({ value = 0, format = null, formatType = 'int' }) {
  const activeFormat =
    typeof format === 'function' ? format : FORMATTERS[formatType] || formatInt;
  const s = activeFormat(Number(value) || 0);
  return (
    <span className="inline-flex h-[1.3em] overflow-hidden leading-[1.3]" aria-label={s}>
      {[...s].map((ch, i) =>
        /\d/.test(ch) ? (
          <span
            key={s.length - i}
            aria-hidden="true"
            className="inline-block h-[1.3em] w-[0.62em] overflow-hidden text-center"
          >
            <span
              className="flex flex-col transition-transform duration-700"
              style={{
                transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
                transform: `translate3d(0, ${-Number(ch) * 1.3}em, 0)`,
              }}
            >
              {'0123456789'.split('').map((d) => (
                <span key={d} className="h-[1.3em]">
                  {d}
                </span>
              ))}
            </span>
          </span>
        ) : (
          <span key={`sep-${s.length - i}`} aria-hidden="true">
            {ch}
          </span>
        )
      )}
    </span>
  );
}

export function CorbelDelta({ value = 0, points = false, suffix = '%' }) {
  const num = Number(value) || 0;
  const down = num < 0;
  const absTxt = points
    ? `${Math.abs(num).toFixed(1)} pt`
    : `${Math.abs(num * 100).toFixed(1)}${suffix}`;

  return (
    <span className={`cb-delta ${down ? 'is-down' : ''}`}>
      <ArrowUp size={12} strokeWidth={2.4} aria-hidden="true" />
      <span className="sr-only">{down ? 'down ' : 'up '}</span>
      {absTxt}
    </span>
  );
}

export function CorbelInfoDot({ text }) {
  if (!text) return null;
  return (
    <span
      className="cb-faint inline-grid place-items-center rounded-full transition-colors hover:text-[var(--cb-text)]"
      tabIndex={0}
      role="note"
      aria-label={text}
      title={text}
    >
      <Info size={14} aria-hidden="true" />
    </span>
  );
}

export function CorbelAvatar({ name = '', initials, size = 36, ring = false, image = '' }) {
  const hue = hueOf(name || initials || 'SD');
  const label = initials || initialsOf(name);

  if (image) {
    return (
      <img
        src={image}
        alt={name || label}
        width={size}
        height={size}
        className="flex-none rounded-full object-cover"
        style={{
          width: size,
          height: size,
          boxShadow: ring ? '0 0 0 2px var(--cb-bg)' : undefined,
        }}
      />
    );
  }

  return (
    <span
      className="cb-av"
      style={{
        '--h': String(hue),
        width: size,
        height: size,
        fontSize: size <= 28 ? 11 : 12,
        boxShadow: ring ? '0 0 0 2px var(--cb-bg)' : undefined,
      }}
      aria-hidden="true"
    >
      {label}
    </span>
  );
}

/** Smooth rotating/scaling Sun ↔ Moon theme toggle icon */
export function CorbelThemeToggleIcon({ isDark = false, size = 16 }) {
  const reduced = useReducedMotion();
  return (
    <span className="relative inline-grid place-items-center" style={{ width: size, height: size }}>
      <AnimatePresence mode="popLayout" initial={false}>
        {isDark ? (
          <motion.span
            key="sun"
            initial={reduced ? { opacity: 0 } : { opacity: 0, rotate: -70, scale: 0.6 }}
            animate={{ opacity: 1, rotate: 0, scale: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, rotate: 70, scale: 0.6 }}
            transition={reduced ? REDUCED_FADE : SPRING_SNAPPY}
            className="inline-flex"
          >
            <Sun size={size} aria-hidden="true" />
          </motion.span>
        ) : (
          <motion.span
            key="moon"
            initial={reduced ? { opacity: 0 } : { opacity: 0, rotate: 70, scale: 0.6 }}
            animate={{ opacity: 1, rotate: 0, scale: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, rotate: -70, scale: 0.6 }}
            transition={reduced ? REDUCED_FADE : SPRING_SNAPPY}
            className="inline-flex"
          >
            <Moon size={size} aria-hidden="true" />
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}

/**
 * Shared layoutId gliding pill tabs.
 * Supports both Next.js <Link> navigation items (`item.href`) and interactive buttons.
 * Each group gets a unique layoutId (auto-generated via useId or passed explicitly).
 */
export function CorbelPillTabs({
  items = [],
  value,
  onSelect,
  label = 'Navigation tabs',
  variant = 'ink',
  size = 'md',
  layoutId,
  className = '',
}) {
  const autoId = useId();
  const groupId = layoutId || `cb-pill-${autoId}`;
  const reduced = useReducedMotion();
  const isInk = variant === 'ink';
  const padClass = size === 'sm' ? 'px-3 py-1.5 text-xs' : 'px-3.5 py-2 text-[13px]';
  const pillTransition = reduced ? REDUCED_FADE : SPRING_SNAPPY;

  const pillClasses = isInk
    ? 'bg-[var(--cb-pill)] shadow-sm'
    : 'bg-[var(--cb-glass-3)] shadow-sm [html[data-theme=dark]_&]:bg-white/15';

  return (
    <div
      role={items.some((i) => i.href) ? undefined : 'group'}
      aria-label={label}
      className={`scrollbar-hide relative inline-flex max-w-full overflow-x-auto overscroll-x-contain rounded-full ${
        isInk
          ? 'bg-[var(--cb-well)]'
          : 'bg-[var(--cb-glass)] shadow-[inset_0_0_0_1px_var(--cb-rim)]'
      } ${className}`}
    >
      <div className="relative flex w-max gap-0.5 p-1">
        {items.map((it) => {
          const active = it.id === value;
          const textCls = active
            ? isInk
              ? 'text-[var(--cb-on-pill)]'
              : 'text-[var(--cb-text)]'
            : 'cb-muted hover:text-[var(--cb-text)]';
          const cls = `relative inline-flex items-center gap-1.5 whitespace-nowrap rounded-full font-semibold transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--cb-text)] ${padClass} ${textCls}`;

          const inner = (
            <>
              {active ? (
                <motion.span
                  layoutId={groupId}
                  transition={pillTransition}
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-0 rounded-full ${pillClasses}`}
                />
              ) : null}
              <span className="relative z-[1] inline-flex items-center gap-1.5">
                <span>{it.label}</span>
                {it.count !== undefined && it.count !== null ? (
                  <span
                    className={`min-w-5 rounded-full px-1.5 text-center text-[11px] font-bold leading-4 transition-colors duration-200 ${
                      active
                        ? isInk
                          ? 'bg-white/20 text-current [html[data-theme=dark]_&]:bg-black/20'
                          : 'cb-well text-current'
                        : 'cb-well'
                    }`}
                  >
                    {it.count}
                  </span>
                ) : null}
              </span>
            </>
          );

          if (it.href) {
            return (
              <MotionLink
                key={it.id}
                href={it.href}
                prefetch={false}
                data-tab={it.id}
                aria-current={active ? 'page' : undefined}
                whileTap={reduced ? undefined : { scale: PRESS_SCALE }}
                transition={SPRING_SNAPPY}
                className={cls}
              >
                {inner}
              </MotionLink>
            );
          }

          return (
            <motion.button
              key={it.id}
              type="button"
              data-tab={it.id}
              aria-pressed={active}
              onClick={() => onSelect?.(it.id)}
              whileTap={reduced ? undefined : { scale: PRESS_SCALE }}
              transition={SPRING_SNAPPY}
              className={cls}
            >
              {inner}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}

/** Variable-width segmented control with shared layoutId gliding pill & 0.96 tap scale */
export function CorbelSegmented({
  items = [],
  value,
  onChange,
  label = 'Filter',
  small = false,
  tabs = false,
  counts = null,
  layoutId,
  className = '',
}) {
  const autoId = useId();
  const groupId = layoutId || `cb-seg-${autoId}`;
  const reduced = useReducedMotion();
  const activeIdx = Math.max(0, items.findIndex((x) => x.id === value));

  const onKeyDown = (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const nextIdx = (activeIdx + (e.key === 'ArrowRight' ? 1 : items.length - 1)) % items.length;
    const nextItem = items[nextIdx];
    if (!nextItem) return;
    onChange?.(nextItem.id);
    const btn = e.currentTarget.querySelectorAll('button')[nextIdx];
    btn?.focus();
  };

  return (
    <div
      role={tabs ? 'tablist' : 'group'}
      aria-label={label}
      onKeyDown={onKeyDown}
      className={`cb-well scrollbar-hide relative inline-flex max-w-full overflow-x-auto overscroll-x-contain rounded-full p-[3px] ${className}`}
    >
      {items.map((it) => {
        const on = it.id === value;
        const count = counts?.[it.id] ?? it.count;
        return (
          <motion.button
            key={it.id}
            type="button"
            data-seg={it.id}
            role={tabs ? 'tab' : undefined}
            aria-selected={tabs ? on : undefined}
            aria-pressed={tabs ? undefined : on}
            tabIndex={tabs && !on ? -1 : 0}
            onClick={() => onChange?.(it.id)}
            whileTap={reduced ? undefined : { scale: PRESS_SCALE }}
            transition={SPRING_SNAPPY}
            className={`relative inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full font-semibold transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--cb-text)] ${
              small ? 'h-7 px-[12px] text-xs' : 'h-8 px-4 text-[12.5px]'
            } ${on ? 'text-[var(--cb-text)]' : 'cb-muted hover:text-[var(--cb-text)]'}`}
          >
            {on ? (
              <motion.span
                layoutId={groupId}
                transition={reduced ? REDUCED_FADE : SPRING_SNAPPY}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-full bg-[var(--cb-glass-3)] shadow-[0_2px_8px_rgba(20,40,56,.1)] [html[data-theme=dark]_&]:bg-white/15"
              />
            ) : null}
            <span className="relative z-[1] inline-flex items-center gap-1.5">
              <span>{it.label}</span>
              {count !== undefined && count !== null ? (
                <span
                  className={`min-w-5 rounded-full px-1.5 text-center text-[11px] font-semibold leading-[18px] transition-colors ${
                    on
                      ? 'bg-[var(--cb-primary-soft)] text-[var(--cb-primary-ink)]'
                      : 'cb-well cb-faint'
                  }`}
                >
                  {count}
                </span>
              ) : null}
            </span>
          </motion.button>
        );
      })}
    </div>
  );
}

/** Tactile Corbel Switch with press stretch (1.25x), snappy slide, and squash settle (scaleY 0.9 -> 1) */
export function CorbelSwitch({ checked = false, onChange, label, id, disabled = false }) {
  const reduced = useReducedMotion();
  const [pressed, setPressed] = useState(false);
  const [originX, setOriginX] = useState(checked ? '100%' : '0%');
  const didMountRef = useRef(false);
  const x = useMotionValue(checked ? 20 : 0);
  const scaleX = useMotionValue(1);
  const scaleY = useMotionValue(1);

  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      x.set(checked ? 20 : 0);
      return;
    }

    if (reduced) {
      x.set(checked ? 20 : 0);
      scaleX.set(1);
      scaleY.set(1);
      return;
    }

    const slideCtrl = animate(x, checked ? 20 : 0, SPRING_SNAPPY);
    const squashCtrl = animate(scaleY, [1, TOGGLE_SQUASH_Y, 1], {
      duration: 0.24,
      times: [0, 0.42, 1],
      ease: [0, 0, 0.58, 1],
    });
    return () => {
      slideCtrl.stop();
      squashCtrl.stop();
    };
  }, [checked, reduced, x, scaleX, scaleY]);

  useEffect(() => {
    if (reduced) {
      scaleX.set(1);
      return;
    }
    const ctrl = animate(scaleX, pressed ? TOGGLE_STRETCH_X : 1, SPRING_SNAPPY);
    return () => ctrl.stop();
  }, [pressed, reduced, scaleX]);

  const startPress = () => {
    if (disabled) return;
    setOriginX(checked ? '100%' : '0%');
    setPressed(true);
  };

  const releasePress = () => setPressed(false);

  const handleToggle = () => {
    if (disabled) return;
    setPressed(false);
    onChange?.(!checked);
  };

  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={handleToggle}
      onPointerDown={startPress}
      onPointerUp={releasePress}
      onPointerLeave={releasePress}
      onPointerCancel={releasePress}
      onBlur={releasePress}
      onKeyDown={(e) => {
        if (!disabled && !e.repeat && (e.key === ' ' || e.key === 'Enter')) {
          startPress();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === ' ' || e.key === 'Enter') releasePress();
      }}
      className={`group relative inline-flex h-7 w-12 flex-none items-center rounded-full p-[3px] transition-colors ease-out focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cb-text)] disabled:cursor-not-allowed disabled:opacity-50 ${
        checked ? 'bg-[var(--cb-pill)]' : 'bg-[var(--cb-line-2)]'
      }`}
      style={{ transitionDuration: '180ms' }}
    >
      <motion.span
        aria-hidden="true"
        className={`block h-[22px] w-[22px] rounded-full shadow-[0_1px_3px_rgba(0,0,0,.22)] transition-colors ease-out ${
          checked ? 'bg-[var(--cb-on-pill)]' : 'bg-white'
        }`}
        style={{
          x,
          scaleX,
          scaleY,
          transformOrigin: `${originX} 50%`,
          transitionDuration: '180ms',
          willChange: 'transform',
        }}
      />
    </button>
  );
}

/**
 * Skeleton-to-content crossfade handoff:
 * - Skips skeleton entirely if loading resolves in under 150ms.
 * - Crossfades in 200ms ease-out with zero layout shift.
 */
export function CorbelHandoff({
  loading = false,
  skeleton = null,
  children,
  className = '',
  skipDelayMs = SKELETON_SKIP_MS,
}) {
  const reduced = useReducedMotion();
  const [showSkeleton, setShowSkeleton] = useState(false);

  useEffect(() => {
    if (!loading) {
      setShowSkeleton(false);
      return;
    }
    const timer = window.setTimeout(() => setShowSkeleton(true), skipDelayMs);
    return () => window.clearTimeout(timer);
  }, [loading, skipDelayMs]);

  const showLoadingView = loading && showSkeleton;

  return (
    <div>
      <AnimatePresence mode="wait" initial={false}>
        {showLoadingView ? (
          <motion.div
            key="skeleton"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={reduced ? REDUCED_FADE : CROSSFADE}
            className={className}
          >
            {skeleton}
          </motion.div>
        ) : !loading ? (
          <motion.div
            key="content"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={reduced ? REDUCED_FADE : CROSSFADE}
            className={className}
          >
            {children}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

/** Stagger container for 40ms cascading card/item reveals */
export function CorbelStaggerGroup({ children, className = '', stagger = STAGGER_DELAY_S }) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      initial={reduced ? 'visible' : 'hidden'}
      animate="visible"
      variants={{
        hidden: {},
        visible: {
          transition: reduced ? undefined : { staggerChildren: stagger },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function CorbelStaggerItem({ children, className = '' }) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      variants={{
        hidden: reduced ? { opacity: 1 } : { opacity: 0, y: 8 },
        visible: {
          opacity: 1,
          y: 0,
          transition: reduced ? REDUCED_FADE : CROSSFADE,
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/** Subtle scroll-triggered section reveal for below-the-fold sections (always opacity 1 for contrast & LCP safety) */
export function CorbelSectionReveal({ children, className = '', delay = 0 }) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      initial={reduced ? false : { y: 16 }}
      whileInView={{ y: 0 }}
      viewport={{ once: true, amount: 0.06 }}
      transition={
        reduced
          ? REDUCED_FADE
          : { duration: 0.42, delay, ease: EXPO_EASE }
      }
      className={className}
    >
      {children}
    </motion.div>
  );
}

/** Pointer-velocity tilt surface (mouse + touch), clamped to max 6°, springing back to 0 */
export function CorbelTiltSurface({ children, className = '', maxTilt = 3.2, disabled = false }) {
  const { rotateX, rotateY, liftY, handlers } = useVelocityTilt({
    maxTilt: Math.min(TILT_MAX_DEG, maxTilt),
    disabled,
  });

  return (
    <motion.div
      {...handlers}
      style={{
        transformPerspective: 1000,
        rotateX,
        rotateY,
        y: liftY,
        willChange: 'transform',
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Horizontal scroller with native scrolling, overscroll-behavior: contain,
 * elastic rubber-band resistance (max 60px), and scroll-velocity tilt (max 6°).
 */
export function CorbelElasticScroller({
  children,
  scrollRef: externalRef,
  onScrollState,
  className = '',
  trackClassName = '',
  maxTilt = TILT_MAX_DEG,
  maxPull = OVERSCROLL_MAX_PX,
}) {
  const { applyScrollVelocity, rotateY } = useVelocityTilt({
    maxTilt: Math.min(TILT_MAX_DEG, maxTilt),
    scrollFactor: 0.14,
  });

  const handleScrollDelta = useCallback(
    (dx, el) => {
      applyScrollVelocity(dx, 0);
      onScrollState?.({
        canLeft: el.scrollLeft > 4,
        canRight: el.scrollLeft < el.scrollWidth - el.clientWidth - 10,
      });
    },
    [applyScrollVelocity, onScrollState]
  );

  const { scrollRef, offset, handlers } = useElasticOverscroll({
    axis: 'x',
    maxPx: maxPull,
    scrollRef: externalRef,
    onScrollDelta: handleScrollDelta,
  });

  return (
    <div
      ref={scrollRef}
      {...handlers}
      className={`overflow-x-auto scrollbar-hide overscroll-x-contain ${className}`}
    >
      <motion.div
        style={{
          x: offset,
          rotateY,
          transformPerspective: 1200,
          willChange: 'transform',
        }}
        className={trackClassName}
      >
        {children}
      </motion.div>
    </div>
  );
}

/**
 * Vertical scrollable panel with elastic rubber-band resistance (max 60px),
 * overscroll-behavior-y: contain, and native momentum scrolling.
 */
export function CorbelElasticPanel({
  children,
  className = '',
  innerClassName = '',
  maxPull = OVERSCROLL_MAX_PX,
}) {
  const { scrollRef, offset, handlers } = useElasticOverscroll({
    axis: 'y',
    maxPx: maxPull,
  });

  return (
    <div
      ref={scrollRef}
      {...handlers}
      className={`custom-scrollbar overflow-y-auto overscroll-y-contain ${className}`}
    >
      <motion.div style={{ y: offset, willChange: 'transform' }} className={innerClassName}>
        {children}
      </motion.div>
    </div>
  );
}

export function MiniBars({ values = [12, 18, 24] }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.2 });
  const reduced = useReducedMotion();
  const safe = values.length ? values : [1, 1, 1];
  const max = Math.max(1, ...safe);
  return (
    <span ref={ref} className="flex h-[42px] items-stretch gap-[5px]">
      {safe.map((v, i) => {
        const fillPct = Math.max(14, Math.round((v / max) * 100));
        return (
          <span key={i} className="cb-well relative flex w-[13px] items-end overflow-hidden rounded-[5px]">
            <motion.span
              className="block w-full origin-bottom rounded-[5px]"
              initial={reduced ? false : { height: '14%' }}
              animate={{ height: inView || reduced ? `${fillPct}%` : '14%' }}
              transition={reduced ? REDUCED_FADE : { ...SPRING_SOFT, delay: i * 0.04 }}
              style={{
                background: i === safe.length - 1 ? 'var(--cb-primary)' : 'var(--cb-c2)',
              }}
            />
          </span>
        );
      })}
    </span>
  );
}

export function SparkLine({ values = [] }) {
  const id = useId().replace(/:/g, '');
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.2 });
  const reduced = useReducedMotion();
  const pts = values.length >= 2 ? values : [10, 14, 12, 18, 16, 22, 20, 26];
  const lo = Math.min(...pts) * 0.9;
  const hi = Math.max(...pts, lo + 1);
  const xy = pts.map((v, i) => [
    4 + (i * 76) / Math.max(1, pts.length - 1),
    34 - ((v - lo) / (hi - lo)) * 28,
  ]);
  const line = xy.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  const end = xy[xy.length - 1] || [80, 20];

  return (
    <svg ref={ref} viewBox="0 0 84 40" className="h-10 w-[84px] overflow-visible" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}g`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--cb-c1)', stopOpacity: 0.28 }} />
          <stop offset="1" style={{ stopColor: 'var(--cb-c1)', stopOpacity: 0 }} />
        </linearGradient>
      </defs>
      <motion.path
        d={`${line} L80 40 L4 40 Z`}
        fill={`url(#${id}g)`}
        initial={reduced ? false : { opacity: 0 }}
        animate={{ opacity: inView || reduced ? 1 : 0 }}
        transition={reduced ? REDUCED_FADE : { duration: 0.45, delay: 0.15, ease: EXPO_EASE }}
      />
      <motion.path
        d={line}
        fill="none"
        stroke="var(--cb-c1)"
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={reduced ? false : { pathLength: 0 }}
        animate={{ pathLength: inView || reduced ? 1 : 0 }}
        transition={reduced ? REDUCED_FADE : { duration: 0.72, ease: EXPO_EASE }}
      />
      <motion.circle
        cx={end[0]}
        cy={end[1]}
        r={3.2}
        fill="var(--cb-surface)"
        stroke="var(--cb-c1)"
        strokeWidth={2.2}
        initial={reduced ? false : { opacity: 0, scale: 0.4 }}
        animate={{ opacity: inView || reduced ? 1 : 0, scale: inView || reduced ? 1 : 0.4 }}
        transition={reduced ? REDUCED_FADE : { ...SPRING_SNAPPY, delay: 0.45 }}
      />
    </svg>
  );
}

export function MiniRing({ share = 0.75 }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.2 });
  const reduced = useReducedMotion();
  const clamped = Math.max(0, Math.min(1, Number(share) || 0));
  const circumference = 2 * Math.PI * 17;

  return (
    <span ref={ref} className="relative h-[46px] w-[46px]">
      <svg viewBox="0 0 44 44" className="h-full w-full -rotate-90">
        <circle cx="22" cy="22" r="17" fill="none" strokeWidth={5} stroke="var(--cb-well)" />
        <motion.circle
          cx="22"
          cy="22"
          r="17"
          fill="none"
          strokeWidth={5}
          stroke="var(--cb-c3)"
          strokeLinecap="round"
          strokeDasharray={circumference.toFixed(2)}
          initial={reduced ? false : { strokeDashoffset: circumference }}
          animate={{
            strokeDashoffset: inView || reduced ? circumference * (1 - clamped) : circumference,
          }}
          transition={reduced ? REDUCED_FADE : SPRING_SOFT}
        />
      </svg>
      <b className="absolute inset-0 grid place-items-center text-[11px] font-semibold">
        {Math.round(clamped * 100)}%
      </b>
    </span>
  );
}

export function Equalizer({ values = [0.42, 0.55, 0.5, 0.68, 0.61, 0.74, 0.58, 0.82, 0.7, 0.9] }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.2 });
  const reduced = useReducedMotion();
  const safe = values.length ? values : [0.4, 0.6, 0.5, 0.8, 0.7, 0.9];
  const max = Math.max(1, ...safe);
  return (
    <span ref={ref} className="flex h-[42px] items-stretch gap-[3px]">
      {safe.map((v, i) => {
        const pctHeight = Math.max(15, Math.round((v / max) * 100));
        return (
          <span key={i} className="cb-well relative flex w-[5px] items-end overflow-hidden rounded-[3px]">
            <motion.span
              className="block w-full origin-bottom rounded-[3px]"
              initial={reduced ? false : { height: '15%' }}
              animate={{ height: inView || reduced ? `${pctHeight}%` : '15%' }}
              transition={reduced ? REDUCED_FADE : { ...SPRING_SOFT, delay: i * 0.025 }}
              style={{
                background: i === safe.length - 1 ? 'var(--cb-primary)' : 'var(--cb-c2)',
              }}
            />
          </span>
        );
      })}
    </span>
  );
}

export function CorbelKpiTile({
  tone = 'sky',
  label,
  tip,
  value,
  format = null,
  formatType = 'int',
  delta = null,
  points = false,
  subLabel = 'vs last month',
  moreLabel = '',
  moreHref = '',
  onMore = null,
  countOnMount = false,
  children,
}) {
  const activeFormat =
    typeof format === 'function' ? format : FORMATTERS[formatType] || formatInt;

  return (
    <CorbelTiltSurface maxTilt={2.8}>
      <article
        className={`cb-tile cb-${tone} grid h-full min-w-0 gap-3 px-5 pb-4 pt-[18px] transition-shadow duration-200 hover:shadow-[var(--cb-shadow-lift)] max-sm:gap-2 max-sm:p-3.5`}
      >
        <h2 className="cb-muted flex items-center gap-1.5 text-[12.5px] font-semibold">
          <span>{label}</span>
          {tip ? <CorbelInfoDot text={tip} /> : null}
        </h2>
        <div className="flex items-end justify-between gap-3">
          <div className="grid min-w-0 gap-2">
            <p className="whitespace-nowrap text-[26px] font-semibold leading-[1.1] tracking-[-0.025em] max-sm:text-[22px]">
              <CorbelCount value={value} format={activeFormat} countOnMount={countOnMount} />
            </p>
            <p className="cb-faint flex flex-wrap items-center gap-1.5 text-[12.5px]">
              {delta !== null && delta !== undefined ? (
                <CorbelDelta value={delta} points={points} />
              ) : null}
              <span className="max-sm:hidden">{subLabel}</span>
            </p>
          </div>
          {children ? (
            <div className="flex h-11 w-[84px] flex-none items-end justify-end max-sm:hidden" aria-hidden="true">
              {children}
            </div>
          ) : null}
        </div>
        {moreLabel ? (
          moreHref ? (
            <Link
              href={moreHref}
              prefetch={false}
              className="cb-muted inline-flex w-full items-center gap-1.5 border-t border-dashed border-[var(--cb-line-2)] pt-2.5 text-left text-[12.5px] font-semibold underline decoration-[var(--cb-line-2)] underline-offset-[3px] transition-colors hover:text-[var(--cb-text)] hover:decoration-current max-sm:text-xs"
            >
              {moreLabel}
            </Link>
          ) : (
            <button
              type="button"
              onClick={onMore}
              className="cb-muted inline-flex w-full items-center gap-1.5 border-t border-dashed border-[var(--cb-line-2)] pt-2.5 text-left text-[12.5px] font-semibold underline decoration-[var(--cb-line-2)] underline-offset-[3px] transition-colors hover:text-[var(--cb-text)] hover:decoration-current max-sm:text-xs"
            >
              {moreLabel}
            </button>
          )
        ) : null}
      </article>
    </CorbelTiltSurface>
  );
}

/** Reusable animated popover menu (scale + opacity + Escape + outside click) */
export function CorbelPopover({
  open,
  onClose,
  id,
  className = '',
  origin = 'top right',
  children,
}) {
  const reduced = useReducedMotion();
  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          id={id}
          variants={POPOVER_VARIANTS}
          initial={reduced ? { opacity: 0 } : 'hidden'}
          animate="visible"
          exit={reduced ? { opacity: 0, transition: REDUCED_FADE } : 'exit'}
          style={{ transformOrigin: origin }}
          className={`cb-float z-50 ${className}`}
        >
          {children}
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

/** Reusable animated slide-over drawer/sheet anchored to its trigger */
export function CorbelSheet({ open, onClose, title, children, footer, triggerRect = null }) {
  const reduced = useReducedMotion();
  const closeRef = useRef(null);
  const panelRef = useRef(null);
  const [origin, setOrigin] = useState('100% 50%');

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const rect = triggerRect || prev?.getBoundingClientRect?.() || null;
    if (rect) {
      const approxPanel = {
        left: Math.max(0, window.innerWidth - 492),
        top: 12,
        width: Math.min(480, window.innerWidth - 24),
        height: Math.max(200, window.innerHeight - 24),
      };
      setOrigin(computeOriginFromRect(rect, approxPanel));
    } else {
      setOrigin('100% 50%');
    }

    const t = window.setTimeout(() => closeRef.current?.focus(), 40);
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('keydown', onKey);
      prev?.focus?.();
    };
  }, [open, onClose, triggerRect]);

  return (
    <AnimatePresence>
      {open ? (
        <div className="fixed inset-0 z-[70]">
          <motion.div
            variants={BACKDROP_VARIANTS}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="absolute inset-0 bg-[rgba(14,24,32,.32)] backdrop-blur-[6px] [html[data-theme=dark]_&]:bg-black/65"
            onClick={onClose}
            aria-hidden="true"
          />
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label={typeof title === 'string' ? title : 'Details'}
            variants={reduced ? { hidden: { opacity: 0 }, visible: { opacity: 1, transition: REDUCED_FADE }, exit: { opacity: 0, transition: REDUCED_FADE } } : SHEET_VARIANTS}
            initial="hidden"
            animate="visible"
            exit="exit"
            style={{ transformOrigin: origin }}
            className="cb-float absolute bottom-3 right-3 top-3 flex w-[min(480px,calc(100vw-24px))] flex-col overflow-hidden rounded-[28px] max-sm:inset-0 max-sm:w-full max-sm:rounded-none"
          >
            <div className="flex items-center gap-2.5 border-b border-[var(--cb-line)] px-[22px] py-5">
              <h2 className="truncate text-[20px] font-bold tracking-[-0.02em]">{title}</h2>
              <motion.button
                ref={closeRef}
                type="button"
                onClick={onClose}
                whileTap={reduced ? undefined : { scale: PRESS_SCALE }}
                aria-label="Close panel"
                className="cb-muted ml-auto grid h-10 w-10 place-items-center rounded-full transition-colors hover:bg-[var(--cb-well)] hover:text-[var(--cb-text)]"
              >
                <X size={18} aria-hidden="true" />
              </motion.button>
            </div>
            <CorbelElasticPanel
              className="flex-1"
              innerClassName="grid content-start gap-[18px] p-[22px]"
            >
              {children}
            </CorbelElasticPanel>
            {footer ? (
              <div className="flex items-center justify-end gap-2 border-t border-[var(--cb-line)] px-[22px] py-3.5 max-sm:pb-[max(14px,env(safe-area-inset-bottom))]">
                {footer}
              </div>
            ) : null}
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}

/** Reusable centered modal dialog with backdrop fade, trigger-origin scale/slide, and Escape */
export function CorbelModal({
  open,
  onClose,
  title,
  maxWidth = 'max-w-2xl',
  children,
  triggerRect = null,
}) {
  const reduced = useReducedMotion();
  const closeRef = useRef(null);
  const [origin, setOrigin] = useState('50% 50%');

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const rect = triggerRect || prev?.getBoundingClientRect?.() || null;
    if (rect) {
      setOrigin(
        computeOriginFromRect(rect, {
          left: window.innerWidth * 0.15,
          top: window.innerHeight * 0.1,
          width: window.innerWidth * 0.7,
          height: window.innerHeight * 0.8,
        })
      );
    } else {
      setOrigin('50% 50%');
    }
    const t = window.setTimeout(() => closeRef.current?.focus(), 40);
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('keydown', onKey);
      prev?.focus?.();
    };
  }, [open, onClose, triggerRect]);

  return (
    <AnimatePresence>
      {open ? (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
          <motion.div
            variants={BACKDROP_VARIANTS}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="absolute inset-0 bg-[rgba(14,24,32,.36)] backdrop-blur-sm [html[data-theme=dark]_&]:bg-black/65"
            onClick={onClose}
            aria-hidden="true"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={typeof title === 'string' ? title : 'Dialog'}
            variants={reduced ? { hidden: { opacity: 0 }, visible: { opacity: 1, transition: REDUCED_FADE }, exit: { opacity: 0, transition: REDUCED_FADE } } : MODAL_VARIANTS}
            initial="hidden"
            animate="visible"
            exit="exit"
            style={{ transformOrigin: origin }}
            className={`cb-float relative flex max-h-[90vh] w-full flex-col overflow-hidden rounded-[26px] ${maxWidth}`}
          >
            <div className="flex items-center justify-between border-b border-[var(--cb-line)] px-6 py-4">
              <h2 className="truncate text-xl font-bold tracking-[-0.02em]">{title}</h2>
              <motion.button
                ref={closeRef}
                type="button"
                onClick={onClose}
                whileTap={reduced ? undefined : { scale: PRESS_SCALE }}
                aria-label="Close dialog"
                className="cb-muted grid h-9 w-9 flex-none place-items-center rounded-full transition-colors hover:bg-[var(--cb-well)] hover:text-[var(--cb-text)]"
              >
                <X size={18} aria-hidden="true" />
              </motion.button>
            </div>
            <CorbelElasticPanel className="flex-1" innerClassName="p-6">
              {children}
            </CorbelElasticPanel>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}

/** Reusable animated accordion item with smooth height/opacity transition */
export function CorbelAccordion({ title, children, defaultOpen = false, className = '' }) {
  const [open, setOpen] = useState(defaultOpen);
  const reduced = useReducedMotion();
  const panelId = useId();

  return (
    <div className={`overflow-hidden rounded-2xl border border-[var(--cb-line)] bg-[var(--cb-glass)] ${className}`}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left text-sm font-semibold transition-colors hover:bg-[var(--cb-well)]"
      >
        <span>{title}</span>
        <motion.span
          animate={{ rotate: open ? 180 : 0 }}
          transition={reduced ? REDUCED_FADE : SPRING_SNAPPY}
          className="inline-flex flex-none"
        >
          <ChevronDown size={16} aria-hidden="true" />
        </motion.span>
      </button>
      <AnimatePresence initial={false}>
        {open ? (
          <motion.div
            id={panelId}
            initial={reduced ? { opacity: 0 } : { opacity: 0, height: 0 }}
            animate={reduced ? { opacity: 1 } : { opacity: 1, height: 'auto' }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, height: 0 }}
            transition={reduced ? REDUCED_FADE : { duration: 0.24, ease: EXPO_EASE }}
            className="overflow-hidden"
          >
            <div className="border-t border-[var(--cb-line)] px-4 py-3.5 text-sm cb-muted">
              {children}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

/** Animated table row for smooth filtering/sorting/reordering */
export function CorbelAnimatedRow({ children, className = '', onClick, layout = 'position' }) {
  const reduced = useReducedMotion();
  return (
    <motion.tr
      layout={reduced ? false : layout}
      initial={reduced ? false : { opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
      transition={reduced ? REDUCED_FADE : FADE}
      onClick={onClick}
      className={className}
    >
      {children}
    </motion.tr>
  );
}
