'use client';

import { useMemo, useState } from 'react';
import { Calculator, Info } from 'lucide-react';
import { CorbelSegmented, CorbelSwitch } from '@/components/corbel/CorbelPrimitives';
import { ILLUSTRATIVE_USD_TO_INR } from '@/lib/distribution-data';

const fmtInr = (n) => `₹${Math.round(n).toLocaleString('en-IN')}`;
const fmtUsd = (n) => `$${Number(n).toFixed(2)}`;

export default function CostBreakdownWidget({ mode = 'tunecore' }) {
  if (mode === 'distrokid') return <DistroKidCostWidget />;
  if (mode === 'free-vs-paid') return <FreeVsPaidWidget />;
  return <TuneCoreCostWidget />;
}

function TuneCoreCostWidget() {
  const [tier, setTier] = useState('rising');
  const [years, setYears] = useState(1);

  const tcPlans = {
    rising: { label: 'Rising (₹1,599)', base: 1599 },
    breakout: { label: 'Breakout (₹2,799)', base: 2799 },
    pro: { label: 'Pro (₹4,499)', base: 4499 },
  };

  const result = useMemo(() => {
    const selected = tcPlans[tier] || tcPlans.rising;
    const tcBase = selected.base * years;
    const tcWithGst = Math.round(selected.base * 1.18) * years;
    const soulPremiumBase = 1199 * years;
    const diffBase = tcBase - soulPremiumBase;
    return { selected, tcBase, tcWithGst, soulPremiumBase, diffBase };
  }, [tier, years]);

  return (
    <section className="cb-pane grid grid-cols-1 gap-6 p-6 sm:p-8 lg:grid-cols-12">
      <div className="space-y-5 lg:col-span-7">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--cb-well)] px-3 py-1 text-xs font-semibold cb-muted">
            <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Annual INR Cost Model</span>
          </span>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">
            TuneCore India vs Soul Premium Fee Comparison
          </h2>
          <p className="cb-muted mt-1 text-sm">
            Compare base annual subscription fees. GST &amp; TDS apply as required; confirm exact invoice breakdown before payment.
          </p>
        </div>

        <div className="space-y-2">
          <span className="block text-xs font-semibold uppercase tracking-wider cb-faint">
            TuneCore India Tier
          </span>
          <CorbelSegmented
            small
            layoutId="tc-tier"
            label="TuneCore India tier"
            value={tier}
            onChange={setTier}
            items={Object.entries(tcPlans).map(([id, p]) => ({ id, label: p.label }))}
          />
        </div>

        <div className="space-y-2">
          <span className="block text-xs font-semibold uppercase tracking-wider cb-faint">
            Duration
          </span>
          <CorbelSegmented
            small
            layoutId="tc-years"
            label="Duration in years"
            value={String(years)}
            onChange={(v) => setYears(Number(v))}
            items={[
              { id: '1', label: '1 Year' },
              { id: '2', label: '2 Years' },
              { id: '3', label: '3 Years' },
            ]}
          />
        </div>
      </div>

      <div className="cb-ocean flex flex-col justify-between gap-4 p-6 lg:col-span-5">
        <div className="space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span className="opacity-80">TuneCore base ({years} yr)</span>
            <b className="tabular-nums">{fmtInr(result.tcBase)}</b>
          </div>
          <div className="flex items-center justify-between text-xs opacity-80">
            <span>Illustrative TuneCore incl. 18% GST</span>
            <span className="tabular-nums">{fmtInr(result.tcWithGst)}</span>
          </div>
          <div className="flex items-center justify-between border-t border-white/15 pt-3 text-sm">
            <span className="opacity-80">Soul Premium ({years} yr, base)</span>
            <b className="tabular-nums">{fmtInr(result.soulPremiumBase)}</b>
          </div>
          <div className="rounded-[14px] bg-white/12 p-3.5">
            <p className="text-xs opacity-80">Base Subscription Savings (Excl. Soul GST)</p>
            <p className="mt-1 text-3xl font-bold tabular-nums">
              {fmtInr(result.diffBase)}
            </p>
          </div>
        </div>
        <p className="flex items-start gap-1.5 text-[11px] leading-snug opacity-75">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>
            TuneCore charges 20% on TikTok/IG/FB/YouTube monetization. Soul Distribution applies no extra social/UGC cut beyond your plan&apos;s royalty share (0% / 50% / 100%); GST &amp; TDS apply.
          </span>
        </p>
      </div>
    </section>
  );
}

function DistroKidCostWidget() {
  const [singlesPerYear, setSinglesPerYear] = useState(4);
  const [includeContentId, setIncludeContentId] = useState(true);
  const [includeLegacy, setIncludeLegacy] = useState(false);

  const calc = useMemo(() => {
    const dkBaseUsd = 24.99;
    const dkCidUsd = includeContentId ? singlesPerYear * 4.95 : 0;
    const dkLegacyUsd = includeLegacy ? singlesPerYear * 29 : 0;
    const dkTotalUsd = dkBaseUsd + dkCidUsd + dkLegacyUsd;
    const dkTotalInr = dkTotalUsd * ILLUSTRATIVE_USD_TO_INR;
    const soulPremiumInr = 1199;
    return { dkBaseUsd, dkCidUsd, dkLegacyUsd, dkTotalUsd, dkTotalInr, soulPremiumInr };
  }, [singlesPerYear, includeContentId, includeLegacy]);

  return (
    <section className="cb-pane grid grid-cols-1 gap-6 p-6 sm:p-8 lg:grid-cols-12">
      <div className="space-y-5 lg:col-span-7">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--cb-well)] px-3 py-1 text-xs font-semibold cb-muted">
            <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
            <span>True First-Year Cost Estimator</span>
          </span>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">
            DistroKid USD Add-Ons vs Soul Flat INR
          </h2>
          <p className="cb-muted mt-1 text-sm">
            Uses an illustrative ₹{ILLUSTRATIVE_USD_TO_INR} / USD rate. Bank card forex markup (often 2–3.5%) is excluded.
          </p>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <label htmlFor="dk-singles" className="font-semibold">
              Singles Released Per Year
            </label>
            <b className="rounded-full bg-[var(--cb-well)] px-3 py-0.5 tabular-nums">
              {singlesPerYear} singles
            </b>
          </div>
          <input
            id="dk-singles"
            type="range"
            min={1}
            max={12}
            step={1}
            value={singlesPerYear}
            onChange={(e) => setSinglesPerYear(Number(e.target.value))}
            className="w-full accent-[var(--cb-pill)]"
          />
          <div className="flex justify-between text-[11px] cb-faint">
            <span>1</span>
            <span>6</span>
            <span>12</span>
          </div>
        </div>

        <div className="space-y-3 rounded-[16px] bg-[var(--cb-glass-2)] p-4 shadow-[inset_0_0_0_1px_var(--cb-line)]">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold">YouTube Content ID ($4.95/single/yr)</p>
              <p className="text-xs cb-muted">DistroKid also takes a 20% commission on Content ID.</p>
            </div>
            <CorbelSwitch
              id="dk-cid-switch"
              label="Include DistroKid Content ID add-on"
              checked={includeContentId}
              onChange={setIncludeContentId}
            />
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-[var(--cb-line)] pt-3">
            <div>
              <p className="text-sm font-semibold">Leave a Legacy ($29/single one-time)</p>
              <p className="text-xs cb-muted">Keeps releases live if you ever cancel DistroKid.</p>
            </div>
            <CorbelSwitch
              id="dk-legacy-switch"
              label="Include DistroKid Leave a Legacy add-on"
              checked={includeLegacy}
              onChange={setIncludeLegacy}
            />
          </div>
        </div>
      </div>

      <div className="cb-ocean flex flex-col justify-between gap-4 p-6 lg:col-span-5">
        <div className="space-y-2.5 text-sm">
          <div className="flex items-center justify-between">
            <span className="opacity-80">Musician base</span>
            <span className="tabular-nums">{fmtUsd(calc.dkBaseUsd)}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="opacity-80">Content ID ({singlesPerYear}×)</span>
            <span className="tabular-nums">{fmtUsd(calc.dkCidUsd)}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="opacity-80">Leave a Legacy ({singlesPerYear}×)</span>
            <span className="tabular-nums">{fmtUsd(calc.dkLegacyUsd)}</span>
          </div>
          <div className="flex items-center justify-between border-t border-white/15 pt-2.5 font-semibold">
            <span>DistroKid Year-1 Total</span>
            <span className="tabular-nums">
              {fmtUsd(calc.dkTotalUsd)} (~{fmtInr(calc.dkTotalInr)})
            </span>
          </div>
          <div className="rounded-[14px] bg-white/12 p-3.5">
            <p className="text-xs opacity-80">Soul Premium (100% DSP Royalties, Flat Base)</p>
            <p className="mt-1 text-3xl font-bold tabular-nums">{fmtInr(calc.soulPremiumInr)} / yr</p>
            <p className="mt-1 text-xs opacity-85 tabular-nums">
              Difference: ~{fmtInr(calc.dkTotalInr - calc.soulPremiumInr)} before bank forex fees
            </p>
          </div>
        </div>
        <p className="flex items-start gap-1.5 text-[11px] leading-snug opacity-75">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>
            Soul Distribution charges no extra social/UGC/Content ID cut beyond your plan split, keeps released tracks live permanently with no annual renewal fee, and applies GST &amp; TDS as required.
          </span>
        </p>
      </div>
    </section>
  );
}

function FreeVsPaidWidget() {
  const [monthlyStreams, setMonthlyStreams] = useState(10_000);
  const blendedInrPerStream = 0.0014 * ILLUSTRATIVE_USD_TO_INR; // India DSP blend benchmark

  const math = useMemo(() => {
    const annualGrossInr = monthlyStreams * 12 * blendedInrPerStream;
    const rnFreeNet = annualGrossInr * 0.85;
    const soulBasicNet = -99; // 0% royalties - ₹99 fee
    const soulProNet = annualGrossInr * 0.5 - 599;
    const soulPremiumNet = annualGrossInr * 1.0 - 1199;
    const breakEvenAnnualGrossInr = 1199 / 0.15;
    const breakEvenMonthlyStreams = Math.ceil(
      breakEvenAnnualGrossInr / (12 * blendedInrPerStream)
    );
    return {
      annualGrossInr,
      rnFreeNet,
      soulBasicNet,
      soulProNet,
      soulPremiumNet,
      breakEvenAnnualGrossInr,
      breakEvenMonthlyStreams,
    };
  }, [monthlyStreams, blendedInrPerStream]);

  return (
    <section className="cb-pane grid grid-cols-1 gap-6 p-6 sm:p-8 lg:grid-cols-12">
      <div className="space-y-5 lg:col-span-6">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--cb-well)] px-3 py-1 text-xs font-semibold cb-muted">
            <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Break-Even Math</span>
          </span>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">
            85% Free Tier vs Flat ₹1,199/yr (100% Kept)
          </h2>
          <p className="cb-muted mt-1 text-sm">
            Drag to test annual net take-home using an illustrative India-heavy blended rate (~₹{blendedInrPerStream.toFixed(3)}/stream).
          </p>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <label htmlFor="fvp-streams" className="font-semibold">
              Monthly Streams
            </label>
            <b className="rounded-full bg-[var(--cb-well)] px-3 py-0.5 tabular-nums">
              {monthlyStreams.toLocaleString('en-IN')}
            </b>
          </div>
          <input
            id="fvp-streams"
            type="range"
            min={1000}
            max={100000}
            step={1000}
            value={monthlyStreams}
            onChange={(e) => setMonthlyStreams(Number(e.target.value))}
            className="w-full accent-[var(--cb-pill)]"
          />
          <div className="flex justify-between text-[11px] cb-faint">
            <span>1K</span>
            <span>50K</span>
            <span>100K</span>
          </div>
        </div>

        <div className="rounded-[16px] bg-[var(--cb-well)] p-4 text-xs leading-relaxed cb-muted">
          <strong className="text-[var(--cb-text)]">Exact Break-Even Point:</strong> Once your catalog generates roughly{' '}
          <strong className="tabular-nums text-[var(--cb-text)]">
            {fmtInr(math.breakEvenAnnualGrossInr)}/year
          </strong>{' '}
          in gross streaming royalties (~
          <strong className="tabular-nums text-[var(--cb-text)]">
            {math.breakEvenMonthlyStreams.toLocaleString('en-IN')} streams/month
          </strong>{' '}
          at this India blend), paying ₹1,199/yr to keep 100% beats giving up 15% permanently.
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-6">
        <div className="cb-tile cb-lemon flex flex-col justify-between p-5">
          <span className="text-xs font-semibold uppercase tracking-wider cb-muted">
            RouteNote Free (85%)
          </span>
          <p className="mt-3 text-2xl font-bold tabular-nums">{fmtInr(math.rnFreeNet)}</p>
          <span className="mt-1 text-xs cb-muted">₹0 upfront · 15% rev-share</span>
        </div>

        <div className="cb-ocean flex flex-col justify-between p-5">
          <span className="text-xs font-semibold uppercase tracking-wider opacity-80">
            Soul Premium (100%)
          </span>
          <p className="mt-3 text-2xl font-bold tabular-nums">{fmtInr(math.soulPremiumNet)}</p>
          <span className="mt-1 text-xs opacity-80">After ₹1,199/yr base fee</span>
        </div>

        <div className="cb-pane flex flex-col justify-between p-5">
          <span className="text-xs font-semibold uppercase tracking-wider cb-faint">
            Soul Pro (50%)
          </span>
          <p className="mt-3 text-2xl font-bold tabular-nums">{fmtInr(math.soulProNet)}</p>
          <span className="mt-1 text-xs cb-muted">After ₹599/yr base fee</span>
        </div>

        <div className="cb-pane flex flex-col justify-between p-5">
          <span className="text-xs font-semibold uppercase tracking-wider cb-faint">
            Soul Basic (0%)
          </span>
          <p className="mt-3 text-2xl font-bold tabular-nums">{fmtInr(math.soulBasicNet)}</p>
          <span className="mt-1 text-xs cb-muted">Release presence only (₹99/yr)</span>
        </div>
      </div>
    </section>
  );
}
