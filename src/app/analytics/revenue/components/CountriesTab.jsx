'use client';

import { useState, useEffect, useRef } from 'react';
import { Loader2 } from 'lucide-react';
import { CorbelDonut } from '@/components/corbel/CorbelCharts';
import { CorbelHandoff, formatMoney } from '@/components/corbel/CorbelPrimitives';
import { GsapPagination } from '@/components/corbel/GsapMotionKit';
import { InlineError } from '@/components/ui/ErrorDisplay';
import { requestJson } from '@/lib/http-client';
import { isAbortError } from '@/lib/error-reporter';
import {
  formatCurrency,
  formatNumber,
  getPlatformColor,
  BackButton,
  TrackRow,
  Skeleton,
} from './shared';

function countryFlag(code) {
  if (!code || code.length !== 2) return '🌐';
  return String.fromCodePoint(...[...code.toUpperCase()].map((c) => c.charCodeAt(0) + 127397));
}

function CountryDetail({ country, onBack, onSelectTrack }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setErrorMsg('');
    requestJson(`/api/analytics/revenue?view=country-detail&country=${encodeURIComponent(country)}`, {
      signal: controller.signal,
    })
      .then((d) => {
        if (!controller.signal.aborted) setData(d);
      })
      .catch((err) => {
        if (!isAbortError(err)) setErrorMsg(err?.userMessage || 'Unable to load country details.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [country]);

  if (loading) {
    return (
      <div className="space-y-6" aria-hidden="true">
        <div className="h-9 w-28 rounded-full bg-[var(--cb-well)] animate-pulse" />
        <div className="cb-pane h-[98px] animate-pulse" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="cb-pane h-80 animate-pulse lg:col-span-7" />
          <div className="cb-pane h-80 animate-pulse lg:col-span-5" />
        </div>
      </div>
    );
  }

  const { summary = {}, topTracks = [], storeBreakdown = [] } = data || {};
  const donutParts = storeBreakdown.slice(0, 5).map((s) => ({
    label: s._id || 'Other',
    value: s.netEarnings || 0,
    color: getPlatformColor(s._id),
  }));

  return (
    <div className="space-y-6">
      <BackButton onClick={onBack} label="All Countries" />
      {errorMsg ? <InlineError message={errorMsg} /> : null}
      <div className="cb-pane flex items-center gap-4 p-5">
        <span className="text-5xl">{countryFlag(country)}</span>
        <div>
          <h2 className="text-2xl font-bold tracking-[-0.02em]">{country}</h2>
          <p className="font-semibold text-[var(--cb-primary-ink)]">
            {formatCurrency(summary.netEarnings)}{' '}
            <span className="cb-faint text-sm font-normal">
              total revenue · {formatNumber(summary.quantity)} streams
            </span>
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="cb-pane overflow-hidden lg:col-span-7">
          <div className="border-b border-[var(--cb-line)] px-5 py-3.5">
            <h3 className="text-sm font-semibold">Top Tracks in {country}</h3>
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

        <div className="cb-pane p-5 lg:col-span-5">
          {donutParts.length > 0 ? (
            <CorbelDonut
              title={`Platforms in ${country}`}
              totalLabel="country total"
              parts={donutParts}
              totalValue={summary.netEarnings || 0}
              formatTotal={formatCurrency}
              formatPart={formatMoney}
            />
          ) : (
            <p className="cb-faint py-12 text-center text-sm">No platform breakdown available.</p>
          )}
        </div>
      </div>
    </div>
  );
}

export default function CountriesTab({ onSelectTrack, initialCountry }) {
  const [countries, setCountries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [selected, setSelected] = useState(initialCountry || null);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 15;
  const topRef = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    requestJson('/api/analytics/revenue?view=countries', { signal: controller.signal })
      .then((d) => {
        if (!controller.signal.aborted) setCountries(d?.countries || []);
      })
      .catch((err) => {
        if (!isAbortError(err)) setErrorMsg(err?.userMessage || 'Unable to load countries.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (initialCountry) setSelected(initialCountry);
  }, [initialCountry]);

  if (selected) {
    return (
      <CountryDetail
        country={selected}
        onBack={() => setSelected(null)}
        onSelectTrack={onSelectTrack}
      />
    );
  }

  const max = countries[0]?.netEarnings || 1;
  const pagedCountries = countries.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <CorbelHandoff loading={loading} skeleton={<Skeleton className="mt-4 h-80 w-full" />}>
      <div ref={topRef} className="scroll-mt-24 space-y-4">
        {errorMsg ? <InlineError message={errorMsg} /> : null}
        <div className="cb-pane overflow-hidden">
        <div className="divide-y divide-[var(--cb-line)]">
          {pagedCountries.map((c) => (
            <button
              key={c._id}
              type="button"
              onClick={() => setSelected(c._id)}
              className="cb-row flex w-full items-center gap-4 px-5 py-3.5 text-left transition-colors"
            >
              <span className="w-8 flex-shrink-0 text-2xl">{countryFlag(c._id)}</span>
              <span className="w-14 flex-shrink-0 text-sm font-semibold">{c._id || '—'}</span>
              <div className="flex-1">
                <div className="cb-well h-2 overflow-hidden rounded-full">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${Math.max(2, (c.netEarnings / max) * 100)}%`,
                      background: 'var(--cb-primary)',
                    }}
                  />
                </div>
              </div>
              <span className="w-24 flex-shrink-0 text-right text-sm font-semibold text-[var(--cb-primary-ink)]">
                {formatCurrency(c.netEarnings)}
              </span>
              <span className="cb-faint hidden w-24 flex-shrink-0 text-right text-xs sm:block">
                {formatNumber(c.quantity)} streams
              </span>
            </button>
          ))}
        </div>
      </div>
      <GsapPagination
        currentPage={page}
        totalItems={countries.length}
        pageSize={PAGE_SIZE}
        onPageChange={setPage}
        scrollTargetRef={topRef}
        label="Countries pagination"
      />
      </div>
    </CorbelHandoff>
  );
}
