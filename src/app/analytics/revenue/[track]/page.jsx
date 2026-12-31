'use client';

import { useState, useEffect } from 'react';
import {
  DollarSign,
  Music,
  TrendingUp,
  AlertCircle,
  Loader2,
  ArrowLeft,
  Store,
  Globe,
  Share2,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter, useParams } from 'next/navigation';
import {
  CorbelKpiTile,
  formatCompactNumber,
  formatMoney,
} from '@/components/corbel/CorbelPrimitives';
import { CorbelDonut } from '@/components/corbel/CorbelCharts';
import { requestJson } from '@/lib/http-client';
import { isAbortError } from '@/lib/error-reporter';
import { getPlatformColor } from '../components/shared';

function formatCurrency(amount) {
  if (Math.abs(amount) < 0.01) return `$${Number(amount).toFixed(6)}`;
  if (Math.abs(amount) < 1) return `$${Number(amount).toFixed(4)}`;
  return `$${Number(amount).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function TrackRevenuePage() {
  const router = useRouter();
  const params = useParams();
  const trackId = params.track;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [trackData, setTrackData] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!trackId) {
      setError('Track ID is required');
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const fetchTrackRevenueData = async () => {
      try {
        setLoading(true);
        setError('');

        const track = await requestJson(`/api/tracks/${encodeURIComponent(trackId)}`, {
          signal: controller.signal,
        });
        const data = await requestJson(
          `/api/analytics/revenue?track=${encodeURIComponent(trackId)}`,
          { signal: controller.signal }
        );

        if (controller.signal.aborted) return;
        const groupedTrack = processRevenueData(track, data?.revenue || []);
        setTrackData(groupedTrack);
      } catch (err) {
        if (isAbortError(err)) return;
        setError(err?.userMessage || err?.message || 'An error occurred while fetching data');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    fetchTrackRevenueData();
    return () => controller.abort();
  }, [trackId]);

  const processRevenueData = (track, revenueEntries) => {
    const groupedTrack = {
      _id: track._id,
      isrc: track.isrc,
      title: track.title,
      slug: track.slug,
      coverImage: track.coverImage,
      artists: track.artists || [],
      totalNetEarnings: 0,
      totalGrossEarnings: 0,
      totalQuantity: 0,
      stores: new Map(),
      countries: new Map(),
      latestPaymentDate: new Date(0),
    };

    revenueEntries.forEach((item) => {
      groupedTrack.totalNetEarnings += item.netEarnings;
      groupedTrack.totalGrossEarnings += item.grossEarnings;
      groupedTrack.totalQuantity += item.quantity;

      if (!groupedTrack.stores.has(item.store)) {
        groupedTrack.stores.set(item.store, {
          name: item.store,
          service: item.storeService,
          totalNetEarnings: 0,
          totalGrossEarnings: 0,
          totalQuantity: 0,
          countries: new Map(),
        });
      }

      const storeData = groupedTrack.stores.get(item.store);
      storeData.totalNetEarnings += item.netEarnings;
      storeData.totalGrossEarnings += item.grossEarnings;
      storeData.totalQuantity += item.quantity;

      const countryKey = item.country || 'Unknown';
      if (!storeData.countries.has(countryKey)) {
        storeData.countries.set(countryKey, {
          name: countryKey,
          totalNetEarnings: 0,
          totalGrossEarnings: 0,
          totalQuantity: 0,
          entries: [],
        });
      }

      const countryData = storeData.countries.get(countryKey);
      countryData.totalNetEarnings += item.netEarnings;
      countryData.totalGrossEarnings += item.grossEarnings;
      countryData.totalQuantity += item.quantity;
      countryData.entries.push(item);

      if (!groupedTrack.countries.has(countryKey)) {
        groupedTrack.countries.set(countryKey, {
          name: countryKey,
          totalNetEarnings: 0,
          totalGrossEarnings: 0,
          totalQuantity: 0,
        });
      }

      const trackCountryData = groupedTrack.countries.get(countryKey);
      trackCountryData.totalNetEarnings += item.netEarnings;
      trackCountryData.totalGrossEarnings += item.grossEarnings;
      trackCountryData.totalQuantity += item.quantity;

      const paymentDate = new Date(item.paymentDate);
      if (paymentDate > groupedTrack.latestPaymentDate) {
        groupedTrack.latestPaymentDate = paymentDate;
      }
    });

    return groupedTrack;
  };

  const shareTrackRevenue = () => {
    if (navigator.share) {
      navigator.share({
        title: `Revenue data for ${trackData.title}`,
        url: window.location.href,
      }).catch(console.error);
    } else {
      navigator.clipboard
        .writeText(window.location.href)
        .then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        })
        .catch(console.error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen px-4 pb-16 pt-28 sm:px-6 lg:px-8">
        <div className="mx-auto flex h-64 max-w-7xl items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-[var(--cb-primary)]" />
          <span className="cb-muted ml-3 text-base font-medium">Loading track revenue data...</span>
        </div>
      </div>
    );
  }

  if (error || !trackData) {
    return (
      <div className="min-h-screen px-4 pb-16 pt-28 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl space-y-6">
          <button type="button" onClick={() => router.back()} className="cb-btn cb-btn-sm">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Revenue Analytics</span>
          </button>
          <div className="cb-pane p-8 text-center">
            <AlertCircle className="mx-auto mb-3 h-10 w-10 text-[var(--cb-down)]" aria-hidden="true" />
            <h2 className="text-lg font-semibold">
              {error ? 'Unable to load track data' : 'Track not found'}
            </h2>
            <p className="cb-faint mt-1 text-sm">
              {error || 'The track you are looking for does not exist or has no revenue data.'}
            </p>
          </div>
        </div>
      </div>
    );
  }

  const storeEntries = Array.from(trackData.stores || []).sort(
    (a, b) => b[1].totalNetEarnings - a[1].totalNetEarnings
  );
  const countryEntries = Array.from(trackData.countries || []).sort(
    (a, b) => b[1].totalNetEarnings - a[1].totalNetEarnings
  );

  const storeDonutParts = storeEntries.slice(0, 5).map(([_, st]) => ({
    label: st.name,
    value: st.totalNetEarnings,
    color: getPlatformColor(st.name),
  }));

  const countryDonutParts = countryEntries.slice(0, 5).map(([_, c], i) => ({
    label: c.name,
    value: c.totalNetEarnings,
    color: `var(--cb-c${(i % 5) + 1})`,
  }));

  return (
    <div className="min-h-screen px-4 pb-16 pt-28 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button type="button" onClick={() => router.back()} className="cb-btn cb-btn-sm">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Revenue Analytics</span>
          </button>

          <button type="button" onClick={shareTrackRevenue} className="cb-btn cb-btn-sm">
            <Share2 className="h-4 w-4" aria-hidden="true" />
            <span>{copied ? 'Copied Link' : 'Share Report'}</span>
          </button>
        </div>

        {/* Hero Summary */}
        <div className="cb-pane flex flex-col items-start gap-5 p-6 sm:flex-row sm:items-center">
          {trackData.coverImage ? (
            <img
              src={trackData.coverImage}
              alt={trackData.title}
              className="h-24 w-24 rounded-2xl border border-[var(--cb-line)] object-cover"
            />
          ) : null}
          <div>
            <h1 className="text-2xl font-bold tracking-[-0.02em] sm:text-3xl">{trackData.title}</h1>
            <div className="mt-1 flex flex-wrap gap-1 text-sm cb-muted">
              {trackData.artists.map((artist, i) => (
                <span key={artist._id}>
                  <Link
                    href={`/artists/${artist.slug}`}
                    className="font-medium underline decoration-[var(--cb-line-2)] underline-offset-4 hover:text-[var(--cb-text)]"
                  >
                    {artist.name}
                  </Link>
                  {i < trackData.artists.length - 1 ? ', ' : ''}
                </span>
              ))}
            </div>
            <div className="cb-faint mt-2 flex flex-wrap gap-4 text-xs">
              {trackData.isrc ? <span>ISRC: {trackData.isrc}</span> : null}
              <span>Updated: {trackData.latestPaymentDate.toLocaleDateString()}</span>
            </div>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <CorbelKpiTile
            tone="sky"
            label="Net Earnings"
            value={trackData.totalNetEarnings}
            format={formatCurrency}
            subLabel="lifetime track payout"
          />
          <CorbelKpiTile
            tone="mint"
            label="Total Streams"
            value={trackData.totalQuantity}
            format={formatCompactNumber}
            subLabel={`${storeEntries.length} platforms`}
          />
          <CorbelKpiTile
            tone="lemon"
            label="Avg. Per Stream"
            value={
              trackData.totalQuantity > 0
                ? trackData.totalNetEarnings / trackData.totalQuantity
                : 0
            }
            format={formatCurrency}
            subLabel="blended DSP rate"
          />
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="cb-pane p-5">
            {storeDonutParts.length > 0 ? (
              <CorbelDonut
                title="Revenue by Store"
                totalLabel="lifetime store total"
                parts={storeDonutParts}
                totalValue={trackData.totalNetEarnings}
                formatTotal={formatCurrency}
                formatPart={formatMoney}
              />
            ) : (
              <p className="cb-faint py-16 text-center text-sm">No store data available</p>
            )}
          </div>

          <div className="cb-pane p-5">
            {countryDonutParts.length > 0 ? (
              <CorbelDonut
                title="Revenue by Country"
                totalLabel="geographic total"
                parts={countryDonutParts}
                totalValue={trackData.totalNetEarnings}
                formatTotal={formatCurrency}
                formatPart={formatMoney}
              />
            ) : (
              <p className="cb-faint py-16 text-center text-sm">No country data available</p>
            )}
          </div>
        </div>

        {/* Detailed Store -> Country Breakdown */}
        <div>
          <h2 className="mb-4 text-lg font-semibold">Detailed Revenue Breakdown</h2>
          <div className="space-y-4">
            {storeEntries.map(([storeKey, store]) => (
              <div key={storeKey} className="cb-pane overflow-hidden">
                <div className="flex flex-col justify-between gap-2 border-b border-[var(--cb-line)] px-5 py-4 md:flex-row md:items-center">
                  <div className="flex items-center gap-2.5">
                    <Store className="h-4 w-4 cb-faint" aria-hidden="true" />
                    <h3 className="font-semibold">{store.name}</h3>
                    {store.service ? (
                      <span className="cb-well rounded-full px-2.5 py-0.5 text-xs font-medium">
                        {store.service}
                      </span>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-6 text-right">
                    <div>
                      <div className="cb-faint text-[11px]">Streams</div>
                      <div className="font-semibold">{formatCompactNumber(store.totalQuantity)}</div>
                    </div>
                    <div>
                      <div className="cb-faint text-[11px]">Revenue</div>
                      <div className="font-semibold text-[var(--cb-primary-ink)]">
                        {formatCurrency(store.totalNetEarnings)}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="divide-y divide-[var(--cb-line)]">
                  {Array.from(store.countries || []).map(([countryKey, country]) => (
                    <div key={countryKey} className="p-4">
                      <div className="flex flex-col justify-between gap-2 md:flex-row md:items-center">
                        <div className="flex items-center gap-2 text-sm font-medium">
                          <Globe className="h-4 w-4 cb-faint" aria-hidden="true" />
                          <span>{country.name}</span>
                        </div>
                        <div className="flex items-center gap-6 text-right text-sm">
                          <div>
                            <div className="cb-faint text-[11px]">Streams</div>
                            <div className="font-medium">{formatCompactNumber(country.totalQuantity)}</div>
                          </div>
                          <div>
                            <div className="cb-faint text-[11px]">Revenue</div>
                            <div className="font-semibold text-[var(--cb-primary-ink)]">
                              {formatCurrency(country.totalNetEarnings)}
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
                        {country.entries.map((entry, idx) => (
                          <div
                            key={idx}
                            className="cb-well rounded-2xl p-3 text-xs space-y-1"
                          >
                            <div className="flex justify-between">
                              <span className="cb-faint">Report Date:</span>
                              <span className="font-medium">
                                {new Date(
                                  entry.reportingPeriodStart || entry.paymentDate
                                ).toLocaleDateString()}
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className="cb-faint">Streams:</span>
                              <span className="font-medium">{entry.quantity}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="cb-faint">Revenue:</span>
                              <span className="font-semibold text-[var(--cb-primary-ink)]">
                                {formatCurrency(entry.netEarnings)}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
