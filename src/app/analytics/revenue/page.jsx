'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  LayoutGrid,
  Users,
  Music,
  Store,
  Globe,
  Loader2,
  Disc3,
  Download,
  ExternalLink,
} from 'lucide-react';
import {
  CorbelPillTabs,
  CorbelHandoff,
  CorbelSheet,
  CorbelAnimatedRow,
  formatCompactNumber,
} from '@/components/corbel/CorbelPrimitives';
import { CorbelClipTabs, CorbelLiveCounter } from '@/components/corbel/CorbelAnalyticsComponents';
import ErrorBoundary from '@/components/corbel/ErrorBoundary';
import { InlineError } from '@/components/ui/ErrorDisplay';
import { toast } from '@/components/ui/use-toast';
import { requestJson } from '@/lib/http-client';
import { isAbortError } from '@/lib/error-reporter';
import { CROSSFADE, REDUCED_FADE } from '@/lib/motion';
import { CorbelBarChart } from '@/components/corbel/CorbelCharts';
import OverviewTab from './components/OverviewTab';
import ArtistsTab from './components/ArtistsTab';
import TracksTab from './components/TracksTab';
import StoresTab from './components/StoresTab';
import CountriesTab from './components/CountriesTab';
import { formatCurrency, formatNumber, PlatformBadge, Skeleton } from './components/shared';

function ReleaseDetailSheetContent({ release }) {
  const [data, setData] = useState(null);
  const [rows, setRows] = useState([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const abortRef = useRef(null);
  const LIMIT = 50;

  const fetchDetail = useCallback(
    async (pg = 1, append = false) => {
      if (!release) return;
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      if (pg === 1) setLoading(true);
      else setLoadingMore(true);
      setErrorMsg('');

      try {
        const param = release.isrc
          ? `isrc=${encodeURIComponent(release.isrc)}`
          : `release=${release._id}`;
        const d = await requestJson(
          `/api/analytics/revenue?view=detail&${param}&limit=${LIMIT}&page=${pg}`,
          { signal: controller.signal }
        );
        if (controller.signal.aborted) return;
        setData(d);
        if (append) setRows((prev) => [...prev, ...(d?.rows || [])]);
        else setRows(d?.rows || []);
      } catch (err) {
        if (isAbortError(err)) return;
        setErrorMsg(err?.userMessage || 'Unable to load track revenue details.');
      } finally {
        if (!controller.signal.aborted) {
          if (pg === 1) setLoading(false);
          else setLoadingMore(false);
        }
      }
    },
    [release]
  );

  useEffect(() => {
    setPage(1);
    fetchDetail(1, false);
    return () => abortRef.current?.abort();
  }, [fetchDetail]);

  const releaseInfo = data?.release || release;
  const summary = data?.summary || {};
  const platforms = data?.platformBreakdown || release.platformBreakdown || [];
  const countries = data?.countryBreakdown || [];
  const barItems = platforms.slice(0, 8).map((p) => ({
    label: (p._id || p.store || 'Store').slice(0, 10),
    value: p.netEarnings || 0,
    secondaryValue: p.quantity || 0,
  }));

  return (
    <CorbelHandoff
      loading={loading}
      skeleton={
        <div className="space-y-4">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-44 w-full" />
          <Skeleton className="h-52 w-full" />
        </div>
      }
      className="space-y-5"
    >
      {errorMsg ? (
        <InlineError message={errorMsg} onRetry={() => fetchDetail(1, false)} />
      ) : null}
      <div className="cb-pane flex items-center gap-4 p-4">
        {releaseInfo?.coverImage ? (
          <img
            src={releaseInfo.coverImage}
            alt={releaseInfo.title || 'Release cover'}
            className="h-16 w-16 flex-shrink-0 rounded-2xl object-cover border border-[var(--cb-line)]"
          />
        ) : (
          <div className="cb-well grid h-16 w-16 flex-shrink-0 place-items-center rounded-2xl">
            <Disc3 className="cb-faint h-7 w-7" aria-hidden="true" />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-lg font-bold">{releaseInfo?.title || release.title}</p>
          {releaseInfo?.artists?.length > 0 ? (
            <p className="cb-muted truncate text-xs">
              {releaseInfo.artists.map((a) => a.name).join(', ')}
            </p>
          ) : null}
          {release.isrc ? (
            <p className="cb-faint mt-1 font-mono text-[11px]">ISRC: {release.isrc}</p>
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="cb-tile cb-sky p-4">
          <p className="cb-muted text-[11px] font-semibold uppercase tracking-wider">Net Earnings</p>
          <p className="mt-1 text-2xl font-bold">
            {formatCurrency(summary.totalNetEarnings || release.totalNetEarnings)}
          </p>
        </div>
        <div className="cb-tile cb-mint p-4">
          <p className="cb-muted text-[11px] font-semibold uppercase tracking-wider">Total Streams</p>
          <p className="mt-1 text-2xl font-bold">
            {formatNumber(summary.totalQuantity || release.totalQuantity)}
          </p>
        </div>
      </div>

      {barItems.length > 0 ? (
        <div className="cb-pane p-4">
          <CorbelBarChart
            title="Revenue by Platform"
            items={barItems}
            valueLabel="Earnings"
            secondaryLabel="Streams"
            formatValue={formatCurrency}
            formatSecondary={formatCompactNumber}
            formatAxis={(v) => (v >= 1000 ? `$${(v / 1000).toFixed(1)}k` : `$${v.toFixed(2)}`)}
          />
        </div>
      ) : null}

      {countries.length > 0 ? (
        <div className="cb-pane overflow-hidden">
          <div className="border-b border-[var(--cb-line)] px-4 py-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider cb-faint">Top Markets</h3>
          </div>
          <div className="divide-y divide-[var(--cb-line)]">
            {countries.slice(0, 8).map((c) => (
              <div key={c._id || 'unknown'} className="flex items-center justify-between px-4 py-2.5 text-xs">
                <span className="font-medium">{c._id || 'Unknown'}</span>
                <span className="cb-faint">{formatNumber(c.quantity)} streams</span>
                <span className="font-semibold text-[var(--cb-primary-ink)]">
                  {formatCurrency(c.netEarnings)}
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {rows.length > 0 ? (
        <div className="cb-pane overflow-hidden">
          <div className="flex items-center justify-between border-b border-[var(--cb-line)] px-4 py-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider cb-faint">
              Report Entries ({data?.total || rows.length})
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="cb-faint border-b border-[var(--cb-line)] text-left">
                  <th className="px-3 py-2">Period</th>
                  <th className="px-3 py-2">Store</th>
                  <th className="px-3 py-2">Country</th>
                  <th className="px-3 py-2 text-right">Qty</th>
                  <th className="px-3 py-2 text-right">Net</th>
                </tr>
              </thead>
              <tbody>
                <AnimatePresence initial={false}>
                  {rows.map((r, i) => (
                    <CorbelAnimatedRow key={r._id || `${r.store}-${r.paymentDate}-${i}`} className="border-b border-[var(--cb-line)]">
                      <td className="cb-faint px-3 py-2">
                        {r.paymentDate
                          ? new Date(r.paymentDate).toLocaleDateString('en-US', {
                              month: 'short',
                              year: 'numeric',
                            })
                          : '—'}
                      </td>
                      <td className="px-3 py-2">
                        <PlatformBadge store={r.store} />
                      </td>
                      <td className="cb-faint px-3 py-2">{r.country || '—'}</td>
                      <td className="px-3 py-2 text-right">{r.quantity}</td>
                      <td className="px-3 py-2 text-right font-semibold text-[var(--cb-primary-ink)]">
                        {formatCurrency(r.netEarnings)}
                      </td>
                    </CorbelAnimatedRow>
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
          </div>
          {rows.length < (data?.total || 0) ? (
            <div className="flex justify-center border-t border-[var(--cb-line)] p-3">
              <button
                type="button"
                onClick={() => {
                  const next = page + 1;
                  setPage(next);
                  fetchDetail(next, true);
                }}
                disabled={loadingMore}
                className="cb-btn cb-btn-sm"
              >
                {loadingMore ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                <span>
                  Load More ({rows.length}/{data.total})
                </span>
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
    </CorbelHandoff>
  );
}

const TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutGrid },
  { id: 'artists', label: 'Artists', icon: Users },
  { id: 'tracks', label: 'Tracks', icon: Music },
  { id: 'stores', label: 'Stores', icon: Store },
  { id: 'countries', label: 'Countries', icon: Globe },
];

export default function RevenueAnalyticsPage() {
  const reduced = useReducedMotion();
  const [activeTab, setActiveTab] = useState('overview');
  const [selectedRelease, setSelectedRelease] = useState(null);
  const [sheetOrigin, setSheetOrigin] = useState(null);
  const [drillStore, setDrillStore] = useState(null);
  const [drillCountry, setDrillCountry] = useState(null);
  const [exporting, setExporting] = useState(false);

  const handleSelectStore = (store) => {
    setDrillStore(store);
    setActiveTab('stores');
  };
  const handleSelectCountry = (country) => {
    setDrillCountry(country);
    setActiveTab('countries');
  };
  const handleSelectTrack = (track) => {
    setSheetOrigin(document.activeElement?.getBoundingClientRect?.() || null);
    setSelectedRelease(track);
  };
  const handleSelectRelease = (release) => {
    setSheetOrigin(document.activeElement?.getBoundingClientRect?.() || null);
    setSelectedRelease(release);
  };

  const switchTab = (tab) => {
    if (tab !== 'stores') setDrillStore(null);
    if (tab !== 'countries') setDrillCountry(null);
    setSelectedRelease(null);
    setActiveTab(tab);
  };

  const handleExportCsv = async () => {
    if (exporting) return;
    try {
      setExporting(true);
      const d = await requestJson('/api/analytics/revenue?view=tracks&page=1&limit=200');
      const tracks = Array.isArray(d?.tracks) ? d.tracks : [];
      if (!tracks.length) {
        toast({
          variant: 'warning',
          title: 'Nothing to export',
          description: 'No revenue track rows are available yet.',
        });
        return;
      }
      const header = ['Track', 'ISRC', 'Net Earnings (USD)', 'Streams', 'Stores'];
      const lines = [
        header.join(','),
        ...tracks.map((t) =>
          [
            `"${String(t.track || '').replace(/"/g, '""')}"`,
            `"${String(t.isrc || '').replace(/"/g, '""')}"`,
            Number(t.netEarnings || 0).toFixed(4),
            Number(t.quantity || 0),
            `"${(t.stores || []).join('; ').replace(/"/g, '""')}"`,
          ].join(',')
        ),
      ];
      const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `soul-distribution-revenue-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast({
        variant: 'success',
        title: 'CSV exported',
        description: `Downloaded ${tracks.length} track rows.`,
      });
    } catch (e) {
      if (!isAbortError(e)) {
        toast({
          variant: 'destructive',
          title: 'Export failed',
          description: e?.userMessage || 'Unable to generate CSV right now. Please try again.',
        });
      }
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="min-h-screen px-4 pb-16 pt-28 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Corbel Top Header + Actions */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="cb-faint mb-1 text-xs font-semibold uppercase tracking-wider">
              Royalties &amp; Payouts
            </p>
            <h1 className="text-[32px] font-semibold leading-tight tracking-[-0.03em] sm:text-[38px]">
              Revenue Analytics
            </h1>
            <p className="cb-muted mt-1 text-sm">
              Royalties across stores, artists, tracks &amp; global markets.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <CorbelLiveCounter value={150} label="connected DSPs" title="Global streaming stores tracked" />
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={exporting}
              className="cb-btn cb-btn-ink cb-btn-sm"
            >
              {exporting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* Clip-path Gliding Pill Navigation Bar */}
        <div className="overflow-x-auto pb-1">
          <CorbelClipTabs
            label="Revenue views"
            value={activeTab}
            onChange={switchTab}
            items={TABS.map((t) => ({ id: t.id, label: t.label }))}
          />
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activeTab}
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
            transition={reduced ? REDUCED_FADE : CROSSFADE}
          >
            <ErrorBoundary level="section" name={`RevenueTab-${activeTab}`} resetKeys={[activeTab]}>
              {activeTab === 'overview' && (
                <OverviewTab
                  onSelectStore={handleSelectStore}
                  onSelectCountry={handleSelectCountry}
                  onSelectTrack={handleSelectTrack}
                />
              )}
              {activeTab === 'artists' && (
                <ArtistsTab onSelectRelease={handleSelectRelease} />
              )}
              {activeTab === 'tracks' && (
                <TracksTab onSelectTrack={handleSelectTrack} />
              )}
              {activeTab === 'stores' && (
                <StoresTab onSelectTrack={handleSelectTrack} initialStore={drillStore} />
              )}
              {activeTab === 'countries' && (
                <CountriesTab
                  onSelectTrack={handleSelectTrack}
                  initialCountry={drillCountry}
                />
              )}
            </ErrorBoundary>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Corbel Slide-over Sheet for Track / Release Drilldown */}
      <CorbelSheet
        open={Boolean(selectedRelease)}
        onClose={() => setSelectedRelease(null)}
        triggerRect={sheetOrigin}
        title={selectedRelease?.title || selectedRelease?.isrc || 'Track Revenue'}
        footer={
          selectedRelease?._id ? (
            <Link
              href={`/analytics/revenue/${encodeURIComponent(selectedRelease._id)}`}
              className="cb-btn cb-btn-ink cb-btn-sm"
            >
              <span>Full Track Page</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          ) : null
        }
      >
        {selectedRelease ? (
          <ErrorBoundary level="widget" name="RevenueDetailSheet" resetKeys={[selectedRelease._id || selectedRelease.isrc]}>
            <ReleaseDetailSheetContent release={selectedRelease} />
          </ErrorBoundary>
        ) : null}
      </CorbelSheet>
    </div>
  );
}
