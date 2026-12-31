'use client';

import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  CorbelHandoff,
  CorbelSegmented,
  CorbelSwitch,
  formatCompactNumber,
  formatMoney,
} from '@/components/corbel/CorbelPrimitives';
import {
  CorbelComparisonAreaChart,
  CorbelFunnelCard,
  CorbelSparkKpiStrip,
  CorbelSplitCard,
  CorbelTopItemsCard,
} from '@/components/corbel/CorbelAnalyticsComponents';
import { CorbelHeatmap, CorbelDonut } from '@/components/corbel/CorbelCharts';
import { InlineError } from '@/components/ui/ErrorDisplay';
import { requestJson } from '@/lib/http-client';
import { isAbortError } from '@/lib/error-reporter';
import { formatCurrency, formatNumber, Skeleton, getPlatformColor } from './shared';

const RANGE_OPTIONS = [
  { id: '3M', label: '3M' },
  { id: '6M', label: '6M' },
  { id: '12M', label: '12M' },
  { id: 'ALL', label: 'All' },
];

export default function OverviewTab({ onSelectStore, onSelectCountry, onSelectTrack }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [range, setRange] = useState('12M');
  const [metric, setMetric] = useState('earnings');
  const [comparePrev, setComparePrev] = useState(true);
  const abortRef = useRef(null);

  const load = useCallback(async (selectedRange) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);
    setErrorMsg('');
    try {
      const d = await requestJson(
        `/api/analytics/revenue?view=overview&range=${encodeURIComponent(selectedRange)}`,
        { signal: controller.signal }
      );
      if (!controller.signal.aborted) setData(d);
    } catch (err) {
      if (isAbortError(err)) return;
      setErrorMsg(err?.userMessage || 'Unable to load revenue overview.');
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(range);
    return () => abortRef.current?.abort();
  }, [range, load]);

  const {
    summary = {},
    periodSummary = {},
    comparisonSeries = [],
    topStores = [],
    topCountries = [],
    topTracks = [],
    totalStoreCount,
    totalCountryCount,
    storeCountryMatrix,
    funnel = [],
  } = data || {};

  const netEarnings = Number(summary.totalNetEarnings) || 0;
  const totalStreams = Number(summary.totalQuantity) || 0;
  const avgPerStream = totalStreams > 0 ? netEarnings / totalStreams : 0;
  const storeCount = totalStoreCount || topStores.length;
  const countryCount = totalCountryCount || topCountries.length;

  const curPeriodEarn = Number(periodSummary.currentNetEarnings) || netEarnings;
  const prevPeriodEarn = Number(periodSummary.previousNetEarnings) || 0;
  const curPeriodQty = Number(periodSummary.currentQuantity) || totalStreams;
  const prevPeriodQty = Number(periodSummary.previousQuantity) || 0;
  const hasPrev = Boolean(periodSummary.hasPrevious) && comparePrev;

  const earnDeltaPct =
    hasPrev && prevPeriodEarn > 0 ? ((curPeriodEarn - prevPeriodEarn) / prevPeriodEarn) * 100 : null;
  const qtyDeltaPct =
    hasPrev && prevPeriodQty > 0 ? ((curPeriodQty - prevPeriodQty) / prevPeriodQty) * 100 : null;

  const chartSeries = useMemo(
    () =>
      (Array.isArray(comparisonSeries) ? comparisonSeries : []).map((p) => ({
        label: p.label,
        current: metric === 'streams' ? p.currentStreams || 0 : p.current || 0,
        previous: metric === 'streams' ? p.previousStreams || 0 : p.previous || 0,
      })),
    [comparisonSeries, metric]
  );

  const earnSpark = useMemo(() => comparisonSeries.map((p) => p.current || 0), [comparisonSeries]);
  const streamSpark = useMemo(
    () => comparisonSeries.map((p) => p.currentStreams || 0),
    [comparisonSeries]
  );

  const topStore = topStores[0] || null;
  const topStoreRev = Number(topStore?.netEarnings) || 0;
  const otherStoresRev = Math.max(0, netEarnings - topStoreRev);

  const donutParts = useMemo(
    () =>
      topStores.slice(0, 5).map((s) => ({
        id: s._id,
        label: s._id || 'Other',
        value: s.netEarnings || 0,
        color: getPlatformColor(s._id),
      })),
    [topStores]
  );

  const kpiItems = [
    {
      label: 'Net Revenue',
      value: range === 'ALL' ? netEarnings : curPeriodEarn,
      format: formatCurrency,
      delta: earnDeltaPct,
      subLabel: hasPrev ? 'vs prior period' : 'lifetime net',
      sparkline: earnSpark,
      highlight: true,
    },
    {
      label: 'Total Streams',
      value: range === 'ALL' ? totalStreams : curPeriodQty,
      format: formatNumber,
      delta: qtyDeltaPct,
      subLabel: hasPrev ? 'vs prior period' : 'all DSP units',
      sparkline: streamSpark,
    },
    {
      label: 'Avg / Stream',
      value: avgPerStream,
      format: (v) => `$${Number(v || 0).toFixed(4)}`,
      subLabel: 'blended payout rate',
      progress: Math.min(100, Math.round((avgPerStream / 0.005) * 100)),
    },
    {
      label: 'Active Stores',
      value: storeCount,
      format: (n) => String(Math.round(n)),
      subLabel: topStore?._id ? `Top: ${topStore._id}` : 'DSP coverage',
      progress: Math.min(100, Math.round((storeCount / 25) * 100)),
    },
    {
      label: 'Markets Reached',
      value: countryCount,
      format: (n) => String(Math.round(n)),
      subLabel: 'earning territories',
      progress: Math.min(100, Math.round((countryCount / 195) * 100)),
    },
  ];

  const topTrackItems = topTracks.slice(0, 6).map((t) => ({
    id: t._id || t.isrc || t.track,
    title: t.track || t.isrc || 'Unknown Track',
    subtitle: t.artistNames || t.isrc || `${(t.stores || []).length} stores`,
    image: t.coverImage || '',
    value: t.netEarnings || 0,
    secondary: t.quantity || 0,
    raw: t,
  }));

  return (
    <CorbelHandoff
      loading={loading}
      skeleton={
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
            {[...Array(5)].map((_, i) => (
              <Skeleton key={i} className="h-[152px]" />
            ))}
          </div>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <Skeleton className="h-[360px] lg:col-span-8" />
            <Skeleton className="h-[360px] lg:col-span-4" />
          </div>
        </div>
      }
      className="space-y-5"
    >
      {errorMsg ? <InlineError message={errorMsg} onRetry={() => load(range)} /> : null}

      {/* Toolbar: Range + Metric + Compare toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <CorbelSegmented
            small
            layoutId="rev-overview-range"
            label="Reporting range"
            value={range}
            onChange={setRange}
            items={RANGE_OPTIONS}
          />
          <CorbelSegmented
            small
            layoutId="rev-overview-metric"
            label="Chart metric"
            value={metric}
            onChange={setMetric}
            items={[
              { id: 'earnings', label: 'Revenue' },
              { id: 'streams', label: 'Streams' },
            ]}
          />
        </div>
        <label className="inline-flex cursor-pointer items-center gap-2.5 text-xs font-medium cb-muted">
          <CorbelSwitch
            id="rev-compare-switch"
            label="Compare against previous period"
            checked={comparePrev}
            onChange={setComparePrev}
          />
          <span>vs previous period</span>
        </label>
      </div>

      {/* 5-Column KPI Sparkline Strip */}
      <CorbelSparkKpiStrip items={kpiItems} colsClass="lg:grid-cols-5" />

      {/* 8-col Comparison Area Chart + 4-col Store Split */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <CorbelComparisonAreaChart
            title={metric === 'streams' ? 'Streams over time' : 'Revenue over time'}
            subtitle={`Reporting window: ${range === 'ALL' ? 'Up to 24 latest months' : `Latest ${range}`}, all stores`}
            totalValue={metric === 'streams' ? curPeriodQty : curPeriodEarn}
            deltaPct={metric === 'streams' ? qtyDeltaPct : earnDeltaPct}
            series={chartSeries}
            showComparison={hasPrev}
            formatValue={metric === 'streams' ? formatCompactNumber : formatCurrency}
            formatAxis={
              metric === 'streams'
                ? formatCompactNumber
                : (v) => (v >= 1000 ? `$${(v / 1000).toFixed(1)}k` : `$${v.toFixed(2)}`)
            }
          />
        </div>

        <div className="lg:col-span-4">
          <CorbelSplitCard
            title="Lead Store vs Rest"
            left={{
              label: topStore?._id || 'Top Store',
              sub: `${formatNumber(topStore?.quantity || 0)} streams · ${topStore?.trackCount || 0} tracks`,
              value: topStoreRev,
              color: 'var(--cb-c1)',
            }}
            right={{
              label: 'All Other DSPs',
              sub: `${Math.max(0, storeCount - 1)} additional platforms`,
              value: otherStoresRev,
              color: 'var(--cb-c2)',
            }}
            formatValue={formatCurrency}
            insight={
              topStore?._id
                ? `${topStore._id} accounts for ${Math.round((topStoreRev / Math.max(0.0001, netEarnings)) * 100)}% of total reported net earnings across ${countryCount} territories.`
                : 'Upload LANDR royalty reports in admin to compute platform splits.'
            }
          />
        </div>
      </div>

      {/* 5-col Funnel + 7-col Top Earning Tracks */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <CorbelFunnelCard
            title="Catalog monetization funnel"
            subtitle="From releases to active payout stores"
            steps={
              funnel.length
                ? funnel
                : [
                    { label: 'Active Stores', value: storeCount },
                    { label: 'Top Markets', value: Math.min(countryCount, topCountries.length) },
                  ]
            }
          />
        </div>
        <div className="lg:col-span-7">
          <CorbelTopItemsCard
            title="Top Earning Tracks"
            items={topTrackItems}
            formatPrimary={formatCurrency}
            formatSecondary={(n) => `${formatNumber(n)} streams`}
            onSelectItem={(item) =>
              onSelectTrack?.({
                _id: item.raw?._id,
                isrc: item.raw?.isrc,
                title: item.raw?.track || item.title,
              })
            }
          />
        </div>
      </div>

      {/* Store x Country Matrix + Platform Share Donut */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <section className="cb-pane p-5 lg:col-span-7">
          <CorbelHeatmap
            title="Store × Country intensity"
            tip="Click any cell to inspect that store breakdown"
            rows={storeCountryMatrix?.rows || []}
            cols={storeCountryMatrix?.cols || []}
            values={storeCountryMatrix?.values || []}
            amounts={storeCountryMatrix?.amounts || []}
            unit="streams"
            onCellClick={(storeName) => onSelectStore?.(storeName)}
          />
        </section>

        <section className="cb-pane p-5 lg:col-span-5">
          <CorbelDonut
            title="Platform share"
            tip="Click a slice or row to inspect that store"
            totalLabel="all stores combined"
            parts={donutParts}
            totalValue={netEarnings}
            formatTotal={formatCurrency}
            formatPart={formatMoney}
            onSelectPart={(part) => onSelectStore?.(part.id || part.label)}
          />
        </section>
      </div>
    </CorbelHandoff>
  );
}
