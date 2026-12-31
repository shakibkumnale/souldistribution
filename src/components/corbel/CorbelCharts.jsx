'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  AnimatePresence,
  animate,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from 'motion/react';
import { ArrowUp } from 'lucide-react';
import {
  EXPO_EASE,
  FADE,
  PRESS_SCALE,
  REDUCED_FADE,
  SPRING_SNAPPY,
  SPRING_SOFT,
} from '@/lib/motion';
import {
  CorbelCount,
  CorbelInfoDot,
  formatCompactNumber,
  formatMoney,
  formatMoneyDetailed,
} from './CorbelPrimitives';

const TICKS = 31;
const GAUGE_ARC = 'M30 125 A90 90 0 0 1 210 125';
const roundCoord = (n) => Number(n.toFixed(2));
const TICK_LINES = Array.from({ length: TICKS }, (_, i) => {
  const a = Math.PI - (i / (TICKS - 1)) * Math.PI;
  const r1 = 104;
  const r2 = i % 5 === 0 ? 113 : 109;
  return {
    x1: roundCoord(120 + r1 * Math.cos(a)),
    y1: roundCoord(125 - r1 * Math.sin(a)),
    x2: roundCoord(120 + r2 * Math.cos(a)),
    y2: roundCoord(125 - r2 * Math.sin(a)),
  };
});

/**
 * Goal gauge that sweeps smoothly to its score (arc, knob, lit ticks, and numeric readout).
 * Uses rounded SSR coordinates so React dev hydration matches bit-for-bit.
 */
export function CorbelGauge({
  score = 86,
  delta = 3,
  caption = 'of 100 points',
  ariaLabel = 'Performance score',
}) {
  const id = useId().replace(/:/g, '');
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.2 });
  const reduced = useReducedMotion();
  const clamped = Math.max(0, Math.min(100, Number(score) || 0));
  const arcLength = Math.PI * 90;
  const deltaNum = Number(delta) || 0;

  // Start at clamped on SSR/initial render so server HTML stays meaningful and rounded
  const progress = useMotionValue(clamped);
  const didSweepRef = useRef(false);
  const [litTicks, setLitTicks] = useState(() => Math.round((clamped / 100) * (TICKS - 1)));
  const [displayScore, setDisplayScore] = useState(() => Math.round(clamped));

  const dashArray = useTransform(
    progress,
    (v) => `${((Math.max(0, Math.min(100, v)) / 100) * arcLength).toFixed(1)} ${arcLength.toFixed(1)}`
  );
  const knobCx = useTransform(progress, (v) =>
    roundCoord(120 + 90 * Math.cos(Math.PI - (Math.max(0, Math.min(100, v)) / 100) * Math.PI))
  );
  const knobCy = useTransform(progress, (v) =>
    roundCoord(125 - 90 * Math.sin(Math.PI - (Math.max(0, Math.min(100, v)) / 100) * Math.PI))
  );

  useEffect(() => {
    const unsub = progress.on('change', (v) => {
      const val = Math.max(0, Math.min(100, v));
      setLitTicks(Math.round((val / 100) * (TICKS - 1)));
      setDisplayScore(Math.round(val));
    });
    return () => unsub();
  }, [progress]);

  useEffect(() => {
    if (reduced) {
      progress.set(clamped);
      didSweepRef.current = true;
      return;
    }
    if (!inView && !didSweepRef.current) return;

    if (!didSweepRef.current) {
      didSweepRef.current = true;
      progress.set(0);
    }
    const ctrl = animate(progress, clamped, SPRING_SOFT);
    return () => ctrl.stop();
  }, [clamped, inView, reduced, progress]);

  return (
    <div ref={ref} className="relative mx-auto mt-1 w-full max-w-[290px]">
      <svg
        viewBox="0 0 240 136"
        className="block h-auto w-full overflow-visible"
        role="img"
        aria-label={`${ariaLabel}: ${Math.round(clamped)} of 100`}
      >
        <defs>
          <linearGradient id={`${id}g`} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" style={{ stopColor: 'var(--cb-c2)' }} />
            <stop offset="0.55" style={{ stopColor: 'var(--cb-c1)' }} />
            <stop offset="1" style={{ stopColor: 'var(--cb-c4)' }} />
          </linearGradient>
        </defs>
        <g>
          {TICK_LINES.map((t, i) => (
            <line
              key={i}
              x1={t.x1}
              y1={t.y1}
              x2={t.x2}
              y2={t.y2}
              stroke="var(--cb-primary)"
              strokeWidth={2}
              strokeLinecap="round"
              style={{ opacity: i <= litTicks ? 0.85 : 0.16, transition: 'opacity 180ms ease-out' }}
            />
          ))}
        </g>
        <path
          d={GAUGE_ARC}
          fill="none"
          stroke="var(--cb-well)"
          strokeWidth={16}
          strokeLinecap="round"
        />
        <motion.path
          d={GAUGE_ARC}
          fill="none"
          stroke={`url(#${id}g)`}
          strokeWidth={16}
          strokeLinecap="round"
          style={{ strokeDasharray: dashArray }}
        />
        <motion.circle
          r={10}
          fill="var(--cb-surface)"
          stroke="var(--cb-primary)"
          strokeWidth={3}
          style={{ cx: knobCx, cy: knobCy }}
        />
        <motion.circle
          r={4}
          fill="var(--cb-primary)"
          style={{ cx: knobCx, cy: knobCy }}
        />
      </svg>
      <div className="absolute inset-x-0 bottom-0 grid justify-items-center gap-0.5">
        <p className="flex items-center gap-1.5">
          <b className="text-[34px] font-semibold leading-none tracking-[-0.035em]">
            {displayScore}
          </b>
          <span className={`cb-delta ${deltaNum < 0 ? 'is-down' : ''}`}>
            <ArrowUp size={12} strokeWidth={2.4} aria-hidden="true" />
            {deltaNum >= 0 ? `+${Math.abs(deltaNum)}` : `-${Math.abs(deltaNum)}`}
          </span>
        </p>
        <small className="cb-faint text-xs">{caption}</small>
      </div>
    </div>
  );
}

/**
 * Corbel hatched bar chart with spring-gliding lens pill, dashed average rule, and floating tooltip.
 */
export function CorbelBarChart({
  title = 'Revenue',
  tip = '',
  subtitle = '',
  items = [],
  valueLabel = 'Revenue',
  secondaryLabel = 'Streams',
  compareLabel = 'vs average',
  formatValue = formatMoney,
  formatAxis = (v) => (v >= 1000 ? `$${Math.round(v / 1000)}k` : `$${Math.round(v)}`),
  formatSecondary = formatCompactNumber,
  rightControls = null,
}) {
  const reduced = useReducedMotion();
  const filteredItems = Array.isArray(items)
    ? items.filter((it) => it && typeof it === 'object')
    : [];
  const safeItems = filteredItems.length
    ? filteredItems
    : [{ label: '—', value: 0, secondaryValue: 0, comparePct: 0 }];

  const defaultIdx = Math.max(0, safeItems.length - 1);
  const [pinned, setPinned] = useState(defaultIdx);
  const [shown, setShown] = useState(defaultIdx);
  const colsRef = useRef(null);
  const btnsRef = useRef([]);

  const clampedShown = Math.min(shown, safeItems.length - 1);
  const clampedPinned = Math.min(pinned, safeItems.length - 1);
  const active = safeItems[clampedShown] || safeItems[0];

  const maxVal = useMemo(() => {
    const peak = Math.max(...safeItems.map((it) => Number(it.value) || 0), 0.01);
    return peak * 1.12;
  }, [safeItems]);

  const avgVal = useMemo(() => {
    if (!safeItems.length) return 0;
    const sum = safeItems.reduce((acc, it) => acc + (Number(it.value) || 0), 0);
    return sum / safeItems.length;
  }, [safeItems]);

  const getNearestIdx = (clientX) => {
    const box = colsRef.current?.getBoundingClientRect();
    if (!box || !box.width) return clampedShown;
    const idx = Math.floor(((clientX - box.left) / box.width) * safeItems.length);
    return Math.max(0, Math.min(safeItems.length - 1, idx));
  };

  const onBarKeyDown = (i) => (e) => {
    const next =
      e.key === 'ArrowRight'
        ? i + 1
        : e.key === 'ArrowLeft'
          ? i - 1
          : e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? safeItems.length - 1
              : -1;
    if (next < 0 || next >= safeItems.length) return;
    e.preventDefault();
    setPinned(next);
    setShown(next);
    btnsRef.current[next]?.focus();
  };

  const avgTopPct = (1 - Math.min(1, avgVal / maxVal)) * 100;
  const activeFillTopPct = (1 - Math.min(1, (Number(active.value) || 0) / maxVal)) * 100;
  const comparePct =
    active.comparePct !== undefined && active.comparePct !== null
      ? active.comparePct
      : avgVal > 0
        ? (active.value - avgVal) / avgVal
        : null;

  const colCount = safeItems.length;
  const leftOffsetRatio = colCount > 1 ? clampedShown / (colCount - 1) : 0.5;
  const lensTransition = reduced ? REDUCED_FADE : SPRING_SNAPPY;

  return (
    <div>
      <header className="mb-3.5 flex min-h-8 flex-wrap items-center gap-x-2.5 gap-y-1">
        <h2 className="flex items-center gap-1.5 text-[15px] font-semibold">
          <span>{title}</span>
          {tip ? <CorbelInfoDot text={tip} /> : null}
        </h2>
        {subtitle ? (
          <span className="cb-faint text-[12.5px] max-sm:order-3 max-sm:w-full">{subtitle}</span>
        ) : null}
        {rightControls ? <div className="ml-auto">{rightControls}</div> : null}
      </header>

      <div className="relative pb-7 pt-2">
        <div className="relative h-[238px] max-sm:h-[210px]">
          {/* Y-axis horizontal dashed rules */}
          <div className="absolute inset-0 flex flex-col justify-between" aria-hidden="true">
            {Array.from({ length: 5 }, (_, i) => (
              <div key={i} className="relative h-0 pl-12 max-sm:pl-10">
                <span className="block border-t border-dashed border-[var(--cb-line-2)]" />
                <span className="cb-faint absolute left-0 -top-2 w-10 text-right text-[11px] max-sm:w-8">
                  {formatAxis(maxVal * (1 - i / 4))}
                </span>
              </div>
            ))}
          </div>

          {/* Average line */}
          {avgVal > 0 ? (
            <motion.div
              className="pointer-events-none absolute left-12 right-0 z-[2] h-0 border-t-[1.5px] border-dashed border-[var(--cb-c4)] max-sm:left-10"
              initial={false}
              animate={{ top: `${avgTopPct}%` }}
              transition={reduced ? REDUCED_FADE : SPRING_SOFT}
              aria-hidden="true"
            >
              <span className="absolute -top-[21px] right-0 rounded-md bg-[var(--cb-sea-soft)] px-[7px] py-px text-[11px] font-semibold text-[var(--cb-sea)]">
                avg {formatValue(avgVal)}
              </span>
            </motion.div>
          ) : null}

          <div
            ref={colsRef}
            role="group"
            aria-label={`${title} breakdown. Use arrow keys to inspect bars.`}
            className="absolute inset-y-0 left-12 right-0 grid max-sm:left-10"
            style={{ gridTemplateColumns: `repeat(${colCount}, minmax(0, 1fr))` }}
            onPointerMove={(e) => {
              if (e.pointerType === 'mouse') {
                const idx = getNearestIdx(e.clientX);
                if (idx !== clampedShown) setShown(idx);
              }
            }}
            onPointerLeave={(e) => {
              if (e.pointerType === 'mouse') setShown(clampedPinned);
            }}
            onClick={(e) => {
              const idx = getNearestIdx(e.clientX);
              setPinned(idx);
              setShown(idx);
            }}
          >
            {/* Gliding active bar lens */}
            <motion.div
              className="pointer-events-none absolute inset-y-0 left-0 z-[1] flex justify-center"
              style={{ width: `${100 / colCount}%` }}
              initial={false}
              animate={{ x: `${clampedShown * 100}%` }}
              transition={lensTransition}
              aria-hidden="true"
            >
              <span className="relative h-full w-[min(30px,68%)] overflow-hidden rounded-full">
                <motion.span
                  className="cb-lens absolute inset-x-0 bottom-0 origin-bottom rounded-full"
                  initial={false}
                  animate={{ height: `${Math.max(4, 100 - activeFillTopPct)}%` }}
                  transition={reduced ? REDUCED_FADE : SPRING_SOFT}
                >
                  <span className="absolute left-1/2 top-[7px] -ml-[5px] h-2.5 w-2.5 rounded-full bg-white shadow-[0_0_0_4px_rgba(255,255,255,.3)]" />
                </motion.span>
              </span>
            </motion.div>

            {safeItems.map((it, i) => {
              const barPct = Math.max(4, Math.min(100, ((Number(it.value) || 0) / maxVal) * 100));
              return (
                <motion.button
                  key={`${it.label}-${i}`}
                  ref={(el) => {
                    btnsRef.current[i] = el;
                  }}
                  type="button"
                  tabIndex={i === clampedPinned ? 0 : -1}
                  aria-label={`${it.label}: ${formatValue(it.value)}${it.forecast ? ' forecast' : ''}`}
                  onFocus={() => setShown(i)}
                  onBlur={() => setShown(clampedPinned)}
                  onKeyDown={onBarKeyDown(i)}
                  whileTap={reduced ? undefined : { scale: PRESS_SCALE }}
                  className="group relative flex h-full justify-center rounded-[10px] focus-visible:outline-offset-[-2px]"
                >
                  <span className="relative flex h-full w-[min(30px,68%)] items-end overflow-hidden rounded-full">
                    <motion.span
                      className={`block w-full origin-bottom rounded-full ${
                        it.forecast ? 'cb-hatch-fc' : 'cb-hatch'
                      }`}
                      initial={false}
                      animate={{ height: `${barPct}%` }}
                      transition={reduced ? REDUCED_FADE : SPRING_SOFT}
                    />
                  </span>
                  <span
                    className={`absolute -bottom-[25px] max-w-full truncate text-[11px] transition-colors ${
                      i === clampedShown ? 'font-semibold text-[var(--cb-text)]' : 'cb-faint'
                    }`}
                  >
                    {it.label}
                  </span>
                </motion.button>
              );
            })}

            {/* Floating tooltip following lens */}
            <motion.div
              className="pointer-events-none absolute left-0 z-[3]"
              style={{ width: `${100 / colCount}%` }}
              initial={false}
              animate={{
                x: `${clampedShown * 100}%`,
                top: `${Math.max(0, Math.min(62, activeFillTopPct - 36))}%`,
              }}
              transition={reduced ? REDUCED_FADE : SPRING_SOFT}
              aria-hidden="true"
            >
              <div
                className="cb-tip absolute left-1/2 top-0 min-w-[168px] rounded-xl px-3 py-2.5 text-xs transition-transform duration-300"
                style={{
                  transform: `translate3d(-${10 + leftOffsetRatio * 80}%, 0, 0)`,
                  transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
                }}
              >
                <p className="mb-[7px] flex items-center justify-between gap-2 font-semibold">
                  <span>{active.label}</span>
                  {active.forecast ? (
                    <em className="rounded-[5px] bg-[rgba(142,195,234,.25)] px-1.5 py-px text-[11px] not-italic">
                      Forecast
                    </em>
                  ) : null}
                </p>
                <dl className="m-0 grid gap-1">
                  <div className="flex justify-between gap-4">
                    <dt className="opacity-70">{valueLabel}</dt>
                    <dd className="m-0 font-semibold">{formatValue(active.value)}</dd>
                  </div>
                  {active.secondaryValue !== undefined && active.secondaryValue !== null ? (
                    <div className="flex justify-between gap-4">
                      <dt className="opacity-70">{secondaryLabel}</dt>
                      <dd className="m-0 font-semibold">{formatSecondary(active.secondaryValue)}</dd>
                    </div>
                  ) : null}
                  {comparePct !== null && Number.isFinite(comparePct) ? (
                    <div className="flex justify-between gap-4">
                      <dt className="opacity-70">{compareLabel}</dt>
                      <dd className={`m-0 font-semibold ${comparePct >= 0 ? 'is-up' : 'is-down'}`}>
                        {comparePct >= 0 ? '+' : '-'}
                        {Math.abs(comparePct * 100).toFixed(1)}%
                      </dd>
                    </div>
                  ) : null}
                </dl>
              </div>
            </motion.div>
          </div>
        </div>
        <p className="sr-only" aria-live="polite">
          {active.label}: {formatValue(active.value)}
        </p>
      </div>
    </div>
  );
}

/**
 * Corbel rounded-cell intensity heatmap with spring hover/tap feedback and animated tooltip.
 */
export function CorbelHeatmap({
  title = 'Activity by store & market',
  tip = '',
  rows = [],
  cols = [],
  values = [],
  amounts = [],
  unit = 'streams',
  onCellClick = null,
}) {
  const reduced = useReducedMotion();
  const [hot, setHot] = useState(null);
  const cardRef = useRef(null);

  const safeRows = Array.isArray(rows) ? rows : [];
  const safeCols = Array.isArray(cols) ? cols : [];
  const safeValues = Array.isArray(values) ? values : [];

  const maxVal = useMemo(
    () =>
      Math.max(
        1,
        ...safeValues.flatMap((row) => (Array.isArray(row) ? row : [])).map((v) => Number(v) || 0)
      ),
    [safeValues]
  );
  const level = (v) => (v <= 0 ? 0 : Math.max(1, Math.ceil((v / maxVal) * 4)));

  const handleShow = (r, c, el) => {
    const card = cardRef.current?.getBoundingClientRect();
    const cell = el.getBoundingClientRect();
    if (!card) return;
    setHot({
      r,
      c,
      x: Math.max(70, Math.min(card.width - 70, cell.left - card.left + cell.width / 2)),
      y: Math.max(54, cell.top - card.top),
    });
  };

  if (!safeRows.length || !safeCols.length) {
    return (
      <div>
        <header className="mb-3.5 flex min-h-8 items-center gap-2.5">
          <h2 className="flex items-center gap-1.5 text-[15px] font-semibold">
            <span>{title}</span>
            {tip ? <CorbelInfoDot text={tip} /> : null}
          </h2>
        </header>
        <p className="cb-faint py-8 text-center text-sm">Upload revenue reports to populate the store × market matrix.</p>
      </div>
    );
  }

  return (
    <div ref={cardRef} className="relative">
      <header className="mb-3.5 flex min-h-8 items-center gap-2.5">
        <h2 className="flex items-center gap-1.5 text-[15px] font-semibold">
          <span>{title}</span>
          {tip ? <CorbelInfoDot text={tip} /> : null}
        </h2>
        <div className="cb-faint ml-auto flex items-center gap-1 text-[11px]" aria-hidden="true">
          <span className="mx-1">0</span>
          {[0, 1, 2, 3, 4].map((l) => (
            <i
              key={l}
              className={`h-3.5 w-3.5 rounded ${l >= 3 ? 'max-sm:hidden' : ''}`}
              style={{ background: `var(--cb-heat-${l})` }}
            />
          ))}
          <span className="mx-1">{formatCompactNumber(maxVal)}</span>
        </div>
      </header>

      <div
        className="grid items-center gap-[7px] max-md:gap-[5px]"
        style={{
          gridTemplateColumns: `88px repeat(${safeCols.length}, minmax(0, 1fr))`,
        }}
        role="group"
        aria-label={title}
        onPointerLeave={() => setHot(null)}
      >
        <span />
        {safeCols.map((col) => (
          <span key={col} className="cb-faint truncate text-center text-[11px] font-medium">
            {col}
          </span>
        ))}
        {safeRows.map((rowLabel, r) => (
          <div key={rowLabel} className="contents">
            <span className="cb-faint truncate text-[11px] font-medium" title={rowLabel}>
              {rowLabel}
            </span>
            {safeCols.map((colLabel, c) => {
              const v = Number(safeValues[r]?.[c]) || 0;
              const amt = Number(amounts?.[r]?.[c]) || 0;
              const active = hot?.r === r && hot?.c === c;
              return (
                <motion.button
                  key={`${rowLabel}-${colLabel}`}
                  type="button"
                  onPointerEnter={(e) => handleShow(r, c, e.currentTarget)}
                  onFocus={(e) => handleShow(r, c, e.currentTarget)}
                  onClick={() => onCellClick?.(rowLabel, colLabel)}
                  whileHover={reduced ? undefined : { scale: 1.05 }}
                  whileTap={reduced ? undefined : { scale: PRESS_SCALE }}
                  transition={SPRING_SNAPPY}
                  aria-label={`${rowLabel} in ${colLabel}: ${formatCompactNumber(v)} ${unit}${amt > 0 ? `, ${formatMoneyDetailed(amt)}` : ''}`}
                  className="h-8 w-full rounded-[10px] max-md:h-[26px] max-md:rounded-[7px]"
                  style={{
                    background: `var(--cb-heat-${level(v)})`,
                    boxShadow: active
                      ? '0 0 0 2px var(--cb-surface), 0 0 0 3.5px var(--cb-primary)'
                      : undefined,
                  }}
                />
              );
            })}
          </div>
        ))}
      </div>

      <AnimatePresence>
        {hot ? (
          <motion.div
            key="heat-tip"
            initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.94, x: '-50%' }}
            animate={{ opacity: 1, scale: 1, x: '-50%', left: hot.x, top: hot.y - 54 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.96, x: '-50%' }}
            transition={reduced ? REDUCED_FADE : SPRING_SNAPPY}
            className="cb-tip pointer-events-none absolute z-[3] grid gap-px whitespace-nowrap rounded-[10px] px-[11px] py-[7px] text-xs"
            aria-hidden="true"
          >
            <b className="font-semibold">
              {formatCompactNumber(safeValues[hot.r]?.[hot.c] || 0)} {unit}
              {amounts?.[hot.r]?.[hot.c] > 0 ? ` · ${formatMoneyDetailed(amounts[hot.r][hot.c])}` : ''}
            </b>
            <span className="opacity-75">
              {safeRows[hot.r]} · {safeCols[hot.c]}
            </span>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

/**
 * Corbel segmented SVG donut chart with smooth draw-in, spring hover focus, and legend crossfade.
 */
export function CorbelDonut({
  title = 'Platform share',
  tip = '',
  totalLabel = 'vs total',
  parts = [],
  totalValue = null,
  formatTotal = formatMoney,
  formatPart = formatMoney,
  onSelectPart = null,
}) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.25 });
  const reduced = useReducedMotion();
  const safeParts = (Array.isArray(parts) ? parts : [])
    .filter((p) => p && typeof p === 'object' && (Number(p.value) || 0) > 0)
    .slice(0, 5);
  const sum =
    totalValue !== null
      ? Number(totalValue) || 0
      : safeParts.reduce((s, p) => s + (Number(p.value) || 0), 0);
  const effectiveSum = Math.max(sum, 0.0001);
  const [focusIdx, setFocusIdx] = useState(-1);

  const GAP = 1.6;
  const circumference = 2 * Math.PI * 62;
  let accPct = 0;
  const segs = safeParts.map((p, i) => {
    const rawPct = (p.value / effectiveSum) * 100;
    const drawPct = Math.max(0, rawPct - GAP);
    const seg = {
      startPct: accPct + GAP / 2,
      lenPct: drawPct,
      color: p.color || `var(--cb-c${(i % 5) + 1})`,
    };
    accPct += rawPct;
    return seg;
  });

  const activeIdx = focusIdx >= 0 && focusIdx < safeParts.length ? focusIdx : 0;
  const activePart = safeParts[activeIdx];
  const activeSharePct = activePart ? Math.round((activePart.value / effectiveSum) * 100) : 0;

  return (
    <div ref={ref}>
      <header className="mb-3.5 flex min-h-8 items-center">
        <h2 className="flex items-center gap-1.5 text-[15px] font-semibold">
          <span>{title}</span>
          {tip ? <CorbelInfoDot text={tip} /> : null}
        </h2>
      </header>
      <div className="grid grid-cols-[minmax(0,1fr)_168px] items-center gap-[18px] max-sm:grid-cols-1">
        <div className="min-w-0">
          <p className="text-[26px] font-semibold leading-[1.1] tracking-[-0.025em]">
            <CorbelCount value={sum} format={formatTotal} />
          </p>
          <p className="cb-faint mt-1 text-[12.5px]">{totalLabel}</p>
          <ul className="m-0 mt-3.5 grid list-none gap-0.5 p-0">
            {safeParts.map((part, i) => (
              <li key={part.id || part.label}>
                <motion.button
                  type="button"
                  aria-pressed={focusIdx === i}
                  aria-label={`${part.label} ${formatPart(part.value)} (${Math.round((part.value / effectiveSum) * 100)}%)`}
                  onPointerEnter={() => setFocusIdx(i)}
                  onPointerLeave={() => setFocusIdx(-1)}
                  onFocus={() => setFocusIdx(i)}
                  onBlur={() => setFocusIdx(-1)}
                  onClick={() =>
                    onSelectPart ? onSelectPart(part) : setFocusIdx((f) => (f === i ? -1 : i))
                  }
                  whileTap={reduced ? undefined : { scale: PRESS_SCALE }}
                  className={`-ml-2 flex w-full items-center gap-[9px] rounded-[9px] px-2 py-1.5 transition-opacity duration-200 hover:bg-[var(--cb-well)] ${
                    focusIdx >= 0 && focusIdx !== i ? 'opacity-40' : ''
                  }`}
                >
                  <i
                    className="h-2.5 w-2.5 flex-none rounded-[3px]"
                    style={{ background: part.color || `var(--cb-c${(i % 5) + 1})` }}
                  />
                  <span className="cb-muted flex-1 truncate text-left text-[12.5px]">
                    {part.label}
                  </span>
                  <b className="text-[12.5px] font-semibold">{formatPart(part.value)}</b>
                </motion.button>
              </li>
            ))}
          </ul>
        </div>
        <div className="relative aspect-square w-[168px] max-sm:row-start-1 max-sm:w-40 max-sm:justify-self-center">
          <svg
            viewBox="0 0 160 160"
            className="block h-full w-full overflow-visible"
            role="img"
            aria-label={`${title} donut chart`}
          >
            <circle cx="80" cy="80" r="62" fill="none" stroke="var(--cb-well)" strokeWidth={20} />
            {segs.map((s, i) => {
              const dashLen = (s.lenPct / 100) * circumference;
              const dashGap = circumference - dashLen;
              const rotateDeg = -90 + s.startPct * 3.6;
              return (
                <motion.circle
                  key={safeParts[i]?.label || i}
                  cx="80"
                  cy="80"
                  r="62"
                  fill="none"
                  stroke={s.color}
                  strokeDasharray={`${dashLen.toFixed(2)} ${dashGap.toFixed(2)}`}
                  transform={`rotate(${rotateDeg.toFixed(2)} 80 80)`}
                  initial={false}
                  animate={{
                    strokeWidth: focusIdx === i ? 23 : 20,
                    opacity: !reduced && !inView ? 0.35 : focusIdx < 0 || focusIdx === i ? 1 : 0.32,
                  }}
                  transition={reduced ? REDUCED_FADE : { duration: 0.28, ease: EXPO_EASE, delay: inView && !reduced ? i * 0.04 : 0 }}
                  className="cursor-pointer"
                  onPointerEnter={() => setFocusIdx(i)}
                  onPointerLeave={() => setFocusIdx(-1)}
                  onClick={() => onSelectPart?.(safeParts[i])}
                />
              );
            })}
          </svg>
          <div className="pointer-events-none absolute inset-0 grid place-content-center px-4 text-center">
            <AnimatePresence mode="wait">
              <motion.div
                key={activePart?.id || activePart?.label || 'empty'}
                initial={reduced ? { opacity: 0 } : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
                transition={FADE}
                className="grid justify-items-center"
              >
                <b className="text-[26px] font-semibold leading-[1.1] tracking-[-0.03em]">
                  {activeSharePct}%
                </b>
                <small className="cb-faint max-w-[100px] truncate text-xs">
                  {activePart?.label || 'Share'}
                </small>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}
