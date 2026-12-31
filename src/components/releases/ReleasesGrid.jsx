'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ExternalLink, Music, Play, Search } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { CorbelSegmented, formatInt } from '@/components/corbel/CorbelPrimitives';
import { CorbelSparkKpiStrip } from '@/components/corbel/CorbelAnalyticsComponents';
import { GsapPagination } from '@/components/corbel/GsapMotionKit';
import { FADE, REDUCED_FADE, SPRING_SOFT } from '@/lib/motion';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

function getArtistName(release) {
  if (release.artists && release.artists.length > 0) {
    const artist = release.artists[0];
    if (typeof artist === 'object') {
      if (artist.name) return artist.name;
      if ((artist.$oid || artist._id) && release.artistName) return release.artistName;
    }
  }
  return release.artistName || 'Unknown Artist';
}

export default function ReleasesGrid({
  releases = [],
  className = '',
  enableFiltering = false,
  enableSorting = false,
}) {
  const reduced = useReducedMotion();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedArtist, setSelectedArtist] = useState('');
  const [selectedType, setSelectedType] = useState('');
  const [selectedLetter, setSelectedLetter] = useState('ALL');
  const [sortOption, setSortOption] = useState('newest');
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [viewMode, setViewMode] = useState('grid');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(16);
  const gridTopRef = useRef(null);

  useEffect(() => {
    setPage(1);
  }, [searchTerm, selectedArtist, selectedType, selectedLetter, featuredOnly, sortOption, pageSize]);

  const needsClientFilter = enableFiltering || enableSorting;
  const isScrollingMode = className.includes('flex');
  const safeReleases = Array.isArray(releases) ? releases : [];

  const uniqueArtists = useMemo(
    () =>
      enableFiltering
        ? Array.from(
            new Set(
              safeReleases
                .map((r) => getArtistName(r))
                .filter((name) => name !== 'Unknown Artist')
            )
          ).sort()
        : [],
    [enableFiltering, safeReleases]
  );

  const uniqueTypes = useMemo(
    () =>
      enableFiltering
        ? Array.from(new Set(safeReleases.map((r) => r.type || 'Single'))).sort()
        : [],
    [enableFiltering, safeReleases]
  );

  const letterCounts = useMemo(() => {
    if (!enableFiltering) return {};
    const map = {};
    safeReleases.forEach((r) => {
      const ch = String(r?.title || '').trim().charAt(0).toUpperCase();
      const key = /^[A-Z]$/.test(ch) ? ch : '#';
      map[key] = (map[key] || 0) + 1;
    });
    return map;
  }, [enableFiltering, safeReleases]);

  const stats = useMemo(() => {
    const singles = safeReleases.filter((r) => (r.type || 'Single') === 'Single').length;
    const albumsAndEps = safeReleases.length - singles;
    return {
      total: safeReleases.length,
      singles,
      albumsAndEps,
      artistsCount: uniqueArtists.length,
    };
  }, [safeReleases, uniqueArtists.length]);

  const renderedReleases = useMemo(() => {
    if (!needsClientFilter) return safeReleases;
    let result = [...safeReleases];

    if (searchTerm.trim()) {
      const q = searchTerm.trim().toLowerCase();
      result = result.filter(
        (r) =>
          String(r.title || '').toLowerCase().includes(q) ||
          getArtistName(r).toLowerCase().includes(q)
      );
    }

    if (selectedArtist) {
      result = result.filter((r) => getArtistName(r) === selectedArtist);
    }

    if (selectedType) {
      result = result.filter((r) => (r.type || 'Single') === selectedType);
    }

    if (selectedLetter !== 'ALL') {
      result = result.filter((r) => {
        const ch = String(r.title || '').trim().charAt(0).toUpperCase();
        const key = /^[A-Z]$/.test(ch) ? ch : '#';
        return key === selectedLetter;
      });
    }

    if (featuredOnly) {
      result = result.filter((r) => r.featured);
    }

    switch (sortOption) {
      case 'newest':
        result.sort((a, b) => new Date(b.releaseDate || 0) - new Date(a.releaseDate || 0));
        break;
      case 'oldest':
        result.sort((a, b) => new Date(a.releaseDate || 0) - new Date(b.releaseDate || 0));
        break;
      case 'popularity':
        result.sort((a, b) => (Number(b.popularity) || 0) - (Number(a.popularity) || 0));
        break;
      case 'titleAsc':
        result.sort((a, b) => String(a.title || '').localeCompare(String(b.title || '')));
        break;
      case 'titleDesc':
        result.sort((a, b) => String(b.title || '').localeCompare(String(a.title || '')));
        break;
      default:
        break;
    }

    return result;
  }, [
    needsClientFilter,
    safeReleases,
    searchTerm,
    selectedArtist,
    selectedType,
    selectedLetter,
    featuredOnly,
    sortOption,
  ]);

  const pagedReleases = useMemo(() => {
    if (!enableFiltering || isScrollingMode) return renderedReleases;
    const start = (page - 1) * pageSize;
    return renderedReleases.slice(start, start + pageSize);
  }, [enableFiltering, isScrollingMode, renderedReleases, page, pageSize]);

  if (!safeReleases.length) {
    return (
      <div className={`cb-pane p-8 text-center ${className}`}>
        <div className="flex flex-col items-center justify-center gap-3">
          <Music className="h-10 w-10 cb-faint" aria-hidden="true" />
          <h3 className="text-lg font-medium">No releases available</h3>
          <p className="text-sm cb-faint">Releases will appear here once added.</p>
        </div>
      </div>
    );
  }

  const getReleaseKey = (release, index) => {
    if (typeof release._id === 'string' && release._id.length > 0) return release._id;
    if (release.slug) return `slug-${release.slug}`;
    if (release.title) return `title-${release.title}-${index}`;
    return `release-index-${index}`;
  };

  return (
    <div className={isScrollingMode ? '' : 'space-y-6'}>
      {/* Corbel Products-Style 4-Card Summary Strip on /releases */}
      {enableFiltering ? (
        <CorbelSparkKpiStrip
          colsClass="lg:grid-cols-4"
          items={[
            {
              label: 'Catalog Releases',
              value: stats.total,
              format: formatInt,
              subLabel: 'live on 150+ DSPs',
              progress: 100,
              highlight: true,
            },
            {
              label: 'Singles',
              value: stats.singles,
              format: formatInt,
              subLabel: `${stats.total > 0 ? Math.round((stats.singles / stats.total) * 100) : 0}% of catalog`,
              progress: stats.total > 0 ? Math.round((stats.singles / stats.total) * 100) : 0,
            },
            {
              label: 'EPs & Albums',
              value: stats.albumsAndEps,
              format: formatInt,
              subLabel: 'multi-track projects',
              progress: stats.total > 0 ? Math.max(8, Math.round((stats.albumsAndEps / stats.total) * 100)) : 0,
            },
            {
              label: 'Artists Represented',
              value: stats.artistsCount,
              format: formatInt,
              subLabel: 'creators in catalog',
              progress: 90,
            },
          ]}
        />
      ) : null}

      {/* Products-Style Filter & Index Toolbar */}
      {needsClientFilter ? (
        <div className="cb-pane space-y-4 p-4 sm:p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            {enableFiltering ? (
              <div className="flex flex-1 flex-wrap items-center gap-3">
                <div className="relative w-full sm:max-w-xs">
                  <Search className="cb-faint pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2" aria-hidden="true" />
                  <input
                    id="release-search"
                    type="text"
                    aria-label="Search releases"
                    placeholder="Search title or artist..."
                    className="cb-input pl-10"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                <span className="cb-faint text-xs font-medium tabular-nums">
                  {renderedReleases.length} release{renderedReleases.length !== 1 ? 's' : ''}
                </span>
              </div>
            ) : null}

            <div className="flex flex-wrap items-center gap-2.5">
              {enableFiltering ? (
                <select
                  id="filter-artist"
                  aria-label="Filter by artist"
                  className="cb-input w-auto min-w-[155px]"
                  value={selectedArtist}
                  onChange={(e) => setSelectedArtist(e.target.value)}
                >
                  <option value="">All Artists</option>
                  {uniqueArtists.map((artist) => (
                    <option key={artist} value={artist}>
                      {artist}
                    </option>
                  ))}
                </select>
              ) : null}

              {enableSorting ? (
                <select
                  id="sort-releases"
                  aria-label="Sort releases"
                  className="cb-input w-auto min-w-[150px]"
                  value={sortOption}
                  onChange={(e) => setSortOption(e.target.value)}
                >
                  <option value="newest">Latest First</option>
                  <option value="oldest">Oldest First</option>
                  <option value="popularity">Most Popular</option>
                  <option value="titleAsc">Title (A–Z)</option>
                  <option value="titleDesc">Title (Z–A)</option>
                </select>
              ) : null}

              <CorbelSegmented
                small
                layoutId="releases-view-mode"
                label="Display mode"
                value={viewMode}
                onChange={setViewMode}
                items={[
                  { id: 'grid', label: 'Grid' },
                  { id: 'table', label: 'Table' },
                ]}
              />
            </div>
          </div>

          {enableFiltering ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSelectedType('')}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                      selectedType === ''
                        ? 'bg-[var(--cb-pill)] text-[var(--cb-on-pill)]'
                        : 'bg-[var(--cb-well)] cb-muted hover:text-[var(--cb-text)]'
                    }`}
                  >
                    All Types
                  </button>
                  {uniqueTypes.map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setSelectedType(type)}
                      className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                        selectedType === type
                          ? 'bg-[var(--cb-pill)] text-[var(--cb-on-pill)]'
                          : 'bg-[var(--cb-well)] cb-muted hover:text-[var(--cb-text)]'
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>

                <label htmlFor="featured-only-releases" className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold cb-muted">
                  <input
                    id="featured-only-releases"
                    type="checkbox"
                    className="h-4 w-4 rounded accent-[var(--cb-pill)]"
                    checked={featuredOnly}
                    onChange={(e) => setFeaturedOnly(e.target.checked)}
                  />
                  <span>Featured only</span>
                </label>
              </div>

              {/* A–Z Release Title Index */}
              <div className="overflow-x-auto border-t border-[var(--cb-line)] pt-3">
                <div className="flex items-center gap-1" role="group" aria-label="Alphabetical index">
                  <button
                    type="button"
                    onClick={() => setSelectedLetter('ALL')}
                    className={`h-7 shrink-0 rounded-full px-2.5 text-[11px] font-bold transition-colors ${
                      selectedLetter === 'ALL'
                        ? 'bg-[var(--cb-pill)] text-[var(--cb-on-pill)]'
                        : 'cb-muted hover:bg-[var(--cb-well)]'
                    }`}
                  >
                    All
                  </button>
                  {[...ALPHABET, '#'].map((ch) => {
                    const count = letterCounts[ch] || 0;
                    const active = selectedLetter === ch;
                    return (
                      <button
                        key={ch}
                        type="button"
                        disabled={count === 0}
                        onClick={() => setSelectedLetter(ch)}
                        aria-label={`Filter releases starting with ${ch} (${count})`}
                        className={`h-7 w-7 shrink-0 rounded-full text-[11px] font-bold tabular-nums transition-colors ${
                          active
                            ? 'bg-[var(--cb-pill)] text-[var(--cb-on-pill)]'
                            : count > 0
                              ? 'cb-muted hover:bg-[var(--cb-well)] hover:text-[var(--cb-text)]'
                              : 'cursor-not-allowed opacity-25'
                        }`}
                      >
                        {ch}
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          ) : null}
        </div>
      ) : null}

      {/* Table View (directory only) */}
      <div ref={gridTopRef} className={isScrollingMode ? '' : 'scroll-mt-24 space-y-5'}>
      {viewMode === 'table' && enableFiltering ? (
        <div className="cb-pane overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="cb-faint border-b border-[var(--cb-line)] text-left text-xs uppercase tracking-wider">
                  <th className="w-10 px-4 py-3">#</th>
                  <th className="px-4 py-3">Release</th>
                  <th className="hidden px-4 py-3 sm:table-cell">Artist</th>
                  <th className="hidden px-4 py-3 md:table-cell">Type</th>
                  <th className="hidden px-4 py-3 lg:table-cell">Year</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--cb-line)]">
                {pagedReleases.map((rel, idx) => (
                  <tr key={getReleaseKey(rel, idx)} className="cb-row transition-colors">
                    <td className="cb-faint px-4 py-3 tabular-nums">{(page - 1) * pageSize + idx + 1}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-lg bg-[var(--cb-well)]">
                          <Image
                            src={rel.coverImage || '/images/placeholder-cover.jpg'}
                            alt={rel.title || 'Cover'}
                            fill
                            sizes="36px"
                            className="object-cover"
                          />
                        </div>
                        <span className="truncate font-semibold">{rel.title}</span>
                      </div>
                    </td>
                    <td className="cb-muted hidden px-4 py-3 sm:table-cell">
                      {getArtistName(rel)}
                    </td>
                    <td className="hidden px-4 py-3 md:table-cell">
                      <span className="rounded-full bg-[var(--cb-well)] px-2.5 py-0.5 text-xs font-semibold cb-muted">
                        {rel.type || 'Single'}
                      </span>
                    </td>
                    <td className="cb-faint hidden px-4 py-3 tabular-nums lg:table-cell">
                      {rel.releaseDate ? new Date(rel.releaseDate).getFullYear() : '—'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/releases/${rel.slug}`}
                        prefetch={false}
                        className="cb-btn cb-btn-sm h-8 px-3 text-xs"
                      >
                        Details
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!renderedReleases.length ? (
            <p className="cb-muted py-10 text-center text-sm">No releases match these filters.</p>
          ) : null}
        </div>
      ) : (
        <div
          className={
            isScrollingMode
              ? className
              : `grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 ${className}`
          }
        >
          <AnimatePresence mode="popLayout" initial={false}>
            {pagedReleases.length > 0 ? (
              pagedReleases.map((release, index) => {
                const year = release.releaseDate ? new Date(release.releaseDate).getFullYear() : '';
                const pop = Math.max(0, Math.min(100, Number(release.popularity) || 0));
                const cardContent = (
                  <div
                    className={`group relative overflow-hidden rounded-[22px] bg-[var(--cb-glass-2)] shadow-[inset_0_0_0_1px_var(--cb-rim),var(--cb-shadow)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[var(--cb-shadow-lift)] ${
                      isScrollingMode ? 'min-w-[168px] flex-shrink-0 sm:min-w-[205px] md:min-w-[235px]' : 'h-full'
                    }`}
                  >
                    <div className="relative aspect-square overflow-hidden bg-[var(--cb-well)]">
                      <Image
                        src={release.coverImage || '/images/placeholder-cover.jpg'}
                        alt={release.title || 'Release Cover'}
                        fill
                        sizes={
                          isScrollingMode
                            ? '(max-width: 640px) 160px, (max-width: 768px) 200px, 240px'
                            : '(max-width: 640px) 100vw, (max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw'
                        }
                        className="object-cover transition-transform duration-300 group-hover:scale-105"
                      />

                      <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/60 opacity-0 transition-opacity duration-300 group-hover:pointer-events-auto group-hover:opacity-100">
                        <div className="flex flex-col gap-2 sm:flex-row">
                          {release.spotifyUrl && release.spotifyTrackId ? (
                            <a
                              href={`https://open.spotify.com/track/${release.spotifyTrackId}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Spotify — ${release.title || 'release'}`}
                              className="flex items-center justify-center gap-1 rounded-full bg-[#1DB954] px-3 py-2 text-xs font-semibold text-black transition-all active:scale-95 hover:opacity-90 sm:text-sm"
                            >
                              <span>Spotify</span>
                              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                            </a>
                          ) : null}
                          <Link
                            href={`/releases/${release.slug}`}
                            prefetch={false}
                            aria-label={`Details — ${release.title || 'release'}`}
                            className="flex items-center justify-center gap-1 rounded-full bg-white px-3 py-2 text-xs font-semibold text-[#121212] transition-all active:scale-95 hover:opacity-90 sm:text-sm"
                          >
                            <span>Details</span>
                            <Play className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
                        </div>
                      </div>
                    </div>

                    <div className="p-4">
                      <h3 className="truncate text-sm font-semibold sm:text-base">
                        {release.title || 'Untitled Release'}
                      </h3>
                      <p className="cb-muted mt-0.5 truncate text-xs sm:text-sm">
                        {getArtistName(release)}
                      </p>
                      <div className="mt-2.5 flex items-center justify-between gap-2">
                        <span className="rounded-full bg-[var(--cb-well)] px-2.5 py-0.5 text-[11px] font-semibold cb-muted">
                          {release.type || 'Single'}
                        </span>
                        {year ? (
                          <span className="cb-faint text-[11px] font-medium tabular-nums">{year}</span>
                        ) : null}
                      </div>
                      {enableFiltering && pop > 0 ? (
                        <div className="mt-3 space-y-1">
                          <div className="flex justify-between text-[10.5px] cb-faint">
                            <span>Popularity</span>
                            <span className="tabular-nums">{pop}/100</span>
                          </div>
                          <div className="h-1 w-full overflow-hidden rounded-full bg-[var(--cb-well)]">
                            <div
                              className="h-full rounded-full bg-[var(--cb-up)]"
                              style={{ width: `${pop}%` }}
                            />
                          </div>
                        </div>
                      ) : null}
                    </div>
                  </div>
                );

                if (!needsClientFilter) {
                  return (
                    <div
                      key={getReleaseKey(release, index)}
                      className={isScrollingMode ? 'flex-shrink-0' : ''}
                    >
                      {cardContent}
                    </div>
                  );
                }

                return (
                  <motion.div
                    key={getReleaseKey(release, index)}
                    layout={!reduced ? 'position' : false}
                    initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={
                      reduced
                        ? { opacity: 0, transition: REDUCED_FADE }
                        : { opacity: 0, scale: 0.96, transition: FADE }
                    }
                    transition={reduced ? REDUCED_FADE : SPRING_SOFT}
                  >
                    {cardContent}
                  </motion.div>
                );
              })
            ) : (
              <motion.div
                key="empty-releases"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={FADE}
                className="col-span-full cb-pane p-10 text-center"
              >
                <p className="cb-muted text-sm">No releases found matching your criteria.</p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm('');
                    setSelectedArtist('');
                    setSelectedType('');
                    setSelectedLetter('ALL');
                    setFeaturedOnly(false);
                  }}
                  className="cb-btn cb-btn-sm mt-4"
                >
                  Reset Filters
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {enableFiltering && !isScrollingMode ? (
        <GsapPagination
          currentPage={page}
          totalItems={renderedReleases.length}
          pageSize={pageSize}
          onPageChange={setPage}
          pageSizeOptions={[16, 32, 48]}
          onPageSizeChange={setPageSize}
          scrollTargetRef={gridTopRef}
          label="Releases pagination"
        />
      ) : null}
      </div>
    </div>
  );
}
