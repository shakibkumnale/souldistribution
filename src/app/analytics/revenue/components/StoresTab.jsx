'use client';

import { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { CorbelBarChart } from '@/components/corbel/CorbelCharts';
import { CorbelHandoff, CorbelTiltSurface, formatCompactNumber } from '@/components/corbel/CorbelPrimitives';
import { InlineError } from '@/components/ui/ErrorDisplay';
import { requestJson } from '@/lib/http-client';
import { isAbortError } from '@/lib/error-reporter';
import { formatCurrency, formatNumber, getPlatformColor, BackButton, TrackRow, Skeleton } from './shared';

function StoreCard({ store, onClick }) {
  const color = getPlatformColor(store._id);
  return (
    <CorbelTiltSurface maxTilt={2.6}>
      <button
        type="button"
        onClick={onClick}
        className="cb-pane group w-full p-5 text-left"
      >
      <div className="mb-4 flex items-center gap-3">
        <div
          className="grid h-11 w-11 place-items-center rounded-2xl"
          style={{ backgroundColor: `${color}22` }}
        >
          <span className="h-4 w-4 rounded-full" style={{ backgroundColor: color }} />
        </div>
        <div className="min-w-0">
          <p className="truncate font-bold">{store._id}</p>
          <p className="cb-faint text-xs">
            {store.trackCount} tracks · {store.countryCount} countries
          </p>
        </div>
      </div>
      <p className="text-[24px] font-semibold tracking-[-0.025em] text-[var(--cb-primary-ink)]">
        {formatCurrency(store.netEarnings)}
      </p>
      <p className="cb-faint mt-1 text-xs">{formatNumber(store.quantity)} streams/sales</p>
    </button>
    </CorbelTiltSurface>
  );
}

function StoreDetail({ store, onBack, onSelectTrack }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setErrorMsg('');
    requestJson(`/api/analytics/revenue?view=store-detail&store=${encodeURIComponent(store)}`, {
      signal: controller.signal,
    })
      .then((d) => {
        if (!controller.signal.aborted) setData(d);
      })
      .catch((err) => {
        if (!isAbortError(err)) setErrorMsg(err?.userMessage || 'Unable to load store details.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [store]);

  if (loading) {
    return (
      <div className="space-y-6" aria-hidden="true">
        <div className="h-9 w-28 rounded-full bg-[var(--cb-well)] animate-pulse" />
        <div className="cb-pane h-[98px] animate-pulse" />
        <div className="cb-pane h-[320px] animate-pulse" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="cb-pane h-64 animate-pulse" />
          <div className="cb-pane h-64 animate-pulse" />
        </div>
      </div>
    );
  }

  const { summary = {}, topTracks = [], topCountries = [] } = data || {};
  const color = getPlatformColor(store);
  const barItems = topTracks.slice(0, 10).map((t) => ({
    label: (t.track || t.isrc || 'Track').slice(0, 12),
    value: t.netEarnings || 0,
    secondaryValue: t.quantity || 0,
  }));

  return (
    <div className="space-y-6">
      <BackButton onClick={onBack} label="All Stores" />
      {errorMsg ? <InlineError message={errorMsg} /> : null}
      <div className="cb-pane flex items-center gap-4 p-5">
        <div
          className="grid h-14 w-14 place-items-center rounded-2xl"
          style={{ backgroundColor: `${color}22` }}
        >
          <span className="h-6 w-6 rounded-full" style={{ backgroundColor: color }} />
        </div>
        <div>
          <h2 className="text-2xl font-bold tracking-[-0.02em]">{store}</h2>
          <p className="font-semibold text-[var(--cb-primary-ink)]">
            {formatCurrency(summary.netEarnings)}{' '}
            <span className="cb-faint text-sm font-normal">
              total revenue · {formatNumber(summary.quantity)} streams
            </span>
          </p>
        </div>
      </div>

      {barItems.length > 0 ? (
        <div className="cb-pane p-5">
          <CorbelBarChart
            title={`Top Tracks on ${store}`}
            subtitle="Hover or click any track bar to compare net payouts"
            items={barItems}
            valueLabel="Revenue"
            secondaryLabel="Streams"
            formatValue={formatCurrency}
            formatSecondary={formatCompactNumber}
            formatAxis={(v) => (v >= 1000 ? `$${(v / 1000).toFixed(1)}k` : `$${v.toFixed(2)}`)}
          />
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="cb-pane overflow-hidden">
          <div className="border-b border-[var(--cb-line)] px-5 py-3.5">
            <h3 className="text-sm font-semibold">Top Tracks</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="cb-faint border-b border-[var(--cb-line)] text-left text-xs uppercase">
                  <th className="px-4 py-2.5">#</th>
                  <th className="px-4 py-2.5">Track</th>
                  <th className="px-4 py-2.5 text-right">Earnings</th>
                  <th className="hidden px-4 py-2.5 text-right sm:table-cell">Qty</th>
                </tr>
              </thead>
              <tbody>
                {topTracks.map((t, i) => (
                  <TrackRow
                    key={i}
                    track={t}
                    rank={i + 1}
                    onClick={() => t.isrc && onSelectTrack({ isrc: t.isrc, title: t.track })}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="cb-pane overflow-hidden">
          <div className="border-b border-[var(--cb-line)] px-5 py-3.5">
            <h3 className="text-sm font-semibold">Top Countries</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <tbody>
                {topCountries.map((c) => (
                  <tr key={c._id} className="cb-row border-b border-[var(--cb-line)]">
                    <td className="px-4 py-3 font-medium">{c._id || 'Unknown'}</td>
                    <td className="cb-faint px-4 py-3 text-right">{formatNumber(c.quantity)}</td>
                    <td className="px-4 py-3 text-right font-semibold text-[var(--cb-primary-ink)]">
                      {formatCurrency(c.netEarnings)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function StoresTab({ onSelectTrack, initialStore }) {
  const [stores, setStores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [selected, setSelected] = useState(initialStore || null);

  useEffect(() => {
    const controller = new AbortController();
    requestJson('/api/analytics/revenue?view=stores', { signal: controller.signal })
      .then((d) => {
        if (!controller.signal.aborted) setStores(d?.stores || []);
      })
      .catch((err) => {
        if (!isAbortError(err)) setErrorMsg(err?.userMessage || 'Unable to load stores.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (initialStore) setSelected(initialStore);
  }, [initialStore]);

  if (selected) {
    return (
      <StoreDetail
        store={selected}
        onBack={() => setSelected(null)}
        onSelectTrack={onSelectTrack}
      />
    );
  }

  return (
    <CorbelHandoff
      loading={loading}
      skeleton={
        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {[...Array(8)].map((_, i) => (
            <Skeleton key={i} className="h-36" />
          ))}
        </div>
      }
    >
      <div className="space-y-4">
        {errorMsg ? <InlineError message={errorMsg} /> : null}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {stores.map((s) => (
            <StoreCard key={s._id} store={s} onClick={() => setSelected(s._id)} />
          ))}
        </div>
      </div>
    </CorbelHandoff>
  );
}
