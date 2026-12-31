'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Loader2, Disc3 } from 'lucide-react';
import { CorbelAvatar, CorbelHandoff, CorbelTiltSurface } from '@/components/corbel/CorbelPrimitives';
import { GsapPagination } from '@/components/corbel/GsapMotionKit';
import { InlineError } from '@/components/ui/ErrorDisplay';
import { requestJson } from '@/lib/http-client';
import { isAbortError } from '@/lib/error-reporter';
import {
  formatCurrency,
  formatNumber,
  PlatformBadge,
  PlatformBar,
  BackButton,
  Skeleton,
} from './shared';

function ArtistCard({ artist, rank, onClick }) {
  return (
    <CorbelTiltSurface maxTilt={2.6}>
      <button
        type="button"
        onClick={onClick}
        className="cb-pane group w-full p-5 text-left"
      >
      <div className="mb-3 flex items-center gap-3">
        <CorbelAvatar name={artist.name} image={artist.image} size={46} ring />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold transition-colors group-hover:text-[var(--cb-primary-ink)]">
            {artist.name}
          </p>
          <p className="cb-faint text-xs">
            {artist.releaseCount} release{artist.releaseCount !== 1 ? 's' : ''}
          </p>
        </div>
        <span className="cb-well cb-faint rounded-full px-2.5 py-0.5 text-xs font-semibold">
          #{rank}
        </span>
      </div>
      <p className="mb-1.5 text-[24px] font-semibold tracking-[-0.025em] text-[var(--cb-primary-ink)]">
        {formatCurrency(artist.totalNetEarnings)}
      </p>
      <p className="cb-faint mb-2.5 text-xs">{formatNumber(artist.totalQuantity)} total streams</p>
      {artist.topPlatform ? <PlatformBadge store={artist.topPlatform} /> : null}
      <PlatformBar platformBreakdown={artist.platformBreakdown} total={artist.totalNetEarnings} />
    </button>
    </CorbelTiltSurface>
  );
}

function ArtistDetail({ artist, onBack, onSelectRelease }) {
  const [releases, setReleases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const abortRef = useRef(null);
  const LIMIT = 20;

  const load = useCallback(
    async (pg, append) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      if (pg === 1) setLoading(true);
      else setLoadingMore(true);
      setErrorMsg('');
      try {
        const d = await requestJson(
          `/api/analytics/revenue?view=releases&artist=${artist._id}&page=${pg}&limit=${LIMIT}`,
          { signal: controller.signal }
        );
        if (controller.signal.aborted) return;
        const list = d?.releases || [];
        if (append) setReleases((prev) => [...prev, ...list]);
        else setReleases(list);
        setHasMore(list.length === LIMIT);
      } catch (err) {
        if (isAbortError(err)) return;
        setErrorMsg(err?.userMessage || 'Unable to load artist releases.');
      } finally {
        if (!controller.signal.aborted) {
          if (pg === 1) setLoading(false);
          else setLoadingMore(false);
        }
      }
    },
    [artist._id]
  );

  useEffect(() => {
    load(1, false);
    return () => abortRef.current?.abort();
  }, [load]);

  const platformTotals = {};
  releases.forEach((r) =>
    r.platformBreakdown?.forEach(({ store, netEarnings }) => {
      platformTotals[store] = (platformTotals[store] || 0) + netEarnings;
    })
  );
  const topPlatforms = Object.entries(platformTotals)
    .map(([store, netEarnings]) => ({ store, netEarnings }))
    .sort((a, b) => b.netEarnings - a.netEarnings);

  return (
    <div>
      <BackButton onClick={onBack} label="All Artists" />
      <div className="cb-pane mb-6 flex flex-wrap items-center gap-4 p-5">
        <CorbelAvatar name={artist.name} image={artist.image} size={64} ring />
        <div className="min-w-0 flex-1">
          <h2 className="text-2xl font-bold tracking-[-0.02em]">{artist.name}</h2>
          <p className="font-semibold text-[var(--cb-primary-ink)]">
            {formatCurrency(artist.totalNetEarnings)}{' '}
            <span className="cb-faint text-sm font-normal">
              lifetime · {formatNumber(artist.totalQuantity)} streams
            </span>
          </p>
          {artist.actualNetEarnings !== undefined &&
          (Math.abs(Number(artist.actualNetEarnings) - Number(artist.totalNetEarnings || 0)) > 0.0001 ||
            Number(artist.actualQuantity) !== Number(artist.totalQuantity || 0)) ? (
            <p className="mt-0.5 text-sm font-semibold text-[var(--cb-up)]">
              {formatCurrency(artist.actualNetEarnings)}{' '}
              <span className="cb-faint text-xs font-normal">
                actual royalties · {formatNumber(artist.actualQuantity)} streams
              </span>
            </p>
          ) : null}
          {topPlatforms.length > 0 ? (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {topPlatforms.slice(0, 5).map((p) => (
                <PlatformBadge key={p.store} store={p.store} earnings={p.netEarnings} />
              ))}
            </div>
          ) : null}
        </div>
      </div>

      {errorMsg ? <InlineError message={errorMsg} onRetry={() => load(1, false)} className="mb-4" /> : null}
      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <div className="cb-pane overflow-hidden">
          <div className="border-b border-[var(--cb-line)] px-5 py-3.5">
            <h3 className="text-sm font-semibold">Releases &amp; Track Royalties (ISRC)</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="cb-faint border-b border-[var(--cb-line)] text-left text-xs uppercase tracking-wider">
                  <th className="px-4 py-3">Release</th>
                  <th className="px-4 py-3 text-right">Earnings</th>
                  <th className="hidden px-4 py-3 text-right sm:table-cell">Streams</th>
                  <th className="hidden px-4 py-3 lg:table-cell">Platforms</th>
                </tr>
              </thead>
              <tbody>
                {releases.map((r, i) => (
                  <tr
                    key={r._id || r.isrc || i}
                    onClick={() => onSelectRelease(r, artist)}
                    className="cb-row cursor-pointer border-b border-[var(--cb-line)] transition-colors"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {r.coverImage ? (
                          <img
                            src={r.coverImage}
                            alt=""
                            className="h-9 w-9 flex-shrink-0 rounded-lg object-cover border border-[var(--cb-line)]"
                          />
                        ) : (
                          <div className="cb-well grid h-9 w-9 flex-shrink-0 place-items-center rounded-lg">
                            <Disc3 className="cb-faint h-4 w-4" aria-hidden="true" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="truncate font-semibold">{r.title}</p>
                            {r.isPrimaryArtist === false ? (
                              <span className="cb-well cb-faint rounded-full px-2 py-0.5 text-[10px] font-medium">
                                2nd artist · excluded from actual
                              </span>
                            ) : null}
                          </div>
                          {r.isrc ? <p className="cb-faint font-mono text-xs">{r.isrc}</p> : null}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-[var(--cb-primary-ink)]">
                      {formatCurrency(r.totalNetEarnings)}
                    </td>
                    <td className="cb-muted hidden px-4 py-3 text-right sm:table-cell">
                      {formatNumber(r.totalQuantity)}
                    </td>
                    <td className="hidden px-4 py-3 lg:table-cell">
                      <div className="flex flex-wrap gap-1">
                        {r.platformBreakdown?.slice(0, 3).map((p) => (
                          <PlatformBadge key={p.store} store={p.store} earnings={p.netEarnings} />
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {hasMore ? (
            <div className="flex justify-center border-t border-[var(--cb-line)] p-4">
              <button
                type="button"
                onClick={() => {
                  const next = page + 1;
                  setPage(next);
                  load(next, true);
                }}
                disabled={loadingMore}
                className="cb-btn cb-btn-sm"
              >
                {loadingMore ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                <span>Load More</span>
              </button>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}

export default function ArtistsTab({ onSelectRelease }) {
  const [artists, setArtists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [totalArtists, setTotalArtists] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [selectedArtist, setSelectedArtist] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const abortRef = useRef(null);
  const topRef = useRef(null);
  const LIMIT = 9;

  const load = useCallback(async (pg, append = false) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    if (pg === 1 && !append) setLoading(true);
    else setLoadingMore(true);
    setErrorMsg('');
    try {
      const d = await requestJson(`/api/analytics/revenue?view=artists&page=${pg}&limit=${LIMIT}`, {
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      const list = d?.artists || [];
      setTotalArtists(Number(d?.total) || list.length);
      if (append) setArtists((prev) => [...prev, ...list]);
      else setArtists(list);
      setHasMore(list.length === LIMIT);
    } catch (err) {
      if (isAbortError(err)) return;
      setErrorMsg(err?.userMessage || 'Unable to load artist revenue summary.');
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
        setLoadingMore(false);
      }
    }
  }, []);

  useEffect(() => {
    load(1, false);
    return () => abortRef.current?.abort();
  }, [load]);

  if (selectedArtist) {
    return (
      <ArtistDetail
        artist={selectedArtist}
        onBack={() => setSelectedArtist(null)}
        onSelectRelease={onSelectRelease}
      />
    );
  }

  return (
    <CorbelHandoff
      loading={loading}
      skeleton={
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[...Array(6)].map((_, i) => (
            <Skeleton key={i} className="h-44" />
          ))}
        </div>
      }
    >
      <div ref={topRef} className="scroll-mt-24 space-y-5">
        {errorMsg ? <InlineError message={errorMsg} onRetry={() => load(page, false)} /> : null}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {artists.map((a, i) => (
            <ArtistCard
              key={a._id}
              artist={a}
              rank={(page - 1) * LIMIT + i + 1}
              onClick={() => setSelectedArtist(a)}
            />
          ))}
        </div>
        <GsapPagination
          currentPage={page}
          totalItems={totalArtists}
          pageSize={LIMIT}
          onPageChange={(nextPage) => {
            setPage(nextPage);
            load(nextPage, false);
          }}
          scrollTargetRef={topRef}
          label="Revenue artists pagination"
        />
      </div>
    </CorbelHandoff>
  );
}
