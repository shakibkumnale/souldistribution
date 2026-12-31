'use client';

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { motion, useInView, useReducedMotion } from 'motion/react';
import { ArrowUp } from 'lucide-react';
import {
  formatCompactNumber,
  formatInt,
  formatMoney,
  formatMoneyDetailed,
  initialsOf,
} from './CorbelPrimitives';
import { FADE, PRESS_SCALE, REDUCED_FADE, SPRING_SNAPPY, SPRING_SOFT } from '@/lib/motion';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/* ── Delta Pill Badge ────────────────────────────────────────────────────── */
export function CorbelDeltaPill({ value = 0, label = '', suffix = '%', precision = 1 }) {
  const num = Number(value) || 0;
  const isDown = num < 0;
  const abs = Math.abs(num);
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={`cb-delta ${isDown ? 'is-down' : ''}`}>
        <ArrowUp
          size={11}
          strokeWidth={2.5}
          aria-hidden="true"
          style={{ transform: isDown ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 220ms cubic-bezier(0.2,0.8,0.2,1)' }}
        />
        <span>
          {isDown ? '−' : ''}
          {abs.toFixed(precision)}
          {suffix}
        </span>
      </span>
      {label ? <span className="cb-faint text-[11.5px]">{label}</span> : null}
    </span>
  );
}

/* ── Pulsing Dot + Rolling Vertical Odometer Live Counter ───────────────── */
function OdoDigit({ digit, reduced }) {
  const num = Number(digit);
  if (!Number.isFinite(num)) {
    return <span className="inline-block leading-none">{digit}</span>;
  }
  return (
    <span className="inline-block h-[1em] overflow-hidden leading-none" aria-hidden="true">
      <motion.span
        className="flex flex-col items-center"
        initial={false}
        animate={{ y: `-${num * 10}%` }}
        transition={reduced ? { duration: 0 } : SPRING_SOFT}
      >
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => (
          <span key={d} className="block h-[1em] leading-none">
            {d}
          </span>
        ))}
      </motion.span>
    </span>
  );
}

export function CorbelLiveCounter({
  value = 0,
  label = 'live now',
  title = 'Live catalog activity',
  className = '',
}) {
  const reduced = useReducedMotion();
  const formatted = Math.max(0, Math.round(Number(value) || 0)).toLocaleString('en-US');
  return (
    <div
      title={title}
      className={`inline-flex h-9 items-center gap-2 rounded-full bg-[var(--cb-glass-2)] px-3.5 text-xs font-semibold shadow-[inset_0_0_0_1px_var(--cb-rim),var(--cb-shadow-lift)] backdrop-blur-md ${className}`}
    >
      <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
        {!reduced ? (
          <span className="cb-ping absolute inset-0 rounded-full bg-[var(--cb-up)] opacity-75" />
        ) : null}
        <span className="relative h-2 w-2 rounded-full bg-[var(--cb-up)]" />
      </span>
      <span className="inline-flex items-center font-bold leading-none tabular-nums text-[var(--cb-text)]" aria-hidden="true">
        {formatted.split('').map((ch, idx) => (
          <OdoDigit key={`${idx}-${formatted.length}`} digit={ch} reduced={reduced} />
        ))}
      </span>
      <span className="sr-only">
        {formatted} {label}
      </span>
      <span className="cb-muted font-medium leading-none">{label}</span>
    </div>
  );
}

/* ── Inline SVG Sparkline with Gradient Fill ────────────────────────────── */
export function CorbelAreaSparkline({ values = [], inverted = false, height = 34 }) {
  const uid = useId().replace(/:/g, '');
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.2 });
  const reduced = useReducedMotion();

  const { linePath, areaPath } = useMemo(() => {
    const clean = (Array.isArray(values) ? values : []).map((v) => Math.max(0, Number(v) || 0));
    const pts = clean.length >= 2 ? clean : [1, 2, 1.8, 3, 2.6, 3.8, 3.4, 4.1];
    const max = Math.max(...pts, 1);
    const min = Math.min(...pts, 0);
    const span = Math.max(max - min, 1);
    const w = 220;
    const padY = 4;
    const usableH = height - padY * 2;
    const coords = pts.map((v, i) => [
      (i / (pts.length - 1)) * w,
      padY + usableH - ((v - min) / span) * usableH,
    ]);
    const line = coords
      .map((c, i) => `${i === 0 ? 'M' : 'L'}${c[0].toFixed(1)},${c[1].toFixed(1)}`)
      .join('');
    const area = `${line}L${w},${height}L0,${height}Z`;
    return { linePath: line, areaPath: area };
  }, [values, height]);

  const strokeColor = inverted ? 'currentColor' : 'var(--cb-primary)';
  return (
    <div ref={ref} className="w-full overflow-hidden" style={{ height }} aria-hidden="true">
      <svg viewBox={`0 0 220 ${height}`} preserveAspectRatio="none" className="block h-full w-full">
        <defs>
          <linearGradient id={`${uid}-g`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={strokeColor} stopOpacity={inverted ? '0.26' : '0.22'} />
            <stop offset="1" stopColor={strokeColor} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={areaPath} fill={`url(#${uid}-g)`} />
        <motion.path
          d={linePath}
          fill="none"
          stroke={strokeColor}
          strokeWidth={1.75}
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength={100}
          initial={reduced ? false : { pathLength: 0.15, opacity: 0.6 }}
          animate={inView || reduced ? { pathLength: 1, opacity: 1 } : { pathLength: 0.15, opacity: 0.6 }}
          transition={reduced ? REDUCED_FADE : { duration: 1.05, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
    </div>
  );
}

/* ── 5-Column Responsive KPI Stat Row with Sparklines ───────────────────── */
export function CorbelSparkKpiStrip({ items = [], colsClass = 'lg:grid-cols-5' }) {
  const safeItems = Array.isArray(items) ? items : [];
  return (
    <section
      aria-label="Key performance figures"
      className={`grid grid-cols-1 gap-3.5 sm:grid-cols-2 ${colsClass}`}
    >
      {safeItems.map((item, idx) => {
        const inverted = Boolean(item.highlight || idx === 0);
        const content = (
          <div
            className={`relative flex h-full min-h-[148px] flex-col justify-between gap-2.5 overflow-hidden rounded-[22px] p-4 sm:p-5 transition-transform duration-200 hover:-translate-y-0.5 ${
              inverted
                ? 'bg-[var(--cb-pill)] text-[var(--cb-on-pill)] shadow-[var(--cb-shadow-lift)]'
                : 'cb-pane'
            }`}
          >
            <div className="space-y-1.5">
              <span
                className={`block truncate text-[12.5px] font-medium ${
                  inverted ? 'opacity-75' : 'cb-muted'
                }`}
              >
                {item.label}
              </span>
              <p className="text-[26px] font-semibold leading-none tracking-[-0.03em] tabular-nums sm:text-[28px]">
                {typeof item.format === 'function' ? item.format(item.value) : item.value}
              </p>
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                {item.delta !== undefined && item.delta !== null ? (
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                      inverted
                        ? item.delta < 0
                          ? 'bg-rose-500/20 text-rose-200 [html[data-theme=dark]_&]:bg-rose-700/20 [html[data-theme=dark]_&]:text-rose-800'
                          : 'bg-emerald-500/20 text-emerald-100 [html[data-theme=dark]_&]:bg-emerald-700/18 [html[data-theme=dark]_&]:text-emerald-800'
                        : item.delta < 0
                          ? 'bg-[var(--cb-down-soft)] text-[var(--cb-down)]'
                          : 'bg-[var(--cb-up-soft)] text-[var(--cb-up)]'
                    }`}
                  >
                    <ArrowUp
                      size={10}
                      strokeWidth={2.5}
                      aria-hidden="true"
                      style={{ transform: item.delta < 0 ? 'rotate(180deg)' : 'rotate(0deg)' }}
                    />
                    <span>
                      {item.delta < 0 ? '−' : ''}
                      {Math.abs(Number(item.delta) || 0).toFixed(item.deltaPrecision ?? 1)}
                      {item.deltaSuffix ?? '%'}
                    </span>
                  </span>
                ) : null}
                {item.subLabel ? (
                  <span
                    className={`truncate text-[11.5px] ${
                      inverted ? 'opacity-70' : 'cb-faint'
                    }`}
                  >
                    {item.subLabel}
                  </span>
                ) : null}
              </div>
            </div>

            {item.sparkline ? (
              <div className="-mx-1 -mb-1 pt-1">
                <CorbelAreaSparkline values={item.sparkline} inverted={inverted} height={32} />
              </div>
            ) : item.progress !== undefined ? (
              <div className="pt-2">
                <div
                  className={`h-1.5 w-full overflow-hidden rounded-full ${
                    inverted ? 'bg-white/20 [html[data-theme=dark]_&]:bg-black/15' : 'cb-well'
                  }`}
                >
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      inverted ? 'bg-current' : 'bg-[var(--cb-up)]'
                    }`}
                    style={{ width: `${Math.max(4, Math.min(100, Number(item.progress) || 0))}%` }}
                  />
                </div>
              </div>
            ) : null}
          </div>
        );

        return item.href ? (
          <Link key={item.label} href={item.href} prefetch={false} className="block h-full">
            {content}
          </Link>
        ) : (
          <div key={item.label} className="h-full">
            {content}
          </div>
        );
      })}
    </section>
  );
}

/* ── Clip-Path Sliding Pill Tab Bar ─────────────────────────────────────── */
export function CorbelClipTabs({
  items = [],
  value,
  onChange,
  label = 'Navigation tabs',
  className = '',
}) {
  const reduced = useReducedMotion();
  const trackRef = useRef(null);
  const btnRefs = useRef([]);
  const [clip, setClip] = useState(null);

  const activeIdx = Math.max(
    0,
    items.findIndex((it) => it.id === value)
  );

  useEffect(() => {
    let rafId = 0;
    const update = () => {
      const track = trackRef.current;
      const activeEl = btnRefs.current[activeIdx];
      if (!track || !activeEl) return;
      const tr = track.getBoundingClientRect();
      const ar = activeEl.getBoundingClientRect();
      const left = Math.max(0, ar.left - tr.left);
      const right = Math.max(0, tr.right - ar.right);
      const top = Math.max(0, ar.top - tr.top);
      const bottom = Math.max(0, tr.bottom - ar.bottom);
      setClip(`inset(${top.toFixed(1)}px ${right.toFixed(1)}px ${bottom.toFixed(1)}px ${left.toFixed(1)}px round 999px)`);
    };
    const scheduleUpdate = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(update);
    };
    scheduleUpdate();
    window.addEventListener('resize', scheduleUpdate);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', scheduleUpdate);
    };
  }, [activeIdx, items.length]);

  return (
    <div
      className={`inline-flex max-w-full overflow-x-auto rounded-full bg-[var(--cb-glass-2)] p-1 shadow-[inset_0_0_0_1px_var(--cb-rim),var(--cb-shadow-lift)] backdrop-blur-md ${className}`}
      role="tablist"
      aria-label={label}
    >
      <div ref={trackRef} className="relative inline-flex items-center">
        {items.map((item, idx) => {
          const active = item.id === value;
          return (
            <button
              key={item.id}
              ref={(el) => {
                btnRefs.current[idx] = el;
              }}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange?.(item.id)}
              className="relative inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full px-4 text-[13px] font-semibold cb-muted transition-colors hover:text-[var(--cb-text)]"
            >
              <span>{item.label}</span>
              {item.count !== undefined ? (
                <span className="rounded-full bg-[var(--cb-well)] px-1.5 py-0.5 text-[10.5px] font-bold leading-none tabular-nums">
                  {item.count}
                </span>
              ) : null}
            </button>
          );
        })}

        {/* Clipped ink overlay: label text flips color cleanly at the pill edge */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 inline-flex items-center bg-[var(--cb-pill)] text-[var(--cb-on-pill)]"
          style={{
            clipPath: clip || 'inset(0 100% 0 0 round 999px)',
            opacity: clip ? 1 : 0,
            transition: reduced
              ? 'opacity 160ms ease'
              : 'clip-path 560ms cubic-bezier(0.22, 1, 0.36, 1) 40ms, opacity 240ms ease',
          }}
        >
          {items.map((item) => (
            <span
              key={item.id}
              className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full px-4 text-[13px] font-semibold"
            >
              <span>{item.label}</span>
              {item.count !== undefined ? (
                <span className="rounded-full bg-white/20 px-1.5 py-0.5 text-[10.5px] font-bold leading-none tabular-nums">
                  {item.count}
                </span>
              ) : null}
            </span>
          ))}
        </span>
      </div>
    </div>
  );
}

/* ── Interactive Comparison Area Chart Card (SVG + Crosshair + Keyboard) ─ */
export function CorbelComparisonAreaChart({
  title = 'Revenue over time',
  subtitle = '',
  totalValue = 0,
  deltaPct = null,
  series = [],
  showComparison = true,
  currentLabel = 'This period',
  previousLabel = 'Previous period',
  formatValue = formatMoneyDetailed,
  formatAxis = (v) => (v >= 1000 ? `$${(v / 1000).toFixed(1)}k` : `$${Math.round(v)}`),
}) {
  const uid = useId().replace(/:/g, '');
  const reduced = useReducedMotion();
  const [activeIdx, setActiveIdx] = useState(null);
  const svgRef = useRef(null);

  const safeSeries = useMemo(() => {
    const arr = Array.isArray(series) ? series.filter((d) => d && typeof d === 'object') : [];
    return arr.length ? arr : [{ label: '—', current: 0, previous: 0 }];
  }, [series]);

  const width = 820;
  const height = 280;
  const padL = 56;
  const padR = 18;
  const padT = 18;
  const padB = 34;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;

  const maxVal = useMemo(() => {
    const vals = safeSeries.flatMap((d) => [
      Number(d.current) || 0,
      showComparison ? Number(d.previous) || 0 : 0,
    ]);
    return Math.max(...vals, 0.01) * 1.15;
  }, [safeSeries, showComparison]);

  const xOf = (i) =>
    safeSeries.length <= 1
      ? padL + innerW / 2
      : padL + (i / (safeSeries.length - 1)) * innerW;
  const yOf = (v) => padT + innerH - Math.min(1, Math.max(0, (Number(v) || 0) / maxVal)) * innerH;

  const buildSmoothPath = (pts) => {
    if (pts.length === 0) return '';
    if (pts.length === 1) return `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
    let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
    for (let i = 0; i < pts.length - 1; i += 1) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const cx = (p0[0] + p1[0]) / 2;
      d += `C${cx.toFixed(1)},${p0[1].toFixed(1)} ${cx.toFixed(1)},${p1[1].toFixed(1)} ${p1[0].toFixed(1)},${p1[1].toFixed(1)}`;
    }
    return d;
  };

  const curPts = safeSeries.map((d, i) => [xOf(i), yOf(d.current)]);
  const prevPts = safeSeries.map((d, i) => [xOf(i), yOf(d.previous)]);
  const curLine = buildSmoothPath(curPts);
  const prevLine = buildSmoothPath(prevPts);
  const baseLineY = padT + innerH;
  const areaPath =
    curPts.length > 0
      ? `${curLine}L${curPts[curPts.length - 1][0].toFixed(1)},${baseLineY.toFixed(1)}L${curPts[0][0].toFixed(1)},${baseLineY.toFixed(1)}Z`
      : '';

  const pickIndex = (clientX) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect || !rect.width) return null;
    const relX = ((clientX - rect.left) / rect.width) * width;
    const t = Math.max(0, Math.min(1, (relX - padL) / innerW));
    return Math.round(t * (safeSeries.length - 1));
  };

  const handleKeyDown = (e) => {
    if (!safeSeries.length) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      setActiveIdx((prev) => (prev === null ? 0 : Math.min(safeSeries.length - 1, prev + 1)));
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setActiveIdx((prev) =>
        prev === null ? safeSeries.length - 1 : Math.max(0, prev - 1)
      );
    } else if (e.key === 'Escape') {
      setActiveIdx(null);
    }
  };

  const activePoint = activeIdx !== null ? safeSeries[activeIdx] : null;
  const activeDelta =
    activePoint && (Number(activePoint.previous) || 0) > 0
      ? ((Number(activePoint.current) - Number(activePoint.previous)) /
          Number(activePoint.previous)) *
        100
      : null;

  const yTicks = [0, 0.25, 0.5, 0.75, 1];
  const labelStride = Math.max(1, Math.ceil(safeSeries.length / 8));

  return (
    <section className="cb-pane p-5 sm:p-6" aria-label={title}>
      <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[15px] font-semibold">{title}</h2>
          <div className="mt-1 flex flex-wrap items-center gap-2.5">
            <b className="text-[28px] font-semibold leading-none tracking-[-0.03em] tabular-nums sm:text-[32px]">
              {formatValue(totalValue)}
            </b>
            {showComparison && deltaPct !== null && Number.isFinite(deltaPct) ? (
              <CorbelDeltaPill value={deltaPct} />
            ) : null}
          </div>
          {subtitle ? <p className="cb-faint mt-1.5 text-xs">{subtitle}</p> : null}
        </div>
        <ul className="cb-muted flex list-none items-center gap-4 text-xs font-medium" aria-hidden="true">
          <li className="flex items-center gap-1.5">
            <span className="h-[2.5px] w-4 rounded-full bg-[var(--cb-primary)]" />
            <span>{currentLabel}</span>
          </li>
          {showComparison ? (
            <li className="flex items-center gap-1.5">
              <span className="h-0 w-4 border-t-[2px] border-dashed border-[var(--cb-faint)]" />
              <span>{previousLabel}</span>
            </li>
          ) : null}
        </ul>
      </header>

      <div
        className="relative select-none rounded-2xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--cb-primary)]"
        tabIndex={0}
        role="group"
        aria-label={`${title} interactive chart. Use left and right arrow keys to inspect periods.`}
        onKeyDown={handleKeyDown}
        onPointerMove={(e) => setActiveIdx(pickIndex(e.clientX))}
        onPointerLeave={() => setActiveIdx(null)}
        onBlur={() => setActiveIdx(null)}
      >
        <svg
          ref={svgRef}
          viewBox={`0 0 ${width} ${height}`}
          className="block h-auto w-full overflow-visible"
          role="img"
          aria-label={`${title}: total ${formatValue(totalValue)}`}
        >
          <defs>
            <linearGradient id={`${uid}-area`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="var(--cb-primary)" stopOpacity="0.28" />
              <stop offset="1" stopColor="var(--cb-primary)" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Horizontal dashed gridlines + Y labels */}
          {yTicks.map((t) => {
            const val = maxVal * (1 - t);
            const y = padT + innerH * t;
            return (
              <g key={t}>
                <line
                  x1={padL}
                  x2={width - padR}
                  y1={y}
                  y2={y}
                  stroke="var(--cb-line-2)"
                  strokeDasharray={t === 1 ? undefined : '4 4'}
                  strokeWidth={1}
                />
                <text
                  x={padL - 10}
                  y={y + 4}
                  textAnchor="end"
                  fill="var(--cb-faint)"
                  fontSize="11"
                  className="tabular-nums"
                >
                  {formatAxis(val)}
                </text>
              </g>
            );
          })}

          {/* X-axis labels */}
          {safeSeries.map((d, i) => {
            if (i % labelStride !== 0 && i !== safeSeries.length - 1) return null;
            return (
              <text
                key={`${d.label}-${i}`}
                x={xOf(i)}
                y={height - 8}
                textAnchor={i === safeSeries.length - 1 ? 'end' : i === 0 ? 'start' : 'middle'}
                fill="var(--cb-faint)"
                fontSize="11"
              >
                {d.label}
              </text>
            );
          })}

          {areaPath ? <path d={areaPath} fill={`url(#${uid}-area)`} /> : null}

          {showComparison && prevLine ? (
            <path
              d={prevLine}
              fill="none"
              stroke="var(--cb-faint)"
              strokeWidth={1.75}
              strokeDasharray="5 5"
              strokeOpacity={0.75}
            />
          ) : null}

          {curLine ? (
            <motion.path
              d={curLine}
              fill="none"
              stroke="var(--cb-primary)"
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={reduced ? false : { opacity: 0.4 }}
              animate={{ opacity: 1 }}
              transition={FADE}
            />
          ) : null}

          {/* Active crosshair + dual dots */}
          {activeIdx !== null && activePoint ? (
            <g>
              <line
                x1={xOf(activeIdx)}
                x2={xOf(activeIdx)}
                y1={padT}
                y2={baseLineY}
                stroke="var(--cb-primary)"
                strokeOpacity={0.45}
                strokeDasharray="4 4"
                strokeWidth={1.25}
              />
              {showComparison ? (
                <circle
                  cx={xOf(activeIdx)}
                  cy={yOf(activePoint.previous)}
                  r={4.5}
                  fill="var(--cb-surface)"
                  stroke="var(--cb-faint)"
                  strokeWidth={2}
                />
              ) : null}
              <circle
                cx={xOf(activeIdx)}
                cy={yOf(activePoint.current)}
                r={5.5}
                fill="var(--cb-surface)"
                stroke="var(--cb-primary)"
                strokeWidth={2.5}
              />
            </g>
          ) : null}
        </svg>

        {/* Floating tooltip card */}
        {activeIdx !== null && activePoint ? (
          <div
            className="cb-tip pointer-events-none absolute top-2 z-10 min-w-[168px] rounded-[14px] px-3.5 py-2.5 text-xs"
            style={{
              left: `${Math.min(82, Math.max(18, (xOf(activeIdx) / width) * 100))}%`,
              transform: 'translateX(-50%)',
            }}
            aria-hidden="true"
          >
            <p className="mb-1.5 font-semibold">{activePoint.label}</p>
            <div className="flex items-center justify-between gap-4">
              <span className="opacity-75">{currentLabel}</span>
              <b className="tabular-nums">{formatValue(activePoint.current)}</b>
            </div>
            {showComparison ? (
              <div className="mt-1 flex items-center justify-between gap-4">
                <span className="opacity-75">{previousLabel}</span>
                <b className="tabular-nums">{formatValue(activePoint.previous)}</b>
              </div>
            ) : null}
            {showComparison && activeDelta !== null ? (
              <p
                className={`mt-1.5 font-semibold tabular-nums ${
                  activeDelta >= 0 ? 'text-emerald-300' : 'text-rose-300'
                }`}
              >
                {activeDelta >= 0 ? '+' : ''}
                {activeDelta.toFixed(1)}% vs prior
              </p>
            ) : null}
          </div>
        ) : null}

        <p className="sr-only" aria-live="polite">
          {activePoint ? `${activePoint.label}: ${formatValue(activePoint.current)}` : ''}
        </p>
      </div>

      {/* Accessible summary table */}
      <table className="sr-only">
        <caption>{title} data table</caption>
        <thead>
          <tr>
            <th>Period</th>
            <th>{currentLabel}</th>
            {showComparison ? <th>{previousLabel}</th> : null}
          </tr>
        </thead>
        <tbody>
          {safeSeries.map((d, i) => (
            <tr key={`${d.label}-${i}`}>
              <td>{d.label}</td>
              <td>{formatValue(d.current)}</td>
              {showComparison ? <td>{formatValue(d.previous)}</td> : null}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

/* ── Channel / Store Split Card ─────────────────────────────────────────── */
export function CorbelSplitCard({
  title = 'Channel split',
  left = { label: 'Primary', sub: '', value: 0, delta: null, color: 'var(--cb-c1)' },
  right = { label: 'Other DSPs', sub: '', value: 0, delta: null, color: 'var(--cb-c2)' },
  formatValue = formatMoneyDetailed,
  insight = '',
}) {
  const total = Math.max(0.0001, (Number(left.value) || 0) + (Number(right.value) || 0));
  const leftPct = Math.round(((Number(left.value) || 0) / total) * 100);
  const rightPct = Math.max(0, 100 - leftPct);

  return (
    <section className="cb-pane flex h-full flex-col justify-between p-5 sm:p-6" aria-label={title}>
      <div className="space-y-5">
        <h2 className="text-[15px] font-semibold">{title}</h2>

        <div className="space-y-2.5">
          <div className="flex items-baseline justify-between gap-2 text-xs">
            <span>
              <b className="text-xl font-semibold tabular-nums">{leftPct}%</b>{' '}
              <span className="cb-muted">{left.label}</span>
            </span>
            <span>
              <b className="text-xl font-semibold tabular-nums">{rightPct}%</b>{' '}
              <span className="cb-muted">{right.label}</span>
            </span>
          </div>
          <div
            className="flex h-3 w-full gap-1 overflow-hidden rounded-full bg-[var(--cb-well)]"
            role="img"
            aria-label={`${left.label} ${leftPct}%, ${right.label} ${rightPct}%`}
          >
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${Math.max(4, leftPct)}%`,
                background: left.color || 'var(--cb-c1)',
              }}
            />
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${Math.max(4, rightPct)}%`,
                background: right.color || 'var(--cb-c2)',
              }}
            />
          </div>
        </div>

        <ul className="divide-y divide-[var(--cb-line)]">
          {[left, right].map((row, idx) => (
            <li key={`${row.label}-${idx}`} className="flex items-center gap-3 py-3.5 first:pt-1">
              <span
                className="h-3 w-3 shrink-0 rounded-[4px]"
                style={{ background: row.color || (idx === 0 ? 'var(--cb-c1)' : 'var(--cb-c2)') }}
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{row.label}</p>
                {row.sub ? <p className="cb-faint truncate text-xs">{row.sub}</p> : null}
              </div>
              <div className="text-right">
                <p className="text-sm font-semibold tabular-nums">{formatValue(row.value)}</p>
                {row.delta !== null && row.delta !== undefined ? (
                  <div className="mt-0.5">
                    <CorbelDeltaPill value={row.delta} />
                  </div>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      </div>

      {insight ? (
        <div className="mt-4 rounded-[14px] bg-[var(--cb-well)] px-3.5 py-2.5 text-xs cb-muted leading-relaxed">
          {insight}
        </div>
      ) : null}
    </section>
  );
}

/* ── Ordered Conversion / Coverage Funnel Card ──────────────────────────── */
export function CorbelFunnelCard({
  title = 'Distribution funnel',
  subtitle = '',
  steps = [],
}) {
  const safeSteps = Array.isArray(steps) ? steps.filter((s) => s && typeof s === 'object') : [];
  const base = Math.max(1, Number(safeSteps[0]?.value) || 1);

  const drops = safeSteps.map((step, idx) => {
    if (idx === 0) return null;
    const prevVal = Math.max(1, Number(safeSteps[idx - 1]?.value) || 1);
    const curVal = Math.max(0, Number(step.value) || 0);
    return Math.max(0, ((prevVal - curVal) / prevVal) * 100);
  });
  const worstDrop = Math.max(0, ...drops.filter((d) => d !== null));

  return (
    <section className="cb-pane p-5 sm:p-6" aria-label={title}>
      <header className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-[15px] font-semibold">{title}</h2>
        {subtitle ? <span className="cb-faint text-xs">{subtitle}</span> : null}
      </header>

      <ol className="space-y-2.5">
        {safeSteps.map((step, idx) => {
          const val = Math.max(0, Number(step.value) || 0);
          const pctOfFirst = Math.min(100, Math.round((val / base) * 100));
          const dropPct = drops[idx];
          const isWorst = dropPct !== null && dropPct > 0 && Math.abs(dropPct - worstDrop) < 0.1;
          return (
            <li key={step.label} className="space-y-1.5">
              {dropPct !== null ? (
                <div className="flex items-center gap-2 pl-1 text-[11px]">
                  <span
                    className={`rounded-full px-2 py-0.5 font-semibold tabular-nums ${
                      isWorst
                        ? 'bg-[var(--cb-down-soft)] text-[var(--cb-down)]'
                        : 'bg-[var(--cb-well)] cb-faint'
                    }`}
                  >
                    {dropPct.toFixed(1)}% drop off
                  </span>
                </div>
              ) : null}
              <div className="flex items-baseline justify-between gap-3 text-xs">
                <span className="font-medium">{step.label}</span>
                <div className="flex items-baseline gap-2.5">
                  <b className="text-sm font-semibold tabular-nums">{formatInt(val)}</b>
                  <span className="cb-faint w-9 text-right tabular-nums">{pctOfFirst}%</span>
                </div>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--cb-well)]">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.max(val > 0 ? 4 : 0, pctOfFirst)}%`,
                    background: 'var(--cb-primary)',
                    opacity: Math.max(0.45, 1 - idx * 0.14),
                  }}
                />
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/* ── Top Items Ranked List Card with Inline Mini Progress Bar ───────────── */
export function CorbelTopItemsCard({
  title = 'Top items',
  actionLabel = '',
  actionHref = '',
  items = [],
  formatPrimary = formatMoneyDetailed,
  formatSecondary = (n) => `${formatCompactNumber(n)} streams`,
  onSelectItem = null,
}) {
  const safeItems = Array.isArray(items) ? items : [];
  const maxVal = Math.max(
    0.0001,
    ...safeItems.map((it) => Math.max(0, Number(it.value) || 0))
  );

  return (
    <section className="cb-pane overflow-hidden" aria-label={title}>
      <header className="flex items-center justify-between border-b border-[var(--cb-line)] px-5 py-4">
        <h2 className="text-[15px] font-semibold">{title}</h2>
        {actionLabel && actionHref ? (
          <Link
            href={actionHref}
            prefetch={false}
            className="cb-muted text-xs font-semibold hover:text-[var(--cb-text)]"
          >
            {actionLabel} →
          </Link>
        ) : null}
      </header>

      {safeItems.length === 0 ? (
        <p className="cb-faint py-10 text-center text-sm">No ranked items yet.</p>
      ) : (
        <ul className="divide-y divide-[var(--cb-line)]">
          {safeItems.map((item, idx) => {
            const pct = Math.max(4, Math.min(100, ((Number(item.value) || 0) / maxVal) * 100));
            const inner = (
              <>
                <span className="cb-faint w-5 shrink-0 text-xs font-semibold tabular-nums">
                  {idx + 1}
                </span>
                {item.image ? (
                  <img
                    src={item.image}
                    alt=""
                    width={36}
                    height={36}
                    className="h-9 w-9 shrink-0 rounded-xl border border-[var(--cb-line)] object-cover"
                  />
                ) : (
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[var(--cb-well)] text-xs font-bold">
                    {initialsOf(item.title || 'SD')}
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{item.title || 'Untitled'}</p>
                  {item.subtitle ? (
                    <p className="cb-faint truncate text-xs">{item.subtitle}</p>
                  ) : null}
                  <div className="mt-1.5 h-1 w-full max-w-[140px] overflow-hidden rounded-full bg-[var(--cb-well)]">
                    <div
                      className="h-full rounded-full bg-[var(--cb-primary)]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-sm font-semibold tabular-nums">{formatPrimary(item.value)}</p>
                  {item.secondary !== undefined ? (
                    <p className="cb-faint text-[11.5px] tabular-nums">
                      {formatSecondary(item.secondary)}
                    </p>
                  ) : null}
                </div>
              </>
            );

            if (item.href) {
              return (
                <li key={item.id || `${item.title}-${idx}`}>
                  <Link
                    href={item.href}
                    prefetch={false}
                    className="cb-row flex items-center gap-3 px-5 py-3.5 transition-colors"
                  >
                    {inner}
                  </Link>
                </li>
              );
            }

            if (typeof onSelectItem === 'function') {
              return (
                <li key={item.id || `${item.title}-${idx}`}>
                  <motion.button
                    type="button"
                    whileTap={{ scale: PRESS_SCALE }}
                    transition={SPRING_SNAPPY}
                    onClick={() => onSelectItem(item)}
                    className="cb-row flex w-full items-center gap-3 px-5 py-3.5 text-left transition-colors"
                  >
                    {inner}
                  </motion.button>
                </li>
              );
            }

            return (
              <li
                key={item.id || `${item.title}-${idx}`}
                className="flex items-center gap-3 px-5 py-3.5"
              >
                {inner}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/* ── Vertical Rounded Cadence Bars (Corbel "When people buy" style) ─────── */
export function CorbelCadenceBars({
  title = 'When releases perform',
  modes = [],
  formatValue = formatCompactNumber,
  unitLabel = 'streams',
  emptyText = 'Release dates are needed to chart performance cadence.',
}) {
  const reduced = useReducedMotion();
  const safeModes = Array.isArray(modes) ? modes.filter((m) => m && m.id) : [];
  const [modeId, setModeId] = useState(safeModes[0]?.id || '');
  const activeMode = safeModes.find((m) => m.id === modeId) || safeModes[0];
  const bars = useMemo(() => (Array.isArray(activeMode?.items) ? activeMode.items : []), [activeMode]);

  const peakIdx = useMemo(() => {
    if (!bars.length) return -1;
    let best = 0;
    for (let i = 1; i < bars.length; i += 1) {
      if ((Number(bars[i].value) || 0) > (Number(bars[best].value) || 0)) best = i;
    }
    return best;
  }, [bars]);

  const [hoveredIdx, setHoveredIdx] = useState(null);
  const effectiveIdx =
    hoveredIdx !== null && hoveredIdx >= 0 && hoveredIdx < bars.length ? hoveredIdx : peakIdx;

  const total = useMemo(
    () => bars.reduce((acc, item) => acc + Math.max(0, Number(item.value) || 0), 0),
    [bars]
  );
  const maxVal = useMemo(
    () => Math.max(1, ...bars.map((item) => Math.max(0, Number(item.value) || 0))),
    [bars]
  );

  const activeItem = effectiveIdx >= 0 ? bars[effectiveIdx] : null;
  const activeShare =
    activeItem && total > 0 ? ((Math.max(0, Number(activeItem.value) || 0) / total) * 100).toFixed(1) : '0.0';

  const handleBarKey = (idx) => (e) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      setHoveredIdx(Math.min(bars.length - 1, idx + 1));
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setHoveredIdx(Math.max(0, idx - 1));
    } else if (e.key === 'Escape') {
      setHoveredIdx(null);
    }
  };

  return (
    <section className="cb-pane flex h-full flex-col justify-between p-5 sm:p-6" aria-label={title}>
      <div>
        <header className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[15px] font-semibold">{title}</h2>
          {safeModes.length > 1 ? (
            <div
              role="group"
              aria-label={`${title} breakdown mode`}
              className="cb-well inline-flex items-center rounded-full p-0.5"
            >
              {safeModes.map((m) => {
                const on = m.id === activeMode?.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => {
                      setModeId(m.id);
                      setHoveredIdx(null);
                    }}
                    className={`relative rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                      on ? 'bg-[var(--cb-glass-3)] text-[var(--cb-text)] shadow-sm [html[data-theme=dark]_&]:bg-white/15' : 'cb-muted hover:text-[var(--cb-text)]'
                    }`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
          ) : null}
        </header>

        {activeItem && total > 0 ? (
          <p className="mt-2 flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 text-xs">
            <span className="cb-muted">
              {effectiveIdx === peakIdx ? 'Busiest' : 'Selected'}:{' '}
              <strong className="text-[var(--cb-text)]">{activeItem.fullLabel || activeItem.label}</strong>
            </span>
            <span className="font-semibold tabular-nums">{formatValue(activeItem.value)}</span>
            <span className="cb-faint tabular-nums">
              {activeShare}% of {unitLabel}
              {activeItem.count !== undefined ? ` · ${activeItem.count} rel.` : ''}
            </span>
          </p>
        ) : null}
      </div>

      {bars.length === 0 || total === 0 ? (
        <p className="cb-faint py-16 text-center text-sm">{emptyText}</p>
      ) : (
        <>
          <div
            className="mt-6 grid h-[212px] items-end gap-2.5 sm:gap-3.5"
            style={{ gridTemplateColumns: `repeat(${bars.length}, minmax(0, 1fr))` }}
            role="group"
            aria-label={`${title} bar chart. Use left and right arrow keys to inspect bars.`}
            onPointerLeave={() => setHoveredIdx(null)}
          >
            {bars.map((bar, idx) => {
              const val = Math.max(0, Number(bar.value) || 0);
              const pctHeight = val > 0 ? Math.max(8, Math.round((val / maxVal) * 100)) : 3;
              const isActive = idx === effectiveIdx;
              return (
                <button
                  key={`${activeMode?.id}-${bar.label}`}
                  type="button"
                  onPointerEnter={() => setHoveredIdx(idx)}
                  onFocus={() => setHoveredIdx(idx)}
                  onBlur={() => setHoveredIdx(null)}
                  onKeyDown={handleBarKey(idx)}
                  aria-label={
                    bar.fullLabel && bar.fullLabel !== bar.label
                      ? `${bar.label}, ${bar.fullLabel}: ${formatValue(val)} ${unitLabel}`
                      : `${bar.label}: ${formatValue(val)} ${unitLabel}`
                  }
                  className="group flex h-full flex-col items-center justify-end gap-2.5 rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--cb-primary)]"
                >
                  <div className="flex h-[176px] w-full items-end justify-center">
                    <motion.span
                      className={`block w-full max-w-[34px] origin-bottom rounded-t-[10px] rounded-b-[5px] transition-opacity duration-200 ${
                        isActive ? 'bg-[var(--cb-pill)] opacity-100' : 'bg-[var(--cb-c2)] opacity-70 group-hover:opacity-90'
                      }`}
                      style={{ height: `${pctHeight}%` }}
                      initial={reduced ? false : { scaleY: 0.08, opacity: 0.35 }}
                      animate={{ scaleY: 1, opacity: isActive ? 1 : 0.7 }}
                      transition={reduced ? REDUCED_FADE : { duration: 0.56, delay: idx * 0.035, ease: [0.22, 1, 0.36, 1] }}
                    />
                  </div>
                  <span
                    className={`truncate text-[11px] font-medium transition-colors ${
                      isActive ? 'text-[var(--cb-text)]' : 'cb-faint'
                    }`}
                  >
                    {bar.label}
                  </span>
                </button>
              );
            })}
          </div>

          <table className="sr-only">
            <caption>{title} summary</caption>
            <thead>
              <tr>
                <th>Period</th>
                <th>{unitLabel}</th>
              </tr>
            </thead>
            <tbody>
              {bars.map((bar) => (
                <tr key={bar.label}>
                  <td>{bar.fullLabel || bar.label}</td>
                  <td>{formatValue(bar.value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </section>
  );
}
