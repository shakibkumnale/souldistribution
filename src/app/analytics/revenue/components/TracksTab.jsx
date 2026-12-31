'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { AnimatePresence } from 'motion/react';
import { Loader2, Search, Disc3 } from 'lucide-react';
import { CorbelAnimatedRow, CorbelHandoff } from '@/components/corbel/CorbelPrimitives';
import { GsapPagination } from '@/components/corbel/GsapMotionKit';
import { InlineError } from '@/components/ui/ErrorDisplay';
import { requestJson } from '@/lib/http-client';
import { isAbortError } from '@/lib/error-reporter';
import {
  formatCurrency,
  formatNumber,
  PlatformBadge,
  Skeleton,
} from './shared';

export default function TracksTab({ onSelectTrack }) {
  const [tracks, setTracks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [pageSize, setPageSize] = useState(25);
  const abortRef = useRef(null);
  const tableTopRef = useRef(null);

  const load = useCallback(async (pg, q, append = false, sz = pageSize) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    if (pg === 1 && !append) setLoading(true);
    else setLoadingMore(true);
    setErrorMsg('');
    try {
      const params = new URLSearchParams({ view: 'tracks', page: String(pg), limit: String(sz) });
      if (q) params.set('q', q);
      const d = await requestJson(`/api/analytics/revenue?${params}`, {
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      const list = d?.tracks || [];
      setTotal(d?.total || 0);
      if (append) setTracks((prev) => [...prev, ...list]);
      else setTracks(list);
    } catch (err) {
      if (isAbortError(err)) return;
      setErrorMsg(err?.userMessage || 'Unable to load tracks.');
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
        setLoadingMore(false);
      }
    }
  }, [pageSize]);

  useEffect(() => {
    const t = setTimeout(() => {
      setPage(1);
      load(1, search, false, pageSize);
    }, 280);
    return () => {
      clearTimeout(t);
      abortRef.current?.abort();
    };
  }, [search, pageSize, load]);

  return (
    <div className="space-y-4">
      {errorMsg ? <InlineError message={errorMsg} onRetry={() => load(1, search, false)} /> : null}
      <div className="relative max-w-md">
        <Search className="cb-faint pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2" aria-hidden="true" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search tracks by title or ISRC..."
          aria-label="Search tracks"
          className="cb-input pl-10"
        />
      </div>

      <CorbelHandoff
        loading={loading}
        skeleton={
          <div className="cb-pane overflow-hidden" aria-hidden="true">
            <div className="flex items-center justify-between border-b border-[var(--cb-line)] px-5 py-3.5">
              <div className="h-4 w-24 rounded-full bg-[var(--cb-well)] animate-pulse" />
              <div className="h-5 w-16 rounded-full bg-[var(--cb-well)] animate-pulse" />
            </div>
            <div className="divide-y divide-[var(--cb-line)]">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="flex items-center gap-4 px-4 py-3 animate-pulse">
                  <div className="h-4 w-5 rounded bg-[var(--cb-well)]" />
                  <div className="h-9 w-9 rounded-lg bg-[var(--cb-well)] flex-none" />
                  <div className="flex-1 space-y-1.5">
                    <div className="h-3.5 w-40 rounded bg-[var(--cb-well)]" />
                    <div className="h-3 w-24 rounded bg-[var(--cb-well)]" />
                  </div>
                  <div className="h-4 w-16 rounded bg-[var(--cb-well)]" />
                </div>
              ))}
            </div>
          </div>
        }
      >
        <div ref={tableTopRef} className="scroll-mt-24 space-y-4">
        <div className="cb-pane overflow-hidden">
          <div className="flex items-center justify-between border-b border-[var(--cb-line)] px-5 py-3.5">
            <h3 className="text-sm font-semibold">All Tracks</h3>
            <span className="cb-well cb-faint rounded-full px-2.5 py-0.5 text-xs font-semibold">
              {total} total
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="cb-faint border-b border-[var(--cb-line)] text-left text-xs uppercase tracking-wider">
                  <th className="w-10 px-4 py-3">#</th>
                  <th className="px-4 py-3">Track</th>
                  <th className="px-4 py-3 text-right">Earnings</th>
                  <th className="hidden px-4 py-3 text-right sm:table-cell">Streams</th>
                  <th className="hidden px-4 py-3 md:table-cell">Top Platforms</th>
                </tr>
              </thead>
              <tbody>
                <AnimatePresence initial={false}>
                  {tracks.map((t, i) => (
                    <CorbelAnimatedRow
                      key={`${t.isrc || i}-${t.track}`}
                      onClick={() => onSelectTrack({ isrc: t.isrc, title: t.track || t.isrc })}
                      className="cb-row cursor-pointer border-b border-[var(--cb-line)] transition-colors"
                    >
                      <td className="cb-faint px-4 py-3 tabular-nums">{(page - 1) * pageSize + i + 1}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {t.coverImage ? (
                            <img
                              src={t.coverImage}
                              alt=""
                              className="h-9 w-9 flex-shrink-0 rounded-lg object-cover border border-[var(--cb-line)]"
                            />
                          ) : (
                            <div className="cb-well grid h-9 w-9 flex-shrink-0 place-items-center rounded-lg">
                              <Disc3 className="cb-faint h-4 w-4" aria-hidden="true" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="truncate font-semibold">{t.track || t.isrc || 'Unknown'}</p>
                            {t.isrc ? <p className="cb-faint font-mono text-xs">{t.isrc}</p> : null}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-[var(--cb-primary-ink)]">
                        {formatCurrency(t.netEarnings)}
                      </td>
                      <td className="cb-muted hidden px-4 py-3 text-right sm:table-cell">
                        {formatNumber(t.quantity)}
                      </td>
                      <td className="hidden px-4 py-3 md:table-cell">
                        <div className="flex flex-wrap gap-1">
                          {t.stores?.slice(0, 3).map((s) => (
                            <PlatformBadge key={s} store={s} />
                          ))}
                        </div>
                      </td>
                    </CorbelAnimatedRow>
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
          </div>
        </div>
        <GsapPagination
          currentPage={page}
          totalItems={total}
          pageSize={pageSize}
          pageSizeOptions={[10, 25, 50]}
          onPageSizeChange={(nextSize) => {
            setPageSize(nextSize);
            setPage(1);
          }}
          onPageChange={(nextPage) => {
            setPage(nextPage);
            load(nextPage, search, false, pageSize);
          }}
          scrollTargetRef={tableTopRef}
          label="Revenue tracks pagination"
        />
        </div>
      </CorbelHandoff>
    </div>
  );
}
