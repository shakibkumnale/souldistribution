'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import {
  CorbelPillTabs,
  CorbelSegmented,
  CorbelTiltSurface,
  formatCompactNumber,
  formatMoney,
  formatMoneyDetailed,
} from '@/components/corbel/CorbelPrimitives';
import {
  CorbelBarChart,
  CorbelDonut,
  CorbelGauge,
  CorbelHeatmap,
} from '@/components/corbel/CorbelCharts';
import ErrorBoundary from '@/components/corbel/ErrorBoundary';
import { CROSSFADE, REDUCED_FADE } from '@/lib/motion';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const VIEW_TABS = [
  { id: 'overview', label: 'Analytics Overview' },
  { id: 'markets', label: 'Store × Market Heatmap' },
];

export default function CorbelAnalyticsShowcase({ analytics }) {
  const reduced = useReducedMotion();
  const [view, setView] = useState('overview');
  const [metric, setMetric] = useState('earnings');

  const monthlyTrend = analytics?.monthlyTrend || [];
  const topStores = analytics?.topStores || [];
  const matrix = analytics?.storeCountryMatrix || null;
  const totalNetEarnings = Number(analytics?.totalNetEarnings) || 0;
  const totalStreams = Number(analytics?.totalStreams) || 0;
  const storeCount = Number(analytics?.storeCount) || topStores.length;
  const countryCount = Number(analytics?.countryCount) || 0;

  const barItems = useMemo(() => {
    const slice = monthlyTrend.slice(-12);
    return slice.map((m) => ({
      label: `${MONTHS[(m._id?.month || 1) - 1] || '—'} ${String(m._id?.year || '').slice(2)}`,
      value: metric === 'streams' ? m.quantity || 0 : m.netEarnings || 0,
      secondaryValue: metric === 'streams' ? m.netEarnings || 0 : m.quantity || 0,
    }));
  }, [monthlyTrend, metric]);

  const donutParts = useMemo(
    () =>
      topStores.slice(0, 5).map((s, idx) => ({
        id: s._id || `store-${idx}`,
        label: s._id || 'Other',
        value: s.netEarnings || 0,
        color: `var(--cb-c${(idx % 5) + 1})`,
      })),
    [topStores]
  );

  const storeTotal = useMemo(
    () => topStores.reduce((sum, st) => sum + (st.netEarnings || 0), 0),
    [topStores]
  );
  const topStoreShare = storeTotal > 0 && topStores[0] ? (topStores[0].netEarnings || 0) / storeTotal : 0;
  const reachScore = Math.max(
    45,
    Math.min(100, Math.round((Math.min(1, storeCount / 12) * 0.45 + Math.max(0, 1 - topStoreShare * 0.55) * 0.55) * 100))
  );
  const lastTrendDelta =
    monthlyTrend.length >= 2 && monthlyTrend[monthlyTrend.length - 2]?.netEarnings > 0
      ? Math.round(
          ((monthlyTrend[monthlyTrend.length - 1].netEarnings -
            monthlyTrend[monthlyTrend.length - 2].netEarnings) /
            monthlyTrend[monthlyTrend.length - 2].netEarnings) *
            100
        )
      : 3;

  return (
    <section
      className="px-4 py-6 sm:px-6 lg:px-8"
      style={{ contentVisibility: 'auto', containIntrinsicSize: '1px 720px' }}
    >
      <div className="mx-auto max-w-7xl space-y-4">
        {/* Header Bar inspired by demo.codeandchill.store/corbel/#/analytics */}
        <div className="cb-pane flex flex-wrap items-center justify-between gap-4 p-5 sm:px-7">
          <div>
            <span className="cb-faint block text-xs font-semibold uppercase tracking-wider">
              Live Telemetry Studio
            </span>
            <h2 className="mt-0.5 text-2xl font-semibold tracking-tight sm:text-3xl">
              Analytics &amp; Royalty Workbench
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <CorbelPillTabs
              size="sm"
              variant="ink"
              layoutId="showcase-view-tabs"
              label="Analytics workbench views"
              items={VIEW_TABS}
              value={view}
              onSelect={setView}
            />
            <Link href="/analytics/revenue" prefetch={false} className="cb-btn cb-btn-ink cb-btn-sm">
              <span>Full Studio</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* Interactive Corbel Bento Canvas */}
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={view}
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
            transition={reduced ? REDUCED_FADE : CROSSFADE}
            className="space-y-4"
          >
            {view === 'overview' ? (
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                <CorbelTiltSurface className="lg:col-span-5" maxTilt={2}>
                  <div className="cb-ocean flex h-full flex-col justify-between p-6">
                    <div>
                      <h3 className="text-[15px] font-semibold">Distribution reach</h3>
                      <p className="cb-faint mt-1 text-xs">
                        Live score across {storeCount || 22} DSP stores &amp; {countryCount || 195} territories.
                      </p>
                    </div>
                    <div className="my-4">
                      <ErrorBoundary level="widget" name="ShowcaseGauge" title="Reach score unavailable">
                        <CorbelGauge
                          score={reachScore}
                          delta={lastTrendDelta}
                          caption="of 100 reach score"
                          ariaLabel="Live distribution reach score"
                        />
                      </ErrorBoundary>
                    </div>
                    <div className="flex items-center justify-between border-t border-dashed border-[var(--cb-line-2)] pt-3 text-xs">
                      <span className="cb-muted">
                        Avg payout / stream:{' '}
                        <strong className="text-[var(--cb-text)]">
                          {totalStreams > 0 ? `$${(totalNetEarnings / totalStreams).toFixed(4)}` : '$0.0000'}
                        </strong>
                      </span>
                      <Link
                        href="/analytics"
                        prefetch={false}
                        className="inline-flex items-center gap-1 font-semibold underline decoration-[var(--cb-line-2)] underline-offset-4 hover:decoration-current"
                      >
                        <span>Streams view</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </CorbelTiltSurface>

                <div className="cb-pane p-6 lg:col-span-7">
                  <ErrorBoundary level="widget" name="ShowcaseBarChart" title="Revenue chart unavailable">
                    <CorbelBarChart
                      title={metric === 'streams' ? 'Monthly Streams' : 'Monthly Revenue'}
                      tip="Calculated directly from Soul Distribution LANDR reports"
                      subtitle={
                        metric === 'streams'
                          ? `${formatCompactNumber(totalStreams)} tracked units`
                          : `${formatMoneyDetailed(totalNetEarnings)} lifetime net`
                      }
                      items={barItems}
                      valueLabel={metric === 'streams' ? 'Streams' : 'Revenue'}
                      secondaryLabel={metric === 'streams' ? 'Revenue' : 'Streams'}
                      formatValue={metric === 'streams' ? formatCompactNumber : formatMoneyDetailed}
                      formatSecondary={metric === 'streams' ? formatMoneyDetailed : formatCompactNumber}
                      formatAxis={
                        metric === 'streams'
                          ? formatCompactNumber
                          : (v) => (v >= 1000 ? `$${(v / 1000).toFixed(1)}k` : `$${v.toFixed(2)}`)
                      }
                      rightControls={
                        <CorbelSegmented
                          small
                          layoutId="showcase-metric-seg"
                          label="Chart metric"
                          value={metric}
                          onChange={setMetric}
                          items={[
                            { id: 'earnings', label: 'Revenue' },
                            { id: 'streams', label: 'Streams' },
                          ]}
                        />
                      }
                    />
                  </ErrorBoundary>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                <div className="cb-pane p-6 lg:col-span-7">
                  <ErrorBoundary level="widget" name="ShowcaseHeatmap" title="Market matrix unavailable">
                    <CorbelHeatmap
                      title="Store × Territory intensity"
                      tip="Stream distribution intensity across top stores & markets"
                      rows={matrix?.rows || []}
                      cols={matrix?.cols || []}
                      values={matrix?.values || []}
                      amounts={matrix?.amounts || []}
                      unit="streams"
                    />
                  </ErrorBoundary>
                </div>
                <div className="cb-pane p-6 lg:col-span-5">
                  <ErrorBoundary level="widget" name="ShowcaseDonut" title="Store breakdown unavailable">
                    <CorbelDonut
                      title="Top Store Share"
                      tip="Share of net royalties earned per platform"
                      totalLabel="all DSP stores"
                      parts={donutParts}
                      totalValue={totalNetEarnings}
                      formatTotal={formatMoneyDetailed}
                      formatPart={formatMoney}
                    />
                  </ErrorBoundary>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
