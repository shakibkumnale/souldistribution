'use client';

import { useState, useEffect, useMemo, useRef, useCallback, startTransition } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import Link from 'next/link';
import {
  BarChart3,
  X,
  RefreshCw,
  ArrowRight,
  Disc3,
  Download,
  Search,
} from 'lucide-react';
import {
  CorbelHandoff,
  CorbelSegmented,
  CorbelSwitch,
  CorbelTiltSurface,
  CorbelAvatar,
  formatCompactNumber,
  formatInt,
} from '@/components/corbel/CorbelPrimitives';
import { CorbelDonut, CorbelGauge, CorbelHeatmap } from '@/components/corbel/CorbelCharts';
import {
  CorbelCadenceBars,
  CorbelClipTabs,
  CorbelComparisonAreaChart,
  CorbelFunnelCard,
  CorbelLiveCounter,
  CorbelSparkKpiStrip,
  CorbelSplitCard,
  CorbelTopItemsCard,
} from '@/components/corbel/CorbelAnalyticsComponents';
import { GsapPagination } from '@/components/corbel/GsapMotionKit';
import ErrorBoundary from '@/components/corbel/ErrorBoundary';
import { InlineError } from '@/components/ui/ErrorDisplay';
import { fetchAnalytics, hydrateAnalytics, setArtistFilter } from '@/store/slices/analyticsSlice';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WEEKDAYS_FULL = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];
const WEEKDAY_ORDER = [1, 2, 3, 4, 5, 6, 0]; // Mon → Sun
const MONTHS_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

function csvCell(val) {
  const raw = String(val ?? '');
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

function formatAxisCompact(v) {
  const n = Number(v) || 0;
  if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`;
  if (n >= 1000) return `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}K`;
  return String(Math.round(n));
}

function parseDateSafe(input) {
  if (!input) return null;
  const d = new Date(input);
  return Number.isNaN(d.getTime()) ? null : d;
}

function formatShortDay(ymd) {
  const d = parseDateSafe(`${ymd}T00:00:00Z`);
  if (!d) return ymd;
  return `${MONTHS_SHORT[d.getUTCMonth()]} ${d.getUTCDate()}`;
}

export default function AnalyticsClient({ initialData = null }) {
  const dispatch = useDispatch();
  const {
    analyticsData: storeAnalyticsData = [],
    recentReports: storeRecentReports = [],
    reportTimeline: storeReportTimeline = [],
    currentArtist: storeCurrentArtist,
    artists: storeArtists = [],
    loading,
    error,
    lastFetched,
  } = useSelector((state) => state.analytics);

  const inflightFetchRef = useRef(null);
  const cacheRef = useRef(new Map());
  const CACHE_TIME_MS = 5 * 60 * 1000;
  const mountStateRef = useRef({ initialData, lastFetched, storeArtists });
  const useInitialFallback = !lastFetched && Boolean(initialData?.analytics?.length);
  const analyticsData = useInitialFallback ? initialData.analytics : storeAnalyticsData;
  const recentReports = useInitialFallback ? initialData.recentReports || [] : storeRecentReports;
  const reportTimeline = useInitialFallback ? initialData.reportTimeline || [] : storeReportTimeline;
  const currentArtist = useInitialFallback ? initialData.currentArtist || null : storeCurrentArtist;
  const artists = useInitialFallback ? initialData.artists || [] : storeArtists;

  const [activeTab, setActiveTab] = useState('overview');
  const [artistFilter, setArtistFilterState] = useState('all');
  const [scope, setScope] = useState('all'); // '10' | '25' | 'all'
  const [formatFilter, setFormatFilter] = useState('all'); // 'all' | 'single' | 'multi'
  const [comparePrior, setComparePrior] = useState(true);
  const [splitMode, setSplitMode] = useState('format'); // 'format' | 'share'
  const [chartMode, setChartMode] = useState('auto'); // 'auto' | 'snapshots' | 'cohorts'

  const [releaseQuery, setReleaseQuery] = useState('');
  const [releaseSort, setReleaseSort] = useState('streams');
  const [releasePage, setReleasePage] = useState(1);
  const RELEASE_PAGE_SIZE = 15;
  const releaseTableRef = useRef(null);

  const [artistQuery, setArtistQuery] = useState('');
  const [artistPage, setArtistPage] = useState(1);
  const ARTIST_PAGE_SIZE = 12;
  const artistTableRef = useRef(null);

  useEffect(() => {
    setReleasePage(1);
  }, [artistFilter, activeTab, scope, formatFilter, releaseQuery, releaseSort]);

  useEffect(() => {
    setArtistPage(1);
  }, [artistQuery, activeTab]);

  const loadAnalytics = useCallback(
    (artistId = '', { fresh = false, skipArtists = false } = {}) => {
      const normalizedId = artistId && artistId !== 'all' ? artistId : '';
      const cacheKey = normalizedId || 'all';

      inflightFetchRef.current?.abort();
      inflightFetchRef.current = null;

      if (!fresh) {
        const cached = cacheRef.current.get(cacheKey);
        if (cached && Date.now() - cached.ts < CACHE_TIME_MS) {
          dispatch(hydrateAnalytics(cached.payload));
          return;
        }
      }

      const promise = dispatch(
        fetchAnalytics({
          artistId: normalizedId,
          skipArtists: Boolean(normalizedId) && skipArtists,
          fresh,
        })
      );
      inflightFetchRef.current = promise;
      promise
        .unwrap()
        .then((payload) => {
          if (inflightFetchRef.current === promise) {
            inflightFetchRef.current = null;
          }
          if (payload && typeof payload === 'object') {
            cacheRef.current.set(cacheKey, { payload, ts: Date.now() });
          }
        })
        .catch(() => {
          if (inflightFetchRef.current === promise) {
            inflightFetchRef.current = null;
          }
        });
    },
    [dispatch]
  );

  // Run once on mount so updating lastFetched never causes an infinite refetch loop
  // (also handles React StrictMode remount cleanly by aborting & re-issuing on mount).
  useEffect(() => {
    const {
      initialData: initData,
      lastFetched: fetchedAt,
      storeArtists: roster,
    } = mountStateRef.current;

    const params =
      typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    const artistId = params?.get('artist') || '';

    const hasInitialCatalog = Boolean(initData?.analytics?.length);
    const hasInitialArtists = Boolean(initData?.artists?.length) || roster.length > 0;
    if (hasInitialCatalog) {
      cacheRef.current.set('all', { payload: initData, ts: Date.now() });
    }

    if (artistId) {
      setArtistFilterState(artistId);
      if (hasInitialCatalog && !roster.length) {
        dispatch(hydrateAnalytics(initData));
      }
      loadAnalytics(artistId, { skipArtists: hasInitialArtists });
    } else {
      setArtistFilterState('all');
      if (hasInitialCatalog && !fetchedAt) {
        dispatch(hydrateAnalytics(initData));
      } else if (!fetchedAt || Date.now() - fetchedAt > CACHE_TIME_MS) {
        loadAnalytics('');
      }
    }

    return () => {
      inflightFetchRef.current?.abort();
    };
  }, [dispatch, loadAnalytics]);

  const handleArtistChange = useCallback(
    (value) => {
      const normalized = value || 'all';
      const hasRoster = artists.length > 0 || Boolean(initialData?.artists?.length);
      startTransition(() => {
        setArtistFilterState(normalized);
        if (normalized === 'all' && activeTab === 'artist') {
          setActiveTab('overview');
        }
      });
      dispatch(setArtistFilter(normalized));
      loadAnalytics(normalized === 'all' ? '' : normalized, { skipArtists: hasRoster });
      if (typeof window !== 'undefined') {
        const url = new URL(window.location.href);
        if (normalized !== 'all') {
          url.searchParams.set('artist', normalized);
        } else {
          url.searchParams.delete('artist');
        }
        window.history.replaceState({}, '', url);
      }
    },
    [dispatch, activeTab, artists.length, initialData?.artists?.length, loadAnalytics]
  );

  const handleTabChange = useCallback((nextTab) => {
    startTransition(() => {
      setActiveTab(nextTab);
    });
  }, []);

  const resetFilters = () => {
    setScope('all');
    setFormatFilter('all');
    setReleaseQuery('');
    handleArtistChange('all');
  };

  // Filtered dataset by format + scope (applied to all Overview charts cleanly)
  const scopedReleases = useMemo(() => {
    let rows = [...analyticsData];
    if (formatFilter === 'single') {
      rows = rows.filter((r) => (r.type || 'Single') === 'Single');
    } else if (formatFilter === 'multi') {
      rows = rows.filter((r) => (r.type || 'Single') !== 'Single');
    }
    rows.sort((a, b) => (b.totalStreams || 0) - (a.totalStreams || 0));
    if (scope === '10') return rows.slice(0, 10);
    if (scope === '25') return rows.slice(0, 25);
    return rows;
  }, [analyticsData, formatFilter, scope]);

  // Core KPI metrics computed from scopedReleases
  const totalStreams = useMemo(
    () => scopedReleases.reduce((sum, item) => sum + (item.totalStreams || 0), 0),
    [scopedReleases]
  );
  const totalDownloads = useMemo(
    () => scopedReleases.reduce((sum, item) => sum + (item.totalDownloads || 0), 0),
    [scopedReleases]
  );
  const totalReleases = scopedReleases.length;
  const activeCount = useMemo(
    () => scopedReleases.filter((r) => (r.totalStreams || 0) > 0).length,
    [scopedReleases]
  );
  const avgStreamsPerRelease =
    totalReleases > 0 ? Math.round(totalStreams / totalReleases) : 0;

  // Artist breakdown derived from scopedReleases (100% consistent with filters!)
  const scopedArtistTotals = useMemo(() => {
    const map = new Map();
    scopedReleases.forEach((item) => {
      const itemArtists =
        Array.isArray(item.artists) && item.artists.length > 0
          ? item.artists
          : [{ _id: 'unassigned', name: 'Unknown Artist', slug: '' }];
      const shareStreams = (item.totalStreams || 0) / itemArtists.length;
      const shareDownloads = (item.totalDownloads || 0) / itemArtists.length;
      itemArtists.forEach((a) => {
        const id = a._id || a.name;
        const prev = map.get(id) || {
          id,
          name: a.name || 'Unknown Artist',
          slug: a.slug || '',
          image: a.image || '',
          streams: 0,
          downloads: 0,
          releases: 0,
        };
        prev.streams += shareStreams;
        prev.downloads += shareDownloads;
        prev.releases += 1;
        map.set(id, prev);
      });
    });
    return [...map.values()]
      .map((entry) => ({
        ...entry,
        streams: Math.round(entry.streams),
        downloads: Math.round(entry.downloads),
      }))
      .sort((a, b) => b.streams - a.streams);
  }, [scopedReleases]);

  const topArtist = scopedArtistTotals[0] || null;
  const topArtistSharePct =
    totalStreams > 0 && topArtist
      ? Math.round((topArtist.streams / totalStreams) * 100)
      : 0;

  const topReleases = useMemo(() => scopedReleases.slice(0, 10), [scopedReleases]);

  // Chart data: choose Snapshots if >= 2 dates exist, else release cohort months
  const canShowSnapshots = reportTimeline.length >= 2 && formatFilter === 'all' && scope === 'all';
  const effectiveChartMode =
    chartMode === 'snapshots' && canShowSnapshots
      ? 'snapshots'
      : chartMode === 'cohorts'
        ? 'cohorts'
        : canShowSnapshots
          ? 'snapshots'
          : 'cohorts';

  const cohortSeries = useMemo(() => {
    const monthMap = new Map();
    scopedReleases.forEach((item) => {
      const d = parseDateSafe(item.releaseDate);
      if (!d) return;
      const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
      const label = `${MONTHS_SHORT[d.getUTCMonth()]} ${String(d.getUTCFullYear()).slice(-2)}`;
      const cur = monthMap.get(key) || { key, label, value: 0, count: 0 };
      cur.value += item.totalStreams || 0;
      cur.count += 1;
      monthMap.set(key, cur);
    });
    const sorted = [...monthMap.values()].sort((a, b) => a.key.localeCompare(b.key)).slice(-12);
    return sorted.map((entry, idx) => {
      const winStart = Math.max(0, idx - 3);
      const windowSlice = sorted.slice(winStart, idx);
      const avgPrior =
        windowSlice.length > 0
          ? Math.round(windowSlice.reduce((s, x) => s + x.value, 0) / windowSlice.length)
          : entry.value;
      return {
        label: entry.label,
        current: entry.value,
        previous: avgPrior,
      };
    });
  }, [scopedReleases]);

  const snapshotSeries = useMemo(() => {
    return reportTimeline.map((pt, idx) => ({
      label: formatShortDay(pt.date),
      current: pt.streams || 0,
      previous: idx > 0 ? reportTimeline[idx - 1].streams || 0 : pt.streams || 0,
    }));
  }, [reportTimeline]);

  const activeSeries =
    effectiveChartMode === 'snapshots' ? snapshotSeries : cohortSeries;

  const areaDeltaPct = useMemo(() => {
    if (activeSeries.length < 2) return null;
    if (effectiveChartMode === 'snapshots') {
      const last = activeSeries[activeSeries.length - 1].current;
      const prev = activeSeries[activeSeries.length - 2].current;
      return prev > 0 ? ((last - prev) / prev) * 100 : null;
    }
    const mid = Math.floor(activeSeries.length / 2);
    const firstSum = activeSeries.slice(0, mid).reduce((s, x) => s + x.current, 0);
    const secondSum = activeSeries.slice(mid).reduce((s, x) => s + x.current, 0);
    return firstSum > 0 ? ((secondSum - firstSum) / firstSum) * 100 : null;
  }, [activeSeries, effectiveChartMode]);

  // Split card data (Singles vs EPs & Albums OR #1 Artist vs Rest)
  const splitData = useMemo(() => {
    if (splitMode === 'share') {
      const lead = topArtist || { name: 'Top Artist', streams: 0, releases: 0 };
      const restStreams = Math.max(0, totalStreams - lead.streams);
      const restReleases = Math.max(0, totalReleases - lead.releases);
      const restArtists = Math.max(0, scopedArtistTotals.length - 1);
      const leadPct = totalStreams > 0 ? Math.round((lead.streams / totalStreams) * 100) : 0;
      return {
        title: 'Lead artist vs roster',
        left: {
          label: lead.name,
          sub: `${lead.releases} release${lead.releases === 1 ? '' : 's'}`,
          value: lead.streams,
          delta: null,
          color: 'var(--cb-c1)',
        },
        right: {
          label: 'Rest of roster',
          sub: `${restArtists} artist${restArtists === 1 ? '' : 's'} · ${restReleases} release${restReleases === 1 ? '' : 's'}`,
          value: restStreams,
          delta: null,
          color: 'var(--cb-c2)',
        },
        insight:
          totalStreams > 0
            ? `${lead.name} generates ${leadPct}% of filtered catalog streams, with the remaining roster contributing ${formatCompactNumber(restStreams)} streams.`
            : 'Filter or upload stream reports to inspect roster concentration.',
      };
    }

    const singles = scopedReleases.filter((r) => (r.type || 'Single') === 'Single');
    const multis = scopedReleases.filter((r) => (r.type || 'Single') !== 'Single');
    const singleStreams = singles.reduce((s, r) => s + (r.totalStreams || 0), 0);
    const multiStreams = multis.reduce((s, r) => s + (r.totalStreams || 0), 0);
    const singleAvg = singles.length > 0 ? Math.round(singleStreams / singles.length) : 0;
    const multiAvg = multis.length > 0 ? Math.round(multiStreams / multis.length) : 0;
    const singlePct = totalStreams > 0 ? Math.round((singleStreams / totalStreams) * 100) : 0;

    return {
      title: 'Singles vs EPs & Albums',
      left: {
        label: 'Singles',
        sub: `${singles.length} release${singles.length === 1 ? '' : 's'} · ${formatCompactNumber(singleAvg)} avg`,
        value: singleStreams,
        delta: null,
        color: 'var(--cb-c1)',
      },
      right: {
        label: 'EPs & Albums',
        sub: `${multis.length} release${multis.length === 1 ? '' : 's'} · ${formatCompactNumber(multiAvg)} avg`,
        value: multiStreams,
        delta: null,
        color: 'var(--cb-c2)',
      },
      insight:
        totalStreams > 0
          ? multis.length > 0
            ? `Singles drive ${singlePct}% of total streams (${formatCompactNumber(singleAvg)} avg/release) vs ${formatCompactNumber(multiAvg)} avg/release for EPs & Albums.`
            : `All ${singles.length} filtered releases are Singles averaging ${formatCompactNumber(singleAvg)} streams each.`
          : 'No format split data available for the active filter.',
    };
  }, [splitMode, scopedReleases, topArtist, totalStreams, totalReleases, scopedArtistTotals.length]);

  // Dynamic streaming reach funnel (scales thresholds if peak release is under 2,500)
  const funnelSteps = useMemo(() => {
    const peak = scopedReleases.reduce((m, r) => Math.max(m, r.totalStreams || 0), 0);
    const thresholds =
      peak >= 5000
        ? [100, 500, 1000, 5000]
        : peak >= 1000
          ? [50, 150, 500, 1000]
          : [10, 50, 100, 250];
    return [
      { label: 'Tracked releases', value: totalReleases },
      ...thresholds.map((t) => ({
        label: `${formatCompactNumber(t)}+ streams`,
        value: scopedReleases.filter((r) => (r.totalStreams || 0) >= t).length,
      })),
    ];
  }, [scopedReleases, totalReleases]);

  // Top 5 artists donut parts (clickable to filter!)
  const artistDonutParts = useMemo(() => {
    return scopedArtistTotals.slice(0, 5).map((a) => ({
      id: a.id,
      label: a.name,
      value: a.streams,
    }));
  }, [scopedArtistTotals]);

  // Top releases list items for CorbelTopItemsCard
  const topListItems = useMemo(() => {
    return scopedReleases.slice(0, 6).map((item) => ({
      id: item.releaseId,
      title: item.title,
      subtitle: item.artists?.map((a) => a.name).join(', ') || item.type || 'Single',
      value: item.totalStreams || 0,
      secondary: item.totalDownloads || 0,
      image: item.coverImage || '',
      href: `/analytics/release/${item.releaseId}`,
    }));
  }, [scopedReleases]);

  // Vertical cadence bars: Weekday & Year performance (from real releaseDate + totalStreams)
  const cadenceModes = useMemo(() => {
    const weekdayBuckets = WEEKDAY_ORDER.map((dow) => ({
      label: WEEKDAYS[dow],
      fullLabel: WEEKDAYS_FULL[dow],
      value: 0,
      count: 0,
    }));
    const yearMap = new Map();

    scopedReleases.forEach((item) => {
      const d = parseDateSafe(item.releaseDate);
      if (!d) return;
      const dowIdx = WEEKDAY_ORDER.indexOf(d.getUTCDay());
      if (dowIdx >= 0) {
        weekdayBuckets[dowIdx].value += item.totalStreams || 0;
        weekdayBuckets[dowIdx].count += 1;
      }
      const yr = String(d.getUTCFullYear());
      const yrEntry = yearMap.get(yr) || { label: yr, fullLabel: yr, value: 0, count: 0 };
      yrEntry.value += item.totalStreams || 0;
      yrEntry.count += 1;
      yearMap.set(yr, yrEntry);
    });

    const yearBuckets = [...yearMap.values()]
      .sort((a, b) => a.label.localeCompare(b.label))
      .slice(-7);

    return [
      { id: 'weekday', label: 'Weekday', items: weekdayBuckets },
      { id: 'year', label: 'Year', items: yearBuckets },
    ];
  }, [scopedReleases]);

  // Heatmap: Top 6 Artists × Latest 5–6 Release Periods (quarters if <= 2 years span, else years)
  const heatmapData = useMemo(() => {
    const topSixArtists = scopedArtistTotals.filter((a) => a.id !== 'unassigned').slice(0, 6);
    if (!topSixArtists.length) return { rows: [], cols: [], values: [], artistIds: [] };

    const periodSet = new Set();
    const releaseDates = scopedReleases
      .map((r) => parseDateSafe(r.releaseDate))
      .filter(Boolean);
    const yearsSpan = new Set(releaseDates.map((d) => d.getUTCFullYear()));
    const useYears = yearsSpan.size > 2;

    const toPeriod = (d) => {
      if (useYears) return String(d.getUTCFullYear());
      const q = Math.floor(d.getUTCMonth() / 3) + 1;
      return `${String(d.getUTCFullYear()).slice(-2)} Q${q}`;
    };

    releaseDates.forEach((d) => periodSet.add(toPeriod(d)));
    const cols = [...periodSet].sort((a, b) => a.localeCompare(b)).slice(-6);
    if (!cols.length) return { rows: [], cols: [], values: [], artistIds: [] };

    const values = topSixArtists.map((artist) => {
      const row = cols.map(() => 0);
      scopedReleases.forEach((item) => {
        if (!item.artists?.some((a) => a._id === artist.id)) return;
        const d = parseDateSafe(item.releaseDate);
        if (!d) return;
        const pIdx = cols.indexOf(toPeriod(d));
        if (pIdx >= 0) row[pIdx] += item.totalStreams || 0;
      });
      return row;
    });

    return {
      rows: topSixArtists.map((a) => a.name),
      artistIds: topSixArtists.map((a) => a.id),
      cols,
      values,
      modeLabel: useYears ? 'year' : 'quarter',
    };
  }, [scopedArtistTotals, scopedReleases]);

  // Catalog activity gauge
  const activeRate = totalReleases > 0 ? activeCount / totalReleases : 0;
  const gaugeScore = Math.round(activeRate * 100);

  // Filtered & sorted Releases tab rows
  const filteredReleaseRows = useMemo(() => {
    const q = releaseQuery.trim().toLowerCase();
    let list = [...scopedReleases];
    if (q) {
      list = list.filter((item) => {
        const title = (item.title || '').toLowerCase();
        const isrc = (item.isrc || '').toLowerCase();
        const landr = String(item.landrTrackId || '').toLowerCase();
        const artistStr = (item.artists || []).map((a) => a.name).join(' ').toLowerCase();
        return title.includes(q) || isrc.includes(q) || landr.includes(q) || artistStr.includes(q);
      });
    }
    if (releaseSort === 'downloads') {
      list.sort((a, b) => (b.totalDownloads || 0) - (a.totalDownloads || 0));
    } else if (releaseSort === 'newest') {
      list.sort(
        (a, b) =>
          (parseDateSafe(b.releaseDate)?.getTime() || 0) -
          (parseDateSafe(a.releaseDate)?.getTime() || 0)
      );
    } else if (releaseSort === 'title') {
      list.sort((a, b) => (a.title || '').localeCompare(b.title || ''));
    } else {
      list.sort((a, b) => (b.totalStreams || 0) - (a.totalStreams || 0));
    }
    return list;
  }, [scopedReleases, releaseQuery, releaseSort]);

  // Artist leaderboard rows from API artists (sorted by totalStreams desc)
  const leaderboardArtists = useMemo(() => {
    const q = artistQuery.trim().toLowerCase();
    const base = [...artists]
      .sort((a, b) => (b.totalStreams || 0) - (a.totalStreams || 0))
      .map((a, idx) => ({ ...a, rank: idx + 1 }));
    if (!q) return base;
    return base.filter((a) => (a.name || '').toLowerCase().includes(q));
  }, [artists, artistQuery]);

  const totalCatalogArtistStreams = useMemo(
    () => Math.max(1, artists.reduce((sum, a) => sum + (a.totalStreams || 0), 0)),
    [artists]
  );

  // CSV Export (pure client-side Blob download of filtered streams — zero revenue fields)
  const handleExportCsv = () => {
    if (!scopedReleases.length) return;
    const headers = [
      'Release',
      'Artists',
      'Format',
      'Release Date',
      'ISRC',
      'Streams',
      'Downloads',
      'Report Date',
    ];
    const lines = [
      headers.map(csvCell).join(','),
      ...scopedReleases.map((item) =>
        [
          item.title,
          (item.artists || []).map((a) => a.name).join('; '),
          item.type || 'Single',
          item.releaseDate ? new Date(item.releaseDate).toISOString().slice(0, 10) : '',
          item.isrc || '',
          item.totalStreams || 0,
          item.totalDownloads || 0,
          item.latestDate ? new Date(item.latestDate).toISOString().slice(0, 10) : '',
        ]
          .map(csvCell)
          .join(',')
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `soul-distribution-streams-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const tabItems = [
    { id: 'overview', label: 'Overview' },
    { id: 'releases', label: 'Releases', count: scopedReleases.length },
    { id: 'artists', label: 'Artists', count: artists.length },
    ...(currentArtist ? [{ id: 'artist', label: 'Artist Focus' }] : []),
  ];

  const effectiveTab = activeTab === 'artist' && !currentArtist ? 'overview' : activeTab;

  return (
    <div className="min-h-screen px-4 pb-16 pt-28 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1440px] space-y-5">
        {/* Header Row */}
        <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="cb-faint mb-1 text-xs font-semibold uppercase tracking-wider">
              Catalog Telemetry
            </p>
            <h1 className="text-[32px] font-semibold leading-tight tracking-[-0.03em] sm:text-[40px]">
              Stream Analytics
            </h1>
            <p className="cb-muted mt-1 text-sm">
              Lifetime streams, downloads, release cadence &amp; artist reach across Soul Distribution.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <CorbelLiveCounter
              value={totalStreams}
              label="total streams"
              title="Filtered catalog cumulative streams"
            />
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={!scopedReleases.length}
              className="cb-btn cb-btn-sm disabled:opacity-45"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Export CSV</span>
            </button>
            <Link href="/services" className="cb-btn cb-btn-ink cb-btn-sm">
              <span>Distribute Music</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </header>

        {/* Corbel Toolbar Row (Scope, Format, Artist Filter, Compare Switch, Refresh) */}
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-wrap items-center gap-2.5">
            <CorbelSegmented
              label="Release scope"
              layoutId="analytics-scope-seg"
              small
              value={scope}
              onChange={(v) => startTransition(() => setScope(v))}
              items={[
                { id: '10', label: 'Top 10' },
                { id: '25', label: 'Top 25' },
                { id: 'all', label: 'All' },
              ]}
            />
            <CorbelSegmented
              label="Release format filter"
              layoutId="analytics-format-seg"
              small
              value={formatFilter}
              onChange={(v) => startTransition(() => setFormatFilter(v))}
              items={[
                { id: 'all', label: 'All' },
                { id: 'single', label: 'Singles' },
                { id: 'multi', label: 'EPs & Albums' },
              ]}
            />
            <select
              aria-label="Filter analytics by artist"
              value={artistFilter}
              onChange={(e) => handleArtistChange(e.target.value)}
              className="cb-input h-9 min-w-[200px] py-0 text-xs sm:w-auto"
            >
              <option value="all">All Artists ({artists.length})</option>
              {artists.map((artist) => (
                <option key={artist._id} value={artist._id}>
                  {artist.name}
                  {artist.totalStreams ? ` (${formatCompactNumber(artist.totalStreams)})` : ''}
                </option>
              ))}
            </select>
            {artistFilter !== 'all' || scope !== 'all' || formatFilter !== 'all' ? (
              <button type="button" onClick={resetFilters} className="cb-btn cb-btn-sm">
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Clear</span>
              </button>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label
              htmlFor="analytics-compare-switch"
              className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium cb-muted"
            >
              <CorbelSwitch
                id="analytics-compare-switch"
                checked={comparePrior}
                onChange={setComparePrior}
                label="vs previous / avg"
              />
              <span>vs previous / avg</span>
            </label>
            <button
              type="button"
              onClick={() =>
                loadAnalytics(artistFilter === 'all' ? '' : artistFilter, {
                  fresh: true,
                  skipArtists: artistFilter !== 'all' && artists.length > 0,
                })
              }
              className="cb-btn cb-btn-sm"
              aria-label="Refresh analytics"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Active Artist Banner */}
        {currentArtist ? (
          <div className="cb-pane flex flex-wrap items-center gap-4 p-4">
            <CorbelAvatar name={currentArtist.name} image={currentArtist.image} size={52} ring />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold">
                  Viewing analytics for {currentArtist.name}
                </span>
                <span className="rounded-full bg-[var(--cb-primary-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--cb-primary-ink)]">
                  {totalReleases} releases
                </span>
              </div>
              {currentArtist.slug ? (
                <Link
                  href={`/artists/${currentArtist.slug}`}
                  className="cb-muted mt-0.5 inline-block text-xs underline decoration-[var(--cb-line-2)] underline-offset-4 hover:text-[var(--cb-text)]"
                >
                  Open public artist profile
                </Link>
              ) : null}
            </div>
          </div>
        ) : null}

        {/* Error / Empty / Handoff */}
        {error ? (
          <InlineError
            message={typeof error === 'string' ? error : error?.message || 'Unable to load analytics data.'}
            onRetry={() =>
              loadAnalytics(artistFilter === 'all' ? '' : artistFilter, {
                fresh: true,
                skipArtists: artistFilter !== 'all' && artists.length > 0,
              })
            }
          />
        ) : !loading && analyticsData.length === 0 ? (
          <div className="cb-pane p-10 text-center">
            <BarChart3 className="cb-faint mx-auto mb-3 h-12 w-12" aria-hidden="true" />
            <h2 className="text-lg font-semibold">No Analytics Data Found</h2>
            <p className="cb-muted mt-1 text-sm">
              {currentArtist
                ? `No streaming data found for ${currentArtist.name}.`
                : 'Upload a LANDR stream report in admin to populate streaming telemetry.'}
            </p>
          </div>
        ) : (
          <CorbelHandoff
            loading={loading && analyticsData.length === 0}
            skeleton={
              <div className="space-y-5">
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <div
                      key={n}
                      className="cb-pane h-[152px] animate-pulse rounded-[22px]"
                    />
                  ))}
                </div>
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                  <div className="cb-pane h-[360px] animate-pulse rounded-[22px] lg:col-span-8" />
                  <div className="cb-pane h-[360px] animate-pulse rounded-[22px] lg:col-span-4" />
                </div>
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                  <div className="cb-pane h-[320px] animate-pulse rounded-[22px] lg:col-span-7" />
                  <div className="cb-pane h-[320px] animate-pulse rounded-[22px] lg:col-span-5" />
                </div>
              </div>
            }
            className="space-y-5"
          >
            {/* Primary View Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="overflow-x-auto pb-1">
                <CorbelClipTabs
                  label="Stream analytics views"
                  value={effectiveTab}
                  onChange={handleTabChange}
                  items={tabItems}
                />
              </div>
              {recentReports[0] ? (
                <p className="cb-faint text-xs">
                  Latest report snapshot: <strong className="text-[var(--cb-text)]">{recentReports[0]}</strong>
                </p>
              ) : null}
            </div>

            {effectiveTab === 'overview' && (
              <div key="overview" className="cb-handoff space-y-5">
                {/* Row 1: 5-Column Sparkline KPI Strip */}
                <CorbelSparkKpiStrip
                  colsClass="lg:grid-cols-5"
                  items={[
                    {
                      label: 'Total Streams',
                      value: totalStreams,
                      format: formatCompactNumber,
                      delta: areaDeltaPct !== null ? areaDeltaPct : undefined,
                      subLabel: recentReports[0] ? `latest: ${recentReports[0]}` : 'all platforms',
                      sparkline: topReleases.map((r) => r.totalStreams || 0),
                      highlight: true,
                    },
                    {
                      label: 'Total Downloads',
                      value: totalDownloads,
                      format: formatCompactNumber,
                      subLabel: 'lifetime digital sales',
                      sparkline: topReleases.map((r) => r.totalDownloads || 0),
                    },
                    {
                      label: 'Active Releases',
                      value: totalReleases,
                      format: formatInt,
                      subLabel: `${activeCount} generating streams`,
                      progress: totalReleases > 0 ? Math.round((activeCount / totalReleases) * 100) : 0,
                    },
                    {
                      label: 'Avg / Release',
                      value: avgStreamsPerRelease,
                      format: formatCompactNumber,
                      subLabel: 'streams per track',
                      sparkline: cohortSeries.slice(-8).map((c) => c.current),
                    },
                    {
                      label: 'Top Artist Share',
                      value: topArtistSharePct,
                      format: (v) => `${v}%`,
                      subLabel: topArtist?.name || 'Roster share',
                      progress: Math.min(100, Math.max(4, topArtistSharePct)),
                    },
                  ]}
                />

                {/* Row 2: 8-col Streams Over Time Area Chart + 4-col Split Card */}
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                  <div className="space-y-2 lg:col-span-8">
                    {canShowSnapshots ? (
                      <div className="flex justify-end">
                        <CorbelSegmented
                          label="Timeline grouping"
                          layoutId="analytics-chart-mode"
                          small
                          value={effectiveChartMode}
                          onChange={setChartMode}
                          items={[
                            { id: 'snapshots', label: 'Report Snapshots' },
                            { id: 'cohorts', label: 'By Release Month' },
                          ]}
                        />
                      </div>
                    ) : null}
                    <ErrorBoundary level="widget" name="StreamsAreaChart" title="Streams trend unavailable">
                      <CorbelComparisonAreaChart
                        title={
                          effectiveChartMode === 'snapshots'
                            ? 'Streams across report snapshots'
                            : 'Streams by release cohort'
                        }
                        subtitle={
                          effectiveChartMode === 'snapshots'
                            ? `${reportTimeline.length} deduplicated snapshot dates`
                            : `${cohortSeries.length} active release months · ${totalReleases} releases`
                        }
                        totalValue={totalStreams}
                        deltaPct={comparePrior ? areaDeltaPct : null}
                        series={activeSeries}
                        showComparison={comparePrior}
                        currentLabel={
                          effectiveChartMode === 'snapshots' ? 'Snapshot total' : 'Cohort streams'
                        }
                        previousLabel={
                          effectiveChartMode === 'snapshots' ? 'Prior snapshot' : '3-month avg'
                        }
                        formatValue={formatCompactNumber}
                        formatAxis={formatAxisCompact}
                      />
                    </ErrorBoundary>
                  </div>

                  <div className="flex flex-col gap-2 lg:col-span-4">
                    <div className="flex justify-end">
                      <CorbelSegmented
                        label="Split comparison mode"
                        layoutId="analytics-split-mode"
                        small
                        value={splitMode}
                        onChange={setSplitMode}
                        items={[
                          { id: 'format', label: 'Formats' },
                          { id: 'share', label: 'Lead Share' },
                        ]}
                      />
                    </div>
                    <div className="flex-1">
                      <ErrorBoundary level="widget" name="CatalogSplitCard" title="Split card unavailable">
                        <CorbelSplitCard
                          title={splitData.title}
                          left={splitData.left}
                          right={splitData.right}
                          formatValue={formatCompactNumber}
                          insight={splitData.insight}
                        />
                      </ErrorBoundary>
                    </div>
                  </div>
                </div>

                {/* Row 3: 7-col Streaming Reach Funnel + 5-col Top Artists Share Donut */}
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                  <div className="lg:col-span-7">
                    <ErrorBoundary level="widget" name="ReachFunnel" title="Reach funnel unavailable">
                      <CorbelFunnelCard
                        title="Streaming reach funnel"
                        subtitle={`${totalReleases} filtered releases across milestone tiers`}
                        steps={funnelSteps}
                      />
                    </ErrorBoundary>
                  </div>

                  <section className="cb-pane p-5 sm:p-6 lg:col-span-5">
                    <ErrorBoundary level="widget" name="ArtistShareDonut" title="Artist share chart unavailable">
                      <CorbelDonut
                        title="Top artists share"
                        tip="Click any artist to filter the dashboard"
                        totalLabel="streams across top 5"
                        totalValue={artistDonutParts.reduce((s, p) => s + p.value, 0)}
                        parts={artistDonutParts}
                        formatTotal={formatCompactNumber}
                        formatPart={formatCompactNumber}
                        onSelectPart={(part) => {
                          if (part?.id && part.id !== 'unassigned') {
                            handleArtistChange(part.id);
                          }
                        }}
                      />
                    </ErrorBoundary>
                  </section>
                </div>

                {/* Row 4: 7-col Top Releases List + 5-col Release Cadence Vertical Bars */}
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                  <div className="lg:col-span-7">
                    <ErrorBoundary level="widget" name="TopReleasesList" title="Top releases list unavailable">
                      <CorbelTopItemsCard
                        title="Top releases"
                        items={topListItems}
                        formatPrimary={formatCompactNumber}
                        formatSecondary={(n) => `${formatCompactNumber(n)} downloads`}
                      />
                    </ErrorBoundary>
                  </div>

                  <div className="lg:col-span-5">
                    <ErrorBoundary level="widget" name="ReleaseCadenceBars" title="Cadence chart unavailable">
                      <CorbelCadenceBars
                        title="When releases perform"
                        modes={cadenceModes}
                        formatValue={formatCompactNumber}
                        unitLabel="streams"
                      />
                    </ErrorBoundary>
                  </div>
                </div>

                {/* Row 5: 7-col Artists × Period Heatmap + 5-col Catalog Activity Gauge */}
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                  <section className="cb-pane p-5 sm:p-6 lg:col-span-7">
                    <ErrorBoundary level="widget" name="ArtistPeriodHeatmap" title="Heatmap unavailable">
                      <CorbelHeatmap
                        title={`Artists × release ${heatmapData.modeLabel || 'period'}`}
                        tip="Click a cell to focus that artist"
                        rows={heatmapData.rows}
                        cols={heatmapData.cols}
                        values={heatmapData.values}
                        unit="streams"
                        onCellClick={(rowLabel) => {
                          const idx = heatmapData.rows.indexOf(rowLabel);
                          const id = heatmapData.artistIds?.[idx];
                          if (id) handleArtistChange(id);
                        }}
                      />
                    </ErrorBoundary>
                  </section>

                  <CorbelTiltSurface className="lg:col-span-5" maxTilt={2}>
                    <section className="cb-ocean flex h-full flex-col justify-between p-5 sm:p-6">
                      <div>
                        <h2 className="text-[15px] font-semibold">Catalog activity score</h2>
                        <p className="cb-faint mt-0.5 text-xs">
                          {activeCount} of {totalReleases} filtered releases have active listener traction.
                        </p>
                      </div>
                      <div className="my-4">
                        <ErrorBoundary level="widget" name="AnalyticsGauge" title="Activity score unavailable">
                          <CorbelGauge
                            score={gaugeScore}
                            delta={topArtistSharePct}
                            caption="% active releases"
                            ariaLabel="Catalog activity score"
                          />
                        </ErrorBoundary>
                      </div>
                      <div className="flex items-center justify-between border-t border-dashed border-[var(--cb-line-2)] pt-3 text-xs">
                        <span className="cb-muted truncate pr-2">
                          #1: <strong className="text-[var(--cb-text)]">{topReleases[0]?.title || '—'}</strong>
                        </span>
                        {topReleases[0]?.releaseId ? (
                          <Link
                            href={`/analytics/release/${topReleases[0].releaseId}`}
                            className="inline-flex flex-none items-center gap-1 font-semibold underline decoration-[var(--cb-line-2)] underline-offset-4 hover:decoration-current"
                          >
                            <span>Inspect</span>
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
                        ) : null}
                      </div>
                    </section>
                  </CorbelTiltSurface>
                </div>
              </div>
            )}

            {effectiveTab === 'releases' && (
              <div ref={releaseTableRef} className="cb-handoff scroll-mt-24 space-y-4">
                <div className="cb-pane overflow-hidden">
                  <div className="flex flex-col gap-3 border-b border-[var(--cb-line)] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h2 className="text-base font-semibold">All Releases</h2>
                      <p className="cb-faint text-xs">
                        {currentArtist
                          ? `Releases for ${currentArtist.name} with streaming telemetry`
                          : `${filteredReleaseRows.length} releases matching current filters`}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="relative">
                        <Search className="cb-faint pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2" aria-hidden="true" />
                        <input
                          type="search"
                          value={releaseQuery}
                          onChange={(e) => setReleaseQuery(e.target.value)}
                          placeholder="Search title, artist, ISRC..."
                          aria-label="Search releases"
                          className="cb-input h-9 pl-8 text-xs sm:w-[220px]"
                        />
                      </div>
                      <select
                        aria-label="Sort releases"
                        value={releaseSort}
                        onChange={(e) => setReleaseSort(e.target.value)}
                        className="cb-input h-9 py-0 text-xs"
                      >
                        <option value="streams">Most Streams</option>
                        <option value="downloads">Most Downloads</option>
                        <option value="newest">Newest Release</option>
                        <option value="title">Title (A–Z)</option>
                      </select>
                    </div>
                  </div>

                  {/* Desktop Table */}
                  <div className="hidden overflow-x-auto sm:block">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="cb-faint border-b border-[var(--cb-line)] text-left text-xs uppercase tracking-wider">
                          <th className="px-5 py-3">Release</th>
                          <th className="px-5 py-3">Artist</th>
                          <th className="px-5 py-3">Format</th>
                          <th className="px-5 py-3 text-right">Streams</th>
                          <th className="px-5 py-3 text-right">Downloads</th>
                          <th className="px-5 py-3 text-right">Released</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredReleaseRows
                          .slice((releasePage - 1) * RELEASE_PAGE_SIZE, releasePage * RELEASE_PAGE_SIZE)
                          .map((item) => (
                            <tr
                              key={item.releaseId}
                              className="cb-row border-b border-[var(--cb-line)] transition-colors"
                            >
                              <td className="px-5 py-3.5">
                                <div className="flex items-center gap-3">
                                  {item.coverImage ? (
                                    <img
                                      src={item.coverImage}
                                      alt={item.title}
                                      width={40}
                                      height={40}
                                      className="h-10 w-10 flex-shrink-0 rounded-xl border border-[var(--cb-line)] object-cover"
                                    />
                                  ) : (
                                    <div className="cb-well grid h-10 w-10 flex-shrink-0 place-items-center rounded-xl">
                                      <Disc3 className="cb-faint h-4 w-4" aria-hidden="true" />
                                    </div>
                                  )}
                                  <div className="min-w-0">
                                    <Link
                                      href={`/analytics/release/${item.releaseId}`}
                                      className="block truncate font-semibold hover:text-[var(--cb-primary-ink)] hover:underline"
                                    >
                                      {item.title}
                                    </Link>
                                    <div className="cb-faint flex items-center gap-2 text-xs">
                                      {item.slug ? (
                                        <Link href={`/releases/${item.slug}`} className="hover:underline">
                                          Release page
                                        </Link>
                                      ) : null}
                                      {item.isrc ? <span>{item.isrc}</span> : null}
                                    </div>
                                  </div>
                                </div>
                              </td>
                              <td className="px-5 py-3.5">
                                <div className="cb-muted flex flex-wrap gap-1">
                                  {item.artists?.map((artist, i) => (
                                    <span key={artist._id} className="inline-flex">
                                      <Link
                                        href={`/artists/${artist.slug}`}
                                        className="hover:text-[var(--cb-text)] hover:underline"
                                      >
                                        {artist.name}
                                      </Link>
                                      {i < item.artists.length - 1 ? <span>,</span> : null}
                                    </span>
                                  ))}
                                </div>
                              </td>
                              <td className="px-5 py-3.5">
                                <span className="cb-well rounded-full px-2.5 py-0.5 text-xs font-medium">
                                  {item.type || 'Single'}
                                </span>
                              </td>
                              <td className="px-5 py-3.5 text-right font-semibold tabular-nums">
                                {formatCompactNumber(item.totalStreams)}
                              </td>
                              <td className="cb-muted px-5 py-3.5 text-right tabular-nums">
                                {formatCompactNumber(item.totalDownloads)}
                              </td>
                              <td className="cb-faint px-5 py-3.5 text-right tabular-nums">
                                {item.releaseDate
                                  ? new Date(item.releaseDate).toLocaleDateString()
                                  : item.latestDate
                                    ? new Date(item.latestDate).toLocaleDateString()
                                    : '—'}
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Cards */}
                  <div className="divide-y divide-[var(--cb-line)] sm:hidden">
                    {filteredReleaseRows
                      .slice((releasePage - 1) * RELEASE_PAGE_SIZE, releasePage * RELEASE_PAGE_SIZE)
                      .map((item) => (
                        <div key={item.releaseId} className="p-4">
                          <div className="flex items-center gap-3">
                            {item.coverImage ? (
                              <img
                                src={item.coverImage}
                                alt={item.title}
                                width={48}
                                height={48}
                                className="h-12 w-12 flex-shrink-0 rounded-xl border border-[var(--cb-line)] object-cover"
                              />
                            ) : (
                              <div className="cb-well grid h-12 w-12 flex-shrink-0 place-items-center rounded-xl">
                                <Disc3 className="cb-faint h-5 w-5" aria-hidden="true" />
                              </div>
                            )}
                            <div className="min-w-0 flex-1">
                              <Link
                                href={`/analytics/release/${item.releaseId}`}
                                className="block truncate font-semibold"
                              >
                                {item.title}
                              </Link>
                              <p className="cb-faint truncate text-xs">
                                {item.artists?.map((a) => a.name).join(', ')} · {item.type || 'Single'}
                              </p>
                            </div>
                          </div>
                          <div className="mt-3 grid grid-cols-3 gap-2 text-xs tabular-nums">
                            <div>
                              <span className="cb-faint block">Streams</span>
                              <span className="font-semibold">{formatCompactNumber(item.totalStreams)}</span>
                            </div>
                            <div>
                              <span className="cb-faint block">Downloads</span>
                              <span className="font-semibold">{formatCompactNumber(item.totalDownloads)}</span>
                            </div>
                            <div>
                              <span className="cb-faint block">Released</span>
                              <span>
                                {item.releaseDate ? new Date(item.releaseDate).toLocaleDateString() : '—'}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
                <GsapPagination
                  currentPage={releasePage}
                  totalItems={filteredReleaseRows.length}
                  pageSize={RELEASE_PAGE_SIZE}
                  onPageChange={setReleasePage}
                  scrollTargetRef={releaseTableRef}
                  label="Stream releases pagination"
                />
              </div>
            )}

            {effectiveTab === 'artists' && (
              <div ref={artistTableRef} className="cb-handoff scroll-mt-24 space-y-4">
                <div className="cb-pane overflow-hidden">
                  <div className="flex flex-col gap-3 border-b border-[var(--cb-line)] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h2 className="text-base font-semibold">Artist Leaderboard</h2>
                      <p className="cb-faint text-xs">
                        {leaderboardArtists.length} artists ranked by cumulative lifetime streams
                      </p>
                    </div>
                    <div className="relative">
                      <Search className="cb-faint pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2" aria-hidden="true" />
                      <input
                        type="search"
                        value={artistQuery}
                        onChange={(e) => setArtistQuery(e.target.value)}
                        placeholder="Search artists..."
                        aria-label="Search artist leaderboard"
                        className="cb-input h-9 pl-8 text-xs sm:w-[220px]"
                      />
                    </div>
                  </div>

                  {/* Desktop Table */}
                  <div className="hidden overflow-x-auto sm:block">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="cb-faint border-b border-[var(--cb-line)] text-left text-xs uppercase tracking-wider">
                          <th className="px-5 py-3 w-14">#</th>
                          <th className="px-5 py-3">Artist</th>
                          <th className="px-5 py-3 text-right">Tracked Rel.</th>
                          <th className="px-5 py-3 text-right">Streams</th>
                          <th className="px-5 py-3 text-right">Share</th>
                          <th className="px-5 py-3 text-right">Downloads</th>
                          <th className="px-5 py-3 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {leaderboardArtists
                          .slice((artistPage - 1) * ARTIST_PAGE_SIZE, artistPage * ARTIST_PAGE_SIZE)
                          .map((artist) => {
                            const sharePct = (
                              ((artist.totalStreams || 0) / totalCatalogArtistStreams) *
                              100
                            ).toFixed(1);
                            const tracked = artist.trackedReleaseCount || artist.releaseCount || 0;
                            return (
                              <tr
                                key={artist._id}
                                className="cb-row border-b border-[var(--cb-line)] transition-colors"
                              >
                                <td className="cb-faint px-5 py-3.5 font-semibold tabular-nums">
                                  {artist.rank}
                                </td>
                                <td className="px-5 py-3.5">
                                  <div className="flex items-center gap-3">
                                    <CorbelAvatar name={artist.name} image={artist.image} size={36} />
                                    <div className="min-w-0">
                                      <p className="truncate font-semibold">{artist.name}</p>
                                      {artist.slug ? (
                                        <Link
                                          href={`/artists/${artist.slug}`}
                                          className="cb-faint text-xs hover:underline"
                                        >
                                          Public profile
                                        </Link>
                                      ) : null}
                                    </div>
                                  </div>
                                </td>
                                <td className="cb-muted px-5 py-3.5 text-right tabular-nums">
                                  {tracked}
                                </td>
                                <td className="px-5 py-3.5 text-right font-semibold tabular-nums">
                                  {formatCompactNumber(artist.totalStreams || 0)}
                                </td>
                                <td className="cb-faint px-5 py-3.5 text-right tabular-nums">
                                  {sharePct}%
                                </td>
                                <td className="cb-muted px-5 py-3.5 text-right tabular-nums">
                                  {formatCompactNumber(artist.totalDownloads || 0)}
                                </td>
                                <td className="px-5 py-3.5 text-right">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      handleArtistChange(artist._id);
                                      handleTabChange('overview');
                                    }}
                                    className="cb-btn cb-btn-sm"
                                  >
                                    Focus
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Cards */}
                  <div className="divide-y divide-[var(--cb-line)] sm:hidden">
                    {leaderboardArtists
                      .slice((artistPage - 1) * ARTIST_PAGE_SIZE, artistPage * ARTIST_PAGE_SIZE)
                      .map((artist) => (
                        <div key={artist._id} className="flex items-center gap-3 p-4">
                          <span className="cb-faint w-5 text-xs font-semibold tabular-nums">
                            {artist.rank}
                          </span>
                          <CorbelAvatar name={artist.name} image={artist.image} size={40} />
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-semibold">{artist.name}</p>
                            <p className="cb-faint text-xs tabular-nums">
                              {formatCompactNumber(artist.totalStreams || 0)} streams ·{' '}
                              {artist.trackedReleaseCount || artist.releaseCount || 0} rel.
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              handleArtistChange(artist._id);
                              handleTabChange('overview');
                            }}
                            className="cb-btn cb-btn-sm"
                          >
                            Focus
                          </button>
                        </div>
                      ))}
                  </div>
                </div>
                <GsapPagination
                  currentPage={artistPage}
                  totalItems={leaderboardArtists.length}
                  pageSize={ARTIST_PAGE_SIZE}
                  onPageChange={setArtistPage}
                  scrollTargetRef={artistTableRef}
                  label="Artist leaderboard pagination"
                />
              </div>
            )}

            {effectiveTab === 'artist' && currentArtist && (
              <div className="cb-handoff space-y-5">
                <CorbelSparkKpiStrip
                  colsClass="lg:grid-cols-4"
                  items={[
                    {
                      label: 'Total Streams',
                      value: totalStreams,
                      format: formatCompactNumber,
                      subLabel: currentArtist.name,
                      sparkline: topReleases.map((r) => r.totalStreams || 0),
                      highlight: true,
                    },
                    {
                      label: 'Releases',
                      value: totalReleases,
                      format: formatInt,
                      subLabel: `${activeCount} active`,
                      progress: totalReleases > 0 ? Math.round((activeCount / totalReleases) * 100) : 0,
                    },
                    {
                      label: 'Avg / Release',
                      value: avgStreamsPerRelease,
                      format: formatCompactNumber,
                      subLabel: 'streams per track',
                      progress: Math.min(100, Math.round((avgStreamsPerRelease / Math.max(1, topReleases[0]?.totalStreams || 1)) * 100)),
                    },
                    {
                      label: 'Downloads',
                      value: totalDownloads,
                      format: formatCompactNumber,
                      subLabel: 'lifetime digital sales',
                      sparkline: topReleases.map((r) => r.totalDownloads || 0),
                    },
                  ]}
                />

                <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                  <div className="lg:col-span-7">
                    <CorbelTopItemsCard
                      title={`${currentArtist.name} — Top Releases`}
                      items={topListItems}
                      formatPrimary={formatCompactNumber}
                      formatSecondary={(n) => `${formatCompactNumber(n)} downloads`}
                    />
                  </div>
                  <div className="lg:col-span-5">
                    <CorbelCadenceBars
                      title="Artist release cadence"
                      modes={cadenceModes}
                      formatValue={formatCompactNumber}
                      unitLabel="streams"
                    />
                  </div>
                </div>
              </div>
            )}
          </CorbelHandoff>
        )}
      </div>
    </div>
  );
}
