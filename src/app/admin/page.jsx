'use client';

import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import Link from 'next/link';
import {
  RefreshCw,
  ArrowRight,
  Upload,
  TrendingUp,
  Plus,
  ExternalLink,
  Disc3,
  Clock,
} from 'lucide-react';
import { useRefresh } from '@/lib/refresh-context';
import { requestJson } from '@/lib/http-client';
import { isAbortError } from '@/lib/error-reporter';
import ErrorBoundary from '@/components/corbel/ErrorBoundary';
import { InlineError } from '@/components/ui/ErrorDisplay';
import DashboardStats from '@/components/admin/DashboardStats';
import {
  CorbelAvatar,
  CorbelSegmented,
  CorbelSheet,
  formatCompactNumber,
  formatInt,
  formatMoney,
  formatMoneyDetailed,
} from '@/components/corbel/CorbelPrimitives';
import {
  CorbelGauge,
  CorbelBarChart,
  CorbelHeatmap,
  CorbelDonut,
} from '@/components/corbel/CorbelCharts';
import {
  CorbelComparisonAreaChart,
  CorbelFunnelCard,
  CorbelLiveCounter,
  CorbelSparkKpiStrip,
  CorbelSplitCard,
  CorbelTopItemsCard,
} from '@/components/corbel/CorbelAnalyticsComponents';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default function AdminDashboard() {
  const { refreshKey } = useRefresh();
  const [stats, setStats] = useState({
    totalArtists: 0,
    totalReleases: 0,
    totalStreams: 0,
    growthRate: 0,
    planCounts: { basic: 0, pro: 0, premium: 0, aoc: 0 },
    popularArtists: [],
  });
  const [overview, setOverview] = useState({
    summary: { totalNetEarnings: 0, totalQuantity: 0 },
    topStores: [],
    topCountries: [],
    monthlyTrend: [],
    storeCountryMatrix: null,
  });
  const [syncStatus, setSyncStatus] = useState({
    pendingCount: 0,
    fallbackReleasesCount: 0,
    fallbackArtistsCount: 0,
  });
  const [recentReleases, setRecentReleases] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [chartMetric, setChartMetric] = useState('earnings');
  const [donutMode, setDonutMode] = useState('plans');
  const [activeRelease, setActiveRelease] = useState(null);
  const [sheetOrigin, setSheetOrigin] = useState(null);
  const abortRef = useRef(null);

  const loadDashboard = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsLoading(true);
    setLoadError('');
    try {
      const [statsRes, revRes, syncRes, relRes] = await Promise.allSettled([
        requestJson('/api/dashboard/stats', { signal: controller.signal }),
        requestJson('/api/analytics/revenue?view=overview', { signal: controller.signal }),
        requestJson('/api/admin/sync-metadata', { signal: controller.signal }),
        requestJson('/api/releases?limit=6', { signal: controller.signal }),
      ]);

      if (controller.signal.aborted) return;

      let successes = 0;
      let firstError = null;

      if (statsRes.status === 'fulfilled' && statsRes.value) {
        successes += 1;
        setStats((prev) => ({ ...prev, ...statsRes.value }));
      } else if (statsRes.status === 'rejected' && !isAbortError(statsRes.reason)) {
        firstError = firstError || statsRes.reason;
      }

      if (revRes.status === 'fulfilled' && revRes.value) {
        successes += 1;
        setOverview((prev) => ({ ...prev, ...revRes.value }));
      } else if (revRes.status === 'rejected' && !isAbortError(revRes.reason)) {
        firstError = firstError || revRes.reason;
      }

      if (syncRes.status === 'fulfilled' && syncRes.value) {
        successes += 1;
        const s = syncRes.value;
        setSyncStatus({
          pendingCount: s.pendingCount || 0,
          fallbackReleasesCount: s.fallbackReleasesCount || 0,
          fallbackArtistsCount: s.fallbackArtistsCount || 0,
        });
      } else if (syncRes.status === 'rejected' && !isAbortError(syncRes.reason)) {
        firstError = firstError || syncRes.reason;
      }

      if (relRes.status === 'fulfilled' && relRes.value) {
        successes += 1;
        setRecentReleases((relRes.value.releases || []).slice(0, 6));
      } else if (relRes.status === 'rejected' && !isAbortError(relRes.reason)) {
        firstError = firstError || relRes.reason;
      }

      if (successes === 0 && firstError) {
        setLoadError(firstError.userMessage || 'Unable to load dashboard metrics.');
      } else if (firstError) {
        setLoadError('Some widgets could not refresh. Showing latest available data.');
      }
    } finally {
      if (!controller.signal.aborted) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    loadDashboard();
    return () => abortRef.current?.abort();
  }, [loadDashboard, refreshKey]);

  const barItems = useMemo(() => {
    const slice = (overview.monthlyTrend || []).slice(-12);
    return slice.map((m) => ({
      label: `${MONTHS[(m._id?.month || 1) - 1] || '—'} ${String(m._id?.year || '').slice(2)}`,
      value: chartMetric === 'streams' ? m.quantity || 0 : m.netEarnings || 0,
      secondaryValue: chartMetric === 'streams' ? m.netEarnings || 0 : m.quantity || 0,
    }));
  }, [overview.monthlyTrend, chartMetric]);

  const planTotal =
    (stats.planCounts?.basic || 0) +
    (stats.planCounts?.pro || 0) +
    (stats.planCounts?.premium || 0) +
    (stats.planCounts?.aoc || 0);

  const planParts = useMemo(
    () => [
      { label: 'Basic', value: stats.planCounts?.basic || 0, color: 'var(--cb-c1)' },
      { label: 'Pro', value: stats.planCounts?.pro || 0, color: 'var(--cb-c2)' },
      { label: 'Premium', value: stats.planCounts?.premium || 0, color: 'var(--cb-c3)' },
      { label: 'AOC', value: stats.planCounts?.aoc || 0, color: 'var(--cb-c4)' },
    ],
    [stats.planCounts]
  );

  const storeParts = useMemo(
    () =>
      (overview.topStores || []).slice(0, 5).map((s, i) => ({
        label: s._id || 'Other',
        value: s.netEarnings || 0,
        color: `var(--cb-c${(i % 5) + 1})`,
      })),
    [overview.topStores]
  );

  const syncedPct =
    stats.totalReleases > 0
      ? Math.round(
          Math.max(
            0,
            Math.min(1, (stats.totalReleases - syncStatus.pendingCount) / stats.totalReleases)
          ) * 100
        )
      : 100;

  return (
    <div className="space-y-6">
      {/* Corbel Workspace Header */}
      <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-[32px] font-semibold leading-tight tracking-[-0.03em] sm:text-[38px]">
            Dashboard
          </h1>
          <p className="cb-muted mt-1 flex items-center gap-2 text-sm">
            <Clock className="h-3.5 w-3.5 cb-faint" aria-hidden="true" />
            <span>Live snapshot across Soul Distribution catalog &amp; LANDR payouts</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <CorbelLiveCounter
            value={stats.totalStreams || 0}
            label="tracked streams"
            title="Verified cumulative catalog streams"
          />
          <button
            type="button"
            onClick={loadDashboard}
            disabled={isLoading}
            className="cb-btn cb-btn-sm"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>Refresh</span>
          </button>
          <Link href="/admin/revenue" className="cb-btn cb-btn-sm">
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Upload Revenue</span>
          </Link>
          <Link href="/admin/releases?add=true" className="cb-btn cb-btn-ink cb-btn-sm">
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add Release</span>
          </Link>
        </div>
      </header>

      {loadError ? (
        <InlineError message={loadError} onRetry={loadDashboard} tone="warn" />
      ) : null}

      {/* Row 1: 5-Column Corbel Sparkline KPI Strip (inverted hero card) */}
      <ErrorBoundary level="section" name="AdminKPIs" title="KPI summary unavailable">
        <CorbelSparkKpiStrip
          colsClass="lg:grid-cols-5"
          items={[
            {
              label: 'Net Revenue',
              value: overview.summary?.totalNetEarnings || 0,
              format: formatMoneyDetailed,
              delta: overview.periodSummary?.hasPrevious && overview.periodSummary.previousNetEarnings > 0
                ? ((overview.periodSummary.currentNetEarnings - overview.periodSummary.previousNetEarnings) /
                    overview.periodSummary.previousNetEarnings) *
                  100
                : null,
              subLabel: 'lifetime payouts',
              sparkline: (overview.monthlyTrend || []).slice(-12).map((m) => m.netEarnings || 0),
              highlight: true,
              href: '/admin/revenue',
            },
            {
              label: 'Total Streams',
              value: stats.totalStreams || overview.summary?.totalQuantity || 0,
              format: formatCompactNumber,
              delta: stats.growthRate || null,
              subLabel: 'catalog velocity',
              sparkline: (overview.monthlyTrend || []).slice(-12).map((m) => m.quantity || 0),
              href: '/admin/analytics',
            },
            {
              label: 'Releases',
              value: stats.totalReleases || 0,
              format: formatInt,
              subLabel: `${syncStatus.pendingCount || 0} pending sync`,
              progress: syncedPct,
              href: '/admin/releases',
            },
            {
              label: 'Signed Artists',
              value: stats.totalArtists || 0,
              format: formatInt,
              subLabel: 'active roster',
              progress: 100,
              href: '/admin/artists',
            },
            {
              label: 'Catalog Health',
              value: `${syncedPct}%`,
              subLabel: `${syncStatus.fallbackReleasesCount || 0} fallback tracks`,
              progress: syncedPct,
              href: '/admin/analytics',
            },
          ]}
        />
      </ErrorBoundary>

      {/* Row 1.5: Comparison Area Chart + Lead Store Split */}
      {Array.isArray(overview.comparisonSeries) && overview.comparisonSeries.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <ErrorBoundary level="widget" name="AdminComparisonArea" title="Trend chart unavailable">
              <CorbelComparisonAreaChart
                title="Royalty revenue over time"
                subtitle="Latest monthly reports across all connected stores"
                totalValue={overview.periodSummary?.currentNetEarnings || overview.summary?.totalNetEarnings || 0}
                deltaPct={
                  overview.periodSummary?.hasPrevious && overview.periodSummary.previousNetEarnings > 0
                    ? ((overview.periodSummary.currentNetEarnings - overview.periodSummary.previousNetEarnings) /
                        overview.periodSummary.previousNetEarnings) *
                      100
                    : null
                }
                series={overview.comparisonSeries}
                showComparison={Boolean(overview.periodSummary?.hasPrevious)}
                formatValue={formatMoneyDetailed}
                formatAxis={(v) => (v >= 1000 ? `$${(v / 1000).toFixed(1)}k` : `$${v.toFixed(2)}`)}
              />
            </ErrorBoundary>
          </div>
          <div className="lg:col-span-4">
            <ErrorBoundary level="widget" name="AdminSplitCard" title="Store split unavailable">
              <CorbelSplitCard
                title="Lead DSP vs Rest"
                left={{
                  label: overview.topStores?.[0]?._id || 'Top Store',
                  sub: `${formatCompactNumber(overview.topStores?.[0]?.quantity || 0)} streams`,
                  value: overview.topStores?.[0]?.netEarnings || 0,
                  color: 'var(--cb-c1)',
                }}
                right={{
                  label: 'Other DSPs',
                  sub: `${Math.max(0, (overview.totalStoreCount || 1) - 1)} platforms`,
                  value: Math.max(
                    0,
                    (overview.summary?.totalNetEarnings || 0) -
                      (overview.topStores?.[0]?.netEarnings || 0)
                  ),
                  color: 'var(--cb-c2)',
                }}
                formatValue={formatMoneyDetailed}
                insight="Keep track metadata enriched with ISRCs so royalties map cleanly to every artist statement."
              />
            </ErrorBoundary>
          </div>
        </div>
      ) : null}

      {/* Row 1.75: Sync Funnel + Top Artists Ranked List */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <ErrorBoundary level="widget" name="AdminFunnel" title="Catalog funnel unavailable">
            <CorbelFunnelCard
              title="Metadata & monetization funnel"
              subtitle="Catalog readiness across reporting pipelines"
              steps={
                Array.isArray(overview.funnel) && overview.funnel.length > 0
                  ? overview.funnel
                  : [
                      { label: 'Total Releases', value: stats.totalReleases || 0 },
                      {
                        label: 'Metadata Enriched',
                        value: Math.max(0, (stats.totalReleases || 0) - (syncStatus.fallbackReleasesCount || 0)),
                      },
                      {
                        label: 'Queue Resolved',
                        value: Math.max(0, (stats.totalReleases || 0) - (syncStatus.pendingCount || 0)),
                      },
                    ]
              }
            />
          </ErrorBoundary>
        </div>
        <div className="lg:col-span-7">
          <ErrorBoundary level="widget" name="AdminTopTracks" title="Top tracks unavailable">
            <CorbelTopItemsCard
              title="Top Earning Tracks"
              actionLabel="Full report"
              actionHref="/admin/revenue"
              items={(overview.topTracks || []).slice(0, 5).map((t) => ({
                id: t._id || t.isrc || t.track,
                title: t.track || t.isrc || 'Track',
                subtitle: t.artistNames || t.isrc || 'LANDR report',
                image: t.coverImage || '',
                value: t.netEarnings || 0,
                secondary: t.quantity || 0,
                href: t.slug ? `/admin/releases/${t.slug}` : undefined,
              }))}
              formatPrimary={formatMoneyDetailed}
              formatSecondary={(n) => `${formatCompactNumber(n)} streams`}
            />
          </ErrorBoundary>
        </div>
      </div>

      {/* Row 2: Catalog Health Gauge + Revenue/Stream Bar Chart */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <section className="cb-ocean flex flex-col justify-between p-5 lg:col-span-5">
          <div>
            <h2 className="text-[15px] font-semibold">Catalog health &amp; sync</h2>
            <p className="cb-faint mt-0.5 text-xs">
              {syncStatus.pendingCount > 0
                ? `${syncStatus.pendingCount} tracks awaiting Spotify ISRC enrichment.`
                : 'Every catalog track is linked cleanly.'}
            </p>
          </div>
          <div className="my-4">
            <ErrorBoundary level="widget" name="AdminGauge" title="Health gauge unavailable">
              <CorbelGauge
                score={syncedPct}
                delta={stats.growthRate || 0}
                caption="% metadata complete"
                ariaLabel="Catalog metadata completion score"
              />
            </ErrorBoundary>
          </div>
          <div className="flex items-center justify-between border-t border-dashed border-[var(--cb-line-2)] pt-3 text-xs">
            <span className="cb-muted">
              Fallback tracks:{' '}
              <strong className="text-[var(--cb-text)]">{syncStatus.fallbackReleasesCount}</strong>
            </span>
            <Link
              href="/admin/analytics"
              className="inline-flex items-center gap-1 font-semibold underline decoration-[var(--cb-line-2)] underline-offset-4 hover:decoration-current"
            >
              <span>Resolve sync queue</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </section>

        <section className="cb-pane p-5 lg:col-span-7">
          <ErrorBoundary level="widget" name="AdminBarChart" title="Revenue chart unavailable">
            <CorbelBarChart
              title={chartMetric === 'streams' ? 'Monthly Streams' : 'Monthly Royalties'}
              subtitle={
                chartMetric === 'streams'
                  ? `${formatCompactNumber(overview.summary?.totalQuantity || stats.totalStreams)} reported units`
                  : `${formatMoneyDetailed(overview.summary?.totalNetEarnings || 0)} net payout total`
              }
              items={barItems}
              valueLabel={chartMetric === 'streams' ? 'Streams' : 'Revenue'}
              secondaryLabel={chartMetric === 'streams' ? 'Revenue' : 'Streams'}
              formatValue={chartMetric === 'streams' ? formatCompactNumber : formatMoneyDetailed}
              formatSecondary={chartMetric === 'streams' ? formatMoneyDetailed : formatCompactNumber}
              formatAxis={
                chartMetric === 'streams'
                  ? formatCompactNumber
                  : (v) => (v >= 1000 ? `$${(v / 1000).toFixed(1)}k` : `$${v.toFixed(2)}`)
              }
              rightControls={
                <CorbelSegmented
                  small
                  layoutId="admin-chart-metric"
                  label="Chart metric"
                  value={chartMetric}
                  onChange={setChartMetric}
                  items={[
                    { id: 'earnings', label: 'Revenue' },
                    { id: 'streams', label: 'Streams' },
                  ]}
                />
              }
            />
          </ErrorBoundary>
        </section>
      </div>

      {/* Row 3: Store x Country Heatmap + Plans/DSPs Donut */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <section className="cb-pane p-5 lg:col-span-7">
          <ErrorBoundary level="widget" name="AdminHeatmap" title="Market matrix unavailable">
            <CorbelHeatmap
              title="Store × Market matrix"
              tip="Generated live from uploaded LANDR royalty reports"
              rows={overview.storeCountryMatrix?.rows || []}
              cols={overview.storeCountryMatrix?.cols || []}
              values={overview.storeCountryMatrix?.values || []}
              amounts={overview.storeCountryMatrix?.amounts || []}
              unit="streams"
            />
          </ErrorBoundary>
        </section>

        <section className="cb-pane p-5 lg:col-span-5">
          <div className="mb-3 flex justify-end">
            <CorbelSegmented
              small
              layoutId="admin-donut-mode"
              label="Donut mode"
              value={donutMode}
              onChange={setDonutMode}
              items={[
                { id: 'plans', label: 'Plans' },
                { id: 'stores', label: 'Top DSPs' },
              ]}
            />
          </div>
          <ErrorBoundary level="widget" name="AdminDonut" title="Distribution chart unavailable">
            {donutMode === 'plans' ? (
              <CorbelDonut
                title="Active Artist Plans"
                totalLabel="registered subscriptions"
                parts={planParts}
                totalValue={planTotal}
                formatTotal={formatInt}
                formatPart={formatInt}
              />
            ) : (
              <CorbelDonut
                title="Top Stores"
                totalLabel="lifetime store royalties"
                parts={storeParts}
                totalValue={overview.summary?.totalNetEarnings || 0}
                formatTotal={formatMoneyDetailed}
                formatPart={formatMoney}
              />
            )}
          </ErrorBoundary>
        </section>
      </div>

      {/* Row 4: Top Artists + Recent Releases */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="cb-pane overflow-hidden">
          <header className="flex items-center justify-between border-b border-[var(--cb-line)] px-5 py-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-[var(--cb-primary-ink)]" aria-hidden="true" />
              <h2 className="text-[15px] font-semibold">Popular Artists</h2>
            </div>
            <Link
              href="/admin/artists"
              className="cb-muted text-xs font-semibold hover:text-[var(--cb-text)]"
            >
              Manage all →
            </Link>
          </header>
          <div className="divide-y divide-[var(--cb-line)]">
            {stats.popularArtists?.length > 0 ? (
              stats.popularArtists.map((artist) => (
                <Link
                  key={artist._id}
                  href={`/admin/artists/${artist.slug}`}
                  className="cb-row flex items-center justify-between gap-3 px-5 py-3.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <CorbelAvatar name={artist.name} image={artist.image} size={40} ring />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{artist.name}</p>
                      <p className="cb-faint truncate text-xs">{artist.plan || 'Standard'}</p>
                    </div>
                  </div>
                  <span className="rounded-full bg-[var(--cb-primary-soft)] px-3 py-1 text-xs font-semibold text-[var(--cb-primary-ink)]">
                    {formatCompactNumber(artist.streams)} streams
                  </span>
                </Link>
              ))
            ) : (
              <p className="cb-faint py-10 text-center text-sm">No popular artist data available.</p>
            )}
          </div>
        </section>

        <section className="cb-pane overflow-hidden">
          <header className="flex items-center justify-between border-b border-[var(--cb-line)] px-5 py-4">
            <div className="flex items-center gap-2">
              <Disc3 className="h-4 w-4 text-[var(--cb-primary-ink)]" aria-hidden="true" />
              <h2 className="text-[15px] font-semibold">Recent Releases</h2>
            </div>
            <Link
              href="/admin/releases"
              className="cb-muted text-xs font-semibold hover:text-[var(--cb-text)]"
            >
              View catalog →
            </Link>
          </header>
          <div className="divide-y divide-[var(--cb-line)]">
            {recentReleases.length > 0 ? (
              recentReleases.map((rel) => (
                <button
                  key={rel._id}
                  type="button"
                  onClick={(e) => {
                    setSheetOrigin(e.currentTarget.getBoundingClientRect());
                    setActiveRelease(rel);
                  }}
                  className="cb-row flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left transition-transform active:scale-[0.99]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={rel.coverImage || '/images/placeholder-cover.jpg'}
                      alt={rel.title}
                      className="h-10 w-10 flex-none rounded-xl border border-[var(--cb-line)] object-cover"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{rel.title}</p>
                      <p className="cb-faint truncate text-xs">
                        {(rel.artists || [])
                          .map((a) => (typeof a === 'string' ? a : a?.name))
                          .filter(Boolean)
                          .join(', ') || 'Soul Distribution'}
                      </p>
                    </div>
                  </div>
                  <span className="cb-well cb-muted rounded-full px-2.5 py-0.5 text-xs font-semibold">
                    {rel.type || 'Single'}
                  </span>
                </button>
              ))
            ) : (
              <p className="cb-faint py-10 text-center text-sm">No releases uploaded yet.</p>
            )}
          </div>
        </section>
      </div>

      {/* Corbel Slide-over Sheet for Release Inspection */}
      <CorbelSheet
        open={Boolean(activeRelease)}
        onClose={() => setActiveRelease(null)}
        triggerRect={sheetOrigin}
        title={activeRelease?.title || 'Release Details'}
        footer={
          activeRelease ? (
            <div className="flex items-center gap-2">
              {activeRelease.slug ? (
                <Link
                  href={`/releases/${activeRelease.slug}`}
                  className="cb-btn cb-btn-sm"
                >
                  <span>Public Page</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              ) : null}
              <Link
                href={`/admin/releases/${activeRelease.slug || activeRelease._id}`}
                className="cb-btn cb-btn-ink cb-btn-sm"
              >
                Edit Release
              </Link>
            </div>
          ) : null
        }
      >
        {activeRelease ? (
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <img
                src={activeRelease.coverImage || '/images/placeholder-cover.jpg'}
                alt={activeRelease.title}
                className="h-20 w-20 rounded-2xl border border-[var(--cb-line)] object-cover"
              />
              <div>
                <p className="text-lg font-bold">{activeRelease.title}</p>
                <p className="cb-muted text-xs">
                  {(activeRelease.artists || [])
                    .map((a) => (typeof a === 'string' ? a : a?.name))
                    .filter(Boolean)
                    .join(', ')}
                </p>
              </div>
            </div>
            <div className="cb-well grid gap-2 rounded-2xl p-4 text-xs">
              <div className="flex justify-between">
                <span className="cb-faint">Type</span>
                <span className="font-semibold">{activeRelease.type || 'Single'}</span>
              </div>
              {activeRelease.isrc ? (
                <div className="flex justify-between">
                  <span className="cb-faint">ISRC</span>
                  <span className="font-mono font-semibold">{activeRelease.isrc}</span>
                </div>
              ) : null}
              {activeRelease.landrTrackId ? (
                <div className="flex justify-between">
                  <span className="cb-faint">LANDR ID</span>
                  <span className="font-mono font-semibold">{activeRelease.landrTrackId}</span>
                </div>
              ) : null}
              <div className="flex justify-between">
                <span className="cb-faint">Release Date</span>
                <span className="font-semibold">
                  {activeRelease.releaseDate
                    ? new Date(activeRelease.releaseDate).toLocaleDateString()
                    : '—'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="cb-faint">Royalty Split</span>
                <span className="font-semibold">{activeRelease.royaltyPercentage ?? 100}%</span>
              </div>
            </div>
          </div>
        ) : null}
      </CorbelSheet>
    </div>
  );
}
