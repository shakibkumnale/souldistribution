'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Calculator, Info } from 'lucide-react';
import { CorbelSegmented } from '@/components/corbel/CorbelPrimitives';
import {
  GsapVelocityRange,
  useGsapNumber,
  useGsapSliderVelocity,
} from '@/components/corbel/GsapMotionKit';

const USD_TO_INR = 84;

// Illustrative industry average payout-per-stream ranges (USD). Actual DSP payouts vary by territory, tier, and month.
const PLATFORM_PRESETS = {
  balanced: {
    label: 'Global Mix',
    desc: 'Typical independent catalog blend',
    shares: [
      { name: 'Spotify', share: 0.44, rate: 0.0033, color: 'var(--cb-c1)' },
      { name: 'Apple Music', share: 0.16, rate: 0.0068, color: 'var(--cb-c2)' },
      { name: 'YouTube Music', share: 0.24, rate: 0.0018, color: 'var(--cb-c3)' },
      { name: 'Amazon & Others', share: 0.16, rate: 0.0036, color: 'var(--cb-c4)' },
    ],
  },
  india: {
    label: 'India DSPs',
    desc: 'Strong JioSaavn, YouTube & Spotify India traffic',
    shares: [
      { name: 'Spotify', share: 0.36, rate: 0.0014, color: 'var(--cb-c1)' },
      { name: 'YouTube Music', share: 0.32, rate: 0.001, color: 'var(--cb-c3)' },
      { name: 'JioSaavn & Wynk', share: 0.22, rate: 0.0009, color: 'var(--cb-c2)' },
      { name: 'Apple & Others', share: 0.1, rate: 0.0038, color: 'var(--cb-c4)' },
    ],
  },
  tier1: {
    label: 'Global Tier-1',
    desc: 'Higher US / UK / EU paid subscriber mix',
    shares: [
      { name: 'Spotify', share: 0.42, rate: 0.0041, color: 'var(--cb-c1)' },
      { name: 'Apple Music', share: 0.28, rate: 0.0078, color: 'var(--cb-c2)' },
      { name: 'Amazon Music', share: 0.16, rate: 0.0048, color: 'var(--cb-c4)' },
      { name: 'YouTube Music', share: 0.14, rate: 0.0022, color: 'var(--cb-c3)' },
    ],
  },
};

const PLAN_OPTIONS = [
  { id: 'premium', label: 'Premium (100%)', split: 1, feeInr: 1199 },
  { id: 'pro', label: 'Pro (50%)', split: 0.5, feeInr: 599 },
  { id: 'basic', label: 'Basic (₹99/yr)', split: 0, feeInr: 99 },
];

const QUICK_PRESETS = [10_000, 50_000, 250_000, 1_000_000];
const STREAM_TICKS = [
  { value: 1_000, label: '1K' },
  { value: 500_000, label: '500K' },
  { value: 1_000_000, label: '1M' },
  { value: 1_500_000, label: '1.5M' },
  { value: 2_000_000, label: '2M' },
];
const GROWTH_TICKS = [
  { value: 0, label: '0%' },
  { value: 50, label: '+50%' },
  { value: 100, label: '+100%' },
  { value: 150, label: '+150%' },
];

export default function RevenueCalculator() {
  const [monthlyStreams, setMonthlyStreams] = useState(100_000);
  const [presetKey, setPresetKey] = useState('balanced');
  const [planKey, setPlanKey] = useState('premium');
  const [currency, setCurrency] = useState('INR');
  const [growthPct, setGrowthPct] = useState(10);

  const { badgeRef: streamsBadgeRef, onVelocityValue: onStreamsVelocity } =
    useGsapSliderVelocity(8);
  const { badgeRef: growthBadgeRef, onVelocityValue: onGrowthVelocity } =
    useGsapSliderVelocity(7);

  const preset = PLATFORM_PRESETS[presetKey] || PLATFORM_PRESETS.balanced;
  const plan = PLAN_OPTIONS.find((p) => p.id === planKey) || PLAN_OPTIONS[0];

  const calc = useMemo(() => {
    const grossByPlatform = preset.shares.map((p) => {
      const streams = Math.round(monthlyStreams * p.share);
      const grossUsd = streams * p.rate;
      const artistUsd = grossUsd * plan.split;
      return { ...p, streams, grossUsd, artistUsd };
    });

    const monthlyGrossUsd = grossByPlatform.reduce((s, p) => s + p.grossUsd, 0);
    const monthlyArtistUsd = grossByPlatform.reduce((s, p) => s + p.artistUsd, 0);
    const blendedRateUsd = monthlyStreams > 0 ? monthlyGrossUsd / monthlyStreams : 0;

    // 12-month compounded projection
    let yearlyArtistUsd = 0;
    let cur = monthlyArtistUsd;
    const g = Math.max(0, Number(growthPct) || 0) / 100 / 12;
    for (let m = 0; m < 12; m += 1) {
      yearlyArtistUsd += cur;
      cur *= 1 + g;
    }

    const planFeeUsd = plan.feeInr / USD_TO_INR;
    const netYearlyUsd = Math.max(0, yearlyArtistUsd - planFeeUsd);

    return {
      grossByPlatform,
      monthlyGrossUsd,
      monthlyArtistUsd,
      yearlyArtistUsd,
      netYearlyUsd,
      blendedRateUsd,
    };
  }, [monthlyStreams, preset, plan, growthPct]);

  // Smooth GSAP numeric readouts
  const animatedStreams = useGsapNumber(monthlyStreams, { duration: 0.36 });
  const animatedMonthlyUsd = useGsapNumber(calc.monthlyArtistUsd, { duration: 0.42 });
  const animatedYearlyUsd = useGsapNumber(calc.yearlyArtistUsd, { duration: 0.46 });
  const animatedNetYearlyUsd = useGsapNumber(calc.netYearlyUsd, { duration: 0.46 });

  const formatMoney = (usd) => {
    if (currency === 'INR') {
      return `₹${Math.round(usd * USD_TO_INR).toLocaleString('en-IN')}`;
    }
    if (Math.abs(usd) > 0 && Math.abs(usd) < 10) {
      return `$${usd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    }
    return `$${Math.round(usd).toLocaleString('en-US')}`;
  };

  const formatCompactStreams = (n) => {
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
    if (n >= 1_000) return `${Math.round(n / 1_000)}K`;
    return String(Math.round(n));
  };

  const handleStreamsChange = (next) => {
    setMonthlyStreams(next);
    onStreamsVelocity(next);
  };

  const handleGrowthChange = (next) => {
    setGrowthPct(next);
    onGrowthVelocity(next * 1500);
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Left Controls Panel */}
      <div className="cb-pane space-y-6 p-6 sm:p-8 lg:col-span-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--cb-well)] px-3 py-1 text-xs font-semibold cb-muted">
              <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Royalty Estimator</span>
            </span>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">
              Estimate Your Streaming Earnings
            </h2>
            <p className="cb-muted mt-1.5 text-sm">
              Model monthly &amp; annual royalties across platforms, audience mix, and royalty tier.
            </p>
          </div>
          <CorbelSegmented
            small
            layoutId="calc-currency"
            label="Display currency"
            value={currency}
            onChange={setCurrency}
            items={[
              { id: 'INR', label: '₹ INR' },
              { id: 'USD', label: '$ USD' },
            ]}
          />
        </div>

        {/* Streams GSAP Velocity Slider */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <label htmlFor="calc-streams" className="text-sm font-semibold">
              Monthly Streams
            </label>
            <span
              ref={streamsBadgeRef}
              className="inline-block origin-center rounded-full bg-[var(--cb-well)] px-3.5 py-1 text-2xl font-bold tabular-nums tracking-tight will-change-transform"
            >
              {Math.round(animatedStreams).toLocaleString('en-US')}
            </span>
          </div>

          <GsapVelocityRange
            id="calc-streams"
            label="Monthly Streams"
            min={1000}
            max={2000000}
            step={1000}
            value={monthlyStreams}
            onChange={handleStreamsChange}
            formatTooltip={formatCompactStreams}
            ticks={STREAM_TICKS}
          />

          <div className="flex flex-wrap items-center gap-2 pt-1">
            {QUICK_PRESETS.map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => handleStreamsChange(val)}
                className={`rounded-full px-3.5 py-1 text-xs font-semibold transition-all active:scale-95 ${
                  monthlyStreams === val
                    ? 'bg-[var(--cb-pill)] text-[var(--cb-on-pill)]'
                    : 'bg-[var(--cb-well)] cb-muted hover:text-[var(--cb-text)]'
                }`}
              >
                {val >= 1_000_000 ? `${val / 1_000_000}M` : `${val / 1000}K`}
              </button>
            ))}
          </div>
        </div>

        {/* Audience Mix + Plan Split (Gliding Corbel Segmented Pills) */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <span className="block text-xs font-semibold uppercase tracking-wider cb-faint">
              Audience Market Mix
            </span>
            <CorbelSegmented
              small
              layoutId="calc-market-mix"
              label="Audience Market Mix"
              value={presetKey}
              onChange={setPresetKey}
              items={Object.entries(PLATFORM_PRESETS).map(([k, p]) => ({
                id: k,
                label: p.label,
              }))}
            />
            <p className="cb-faint text-xs">{preset.desc}</p>
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-semibold uppercase tracking-wider cb-faint">
              Royalty Tier
            </span>
            <CorbelSegmented
              small
              layoutId="calc-plan-tier"
              label="Royalty Tier"
              value={planKey}
              onChange={setPlanKey}
              items={PLAN_OPTIONS.map((p) => ({
                id: p.id,
                label: p.label,
              }))}
            />
          </div>
        </div>

        {/* Growth GSAP Velocity Slider */}
        <div className="space-y-2 border-t border-[var(--cb-line)] pt-4">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="calc-growth" className="font-semibold">
              Projected Annual Audience Growth
            </label>
            <span
              ref={growthBadgeRef}
              className="inline-block origin-center rounded-full bg-[var(--cb-well)] px-2.5 py-0.5 font-bold tabular-nums will-change-transform"
            >
              +{growthPct}% / yr
            </span>
          </div>
          <GsapVelocityRange
            id="calc-growth"
            label="Projected Annual Audience Growth"
            min={0}
            max={150}
            step={5}
            value={growthPct}
            onChange={handleGrowthChange}
            formatTooltip={(v) => `+${v}% / yr`}
            ticks={GROWTH_TICKS}
            compact
          />
        </div>
      </div>

      {/* Right Result Summary Card */}
      <div className="cb-ocean flex flex-col justify-between gap-6 p-6 sm:p-8 lg:col-span-5">
        <div className="space-y-5">
          <div>
            <p className="cb-faint text-xs font-semibold uppercase tracking-wider">
              Estimated Monthly Take-Home
            </p>
            <p className="mt-2 text-4xl font-bold tracking-[-0.03em] tabular-nums sm:text-5xl">
              {formatMoney(animatedMonthlyUsd)}
            </p>
            <p className="cb-muted mt-1 text-xs">
              Blended market rate: ~${calc.blendedRateUsd.toFixed(4)} / stream ·{' '}
              {Math.round(plan.split * 100)}% artist share
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-[14px] bg-white/10 p-3.5">
              <p className="text-[11px] opacity-75">Projected 12-Month</p>
              <p className="mt-1 text-lg font-bold tabular-nums">
                {formatMoney(animatedYearlyUsd)}
              </p>
            </div>
            <div className="rounded-[14px] bg-white/10 p-3.5">
              <p className="text-[11px] opacity-75">After Plan Fee</p>
              <p className="mt-1 text-lg font-bold tabular-nums">
                {formatMoney(animatedNetYearlyUsd)}
              </p>
            </div>
          </div>

          {/* Stacked Pill Split Bar */}
          <div className="space-y-2.5">
            <div className="flex h-3 w-full gap-1 overflow-hidden rounded-full bg-white/15">
              {calc.grossByPlatform.map((p) => (
                <div
                  key={p.name}
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.max(4, p.share * 100)}%`,
                    background: p.color,
                  }}
                />
              ))}
            </div>
            <ul className="space-y-1.5 text-xs">
              {calc.grossByPlatform.map((p) => (
                <li key={p.name} className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 opacity-85">
                    <span
                      className="h-2.5 w-2.5 rounded-[3px]"
                      style={{ background: p.color }}
                      aria-hidden="true"
                    />
                    <span>{p.name}</span>
                    <span className="opacity-65 tabular-nums">{Math.round(p.share * 100)}%</span>
                  </span>
                  <span className="font-semibold tabular-nums">{formatMoney(p.artistUsd)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="space-y-3 border-t border-white/15 pt-4">
          <Link
            href="/services"
            prefetch={false}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-[#121212] transition-opacity hover:opacity-90"
          >
            <span>Compare Plans &amp; Start Releasing</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <p className="flex items-start gap-1.5 text-[11px] leading-snug opacity-70">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>
              Estimates are illustrative based on typical industry payout ranges; actual DSP royalties vary by territory, listener subscription tier, and reporting period.
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}
