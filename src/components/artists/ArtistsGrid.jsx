'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowRight, CheckCircle, Grid, List, Search, Sparkles, Users } from 'lucide-react';
import {
  CorbelSegmented,
  formatCompactNumber,
  formatInt,
} from '@/components/corbel/CorbelPrimitives';
import { CorbelSparkKpiStrip } from '@/components/corbel/CorbelAnalyticsComponents';
import { GsapPagination } from '@/components/corbel/GsapMotionKit';
import { FADE, REDUCED_FADE, SPRING_SOFT } from '@/lib/motion';
import ArtistCard from './ArtistCard';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

function getPrimaryGenre(artist) {
  const g =
    (Array.isArray(artist?.genres) && artist.genres[0]) ||
    (Array.isArray(artist?.spotifyData?.genres) && artist.spotifyData.genres[0]) ||
    '';
  return String(g).trim();
}

export default function ArtistsGrid({ artists = [], enableFiltering = false, enableSorting = false }) {
  const reduced = useReducedMotion();
  const [searchTerm, setSearchTerm] = useState('');
  const [sortOption, setSortOption] = useState('nameAsc');
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [selectedGenre, setSelectedGenre] = useState('ALL');
  const [selectedLetter, setSelectedLetter] = useState('ALL');
  const [viewMode, setViewMode] = useState('grid');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);
  const gridTopRef = useRef(null);

  useEffect(() => {
    setPage(1);
  }, [searchTerm, sortOption, featuredOnly, selectedGenre, selectedLetter, pageSize]);

  const safeArtists = Array.isArray(artists) ? artists : [];

  const stats = useMemo(() => {
    const verified = safeArtists.filter((a) => a?.isVerified).length;
    const totalFollowers = safeArtists.reduce(
      (sum, a) => sum + (Number(a?.spotifyData?.followers) || 0),
      0
    );
    const genreSet = new Set();
    safeArtists.forEach((a) => {
      const g = getPrimaryGenre(a);
      if (g) genreSet.add(g.toLowerCase());
    });
    return {
      total: safeArtists.length,
      verified,
      totalFollowers,
      genresCount: genreSet.size,
    };
  }, [safeArtists]);

  const topGenres = useMemo(() => {
    const counts = new Map();
    safeArtists.forEach((a) => {
      const g = getPrimaryGenre(a);
      if (!g) return;
      const key = g.toLowerCase();
      counts.set(key, { label: g, count: (counts.get(key)?.count || 0) + 1 });
    });
    return Array.from(counts.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  }, [safeArtists]);

  const letterCounts = useMemo(() => {
    const map = {};
    safeArtists.forEach((a) => {
      const ch = String(a?.name || '').trim().charAt(0).toUpperCase();
      const key = /^[A-Z]$/.test(ch) ? ch : '#';
      map[key] = (map[key] || 0) + 1;
    });
    return map;
  }, [safeArtists]);

  const spotlightArtist = useMemo(() => {
    if (!safeArtists.length) return null;
    const sorted = [...safeArtists].sort(
      (a, b) => (Number(b?.spotifyData?.followers) || 0) - (Number(a?.spotifyData?.followers) || 0)
    );
    return sorted[0];
  }, [safeArtists]);

  const filteredArtists = useMemo(() => {
    let result = [...safeArtists];

    if (searchTerm.trim()) {
      const q = searchTerm.trim().toLowerCase();
      result = result.filter(
        (artist) =>
          String(artist?.name || '').toLowerCase().includes(q) ||
          getPrimaryGenre(artist).toLowerCase().includes(q)
      );
    }

    if (featuredOnly) {
      result = result.filter((artist) => artist.featured);
    }

    if (selectedGenre !== 'ALL') {
      result = result.filter(
        (artist) => getPrimaryGenre(artist).toLowerCase() === selectedGenre.toLowerCase()
      );
    }

    if (selectedLetter !== 'ALL') {
      result = result.filter((artist) => {
        const ch = String(artist?.name || '').trim().charAt(0).toUpperCase();
        const key = /^[A-Z]$/.test(ch) ? ch : '#';
        return key === selectedLetter;
      });
    }

    switch (sortOption) {
      case 'nameAsc':
        result.sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
        break;
      case 'nameDesc':
        result.sort((a, b) => String(b.name || '').localeCompare(String(a.name || '')));
        break;
      case 'newest':
        result.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
        break;
      case 'popularity':
        result.sort(
          (a, b) => (Number(b.spotifyData?.followers) || 0) - (Number(a.spotifyData?.followers) || 0)
        );
        break;
      default:
        break;
    }

    return result;
  }, [safeArtists, searchTerm, sortOption, featuredOnly, selectedGenre, selectedLetter]);

  const maxFollowers = Math.max(
    1,
    ...safeArtists.map((a) => Number(a?.spotifyData?.followers) || 0)
  );

  const pagedArtists = useMemo(() => {
    if (!enableFiltering) return filteredArtists;
    const start = (page - 1) * pageSize;
    return filteredArtists.slice(start, start + pageSize);
  }, [enableFiltering, filteredArtists, page, pageSize]);

  return (
    <div className="space-y-6">
      {/* Corbel Products-Style 4-Card Summary Strip (only on full directory view) */}
      {enableFiltering ? (
        <CorbelSparkKpiStrip
          colsClass="lg:grid-cols-4"
          items={[
            {
              label: 'Signed Artists',
              value: stats.total,
              format: formatInt,
              subLabel: 'active global roster',
              progress: 100,
              highlight: true,
            },
            {
              label: 'Verified Profiles',
              value: stats.verified,
              format: formatInt,
              subLabel: `${stats.total > 0 ? Math.round((stats.verified / stats.total) * 100) : 0}% of roster`,
              progress: stats.total > 0 ? Math.round((stats.verified / stats.total) * 100) : 0,
            },
            {
              label: 'Combined Followers',
              value: stats.totalFollowers,
              format: formatCompactNumber,
              subLabel: 'tracked Spotify audience',
              progress: 82,
            },
            {
              label: 'Active Genres',
              value: stats.genresCount || 1,
              format: formatInt,
              subLabel: 'distinct catalog styles',
              progress: Math.min(100, Math.round(((stats.genresCount || 1) / 12) * 100)),
            },
          ]}
        />
      ) : null}

      {/* Highlighted Artist Spotlight Card */}
      {enableFiltering && spotlightArtist && !searchTerm && selectedLetter === 'ALL' && selectedGenre === 'ALL' ? (
        <section className="cb-pane grid grid-cols-1 overflow-hidden p-3 sm:grid-cols-12 sm:gap-5 sm:p-4">
          <div className="relative aspect-square overflow-hidden rounded-[18px] bg-[var(--cb-well)] sm:col-span-3 sm:aspect-auto sm:min-h-[180px]">
            <Image
              src={spotlightArtist.image || '/images/placeholder-artist.jpg'}
              alt={spotlightArtist.name}
              fill
              sizes="(max-width: 640px) 100vw, 240px"
              className="object-cover"
            />
          </div>
          <div className="flex flex-col justify-between gap-4 p-3 sm:col-span-9 sm:p-2">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--cb-pill)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--cb-on-pill)]">
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  <span>Roster Highlight</span>
                </span>
                {spotlightArtist.isVerified ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--cb-up-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--cb-up)]">
                    <CheckCircle className="h-3 w-3" aria-hidden="true" />
                    <span>Verified</span>
                  </span>
                ) : null}
                {getPrimaryGenre(spotlightArtist) ? (
                  <span className="rounded-full bg-[var(--cb-well)] px-2.5 py-0.5 text-[11px] font-medium cb-muted capitalize">
                    {getPrimaryGenre(spotlightArtist)}
                  </span>
                ) : null}
              </div>
              <h2 className="text-2xl font-bold tracking-tight">{spotlightArtist.name}</h2>
              <p className="cb-muted line-clamp-2 max-w-2xl text-sm">
                {spotlightArtist.bio ||
                  `Leading artist on Soul Distribution with ${formatCompactNumber(spotlightArtist.spotifyData?.followers || 0)} Spotify followers.`}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--cb-line)] pt-3">
              <div className="flex items-center gap-5 text-xs">
                <div>
                  <span className="cb-faint block">Spotify Followers</span>
                  <b className="text-sm font-bold tabular-nums">
                    {formatInt(spotlightArtist.spotifyData?.followers || 0)}
                  </b>
                </div>
                {spotlightArtist.spotifyData?.popularity ? (
                  <div>
                    <span className="cb-faint block">Popularity Index</span>
                    <b className="text-sm font-bold tabular-nums">
                      {spotlightArtist.spotifyData.popularity} / 100
                    </b>
                  </div>
                ) : null}
              </div>
              <Link
                href={`/artists/${spotlightArtist.slug}`}
                prefetch={false}
                className="cb-btn cb-btn-ink cb-btn-sm"
              >
                <span>View Profile &amp; Timeline</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      ) : null}

      {/* Products-Style Toolbar */}
      {enableFiltering || enableSorting ? (
        <div className="cb-pane space-y-4 p-4 sm:p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            {enableFiltering ? (
              <div className="flex flex-1 flex-wrap items-center gap-3">
                <div className="relative w-full sm:max-w-xs">
                  <Search className="cb-faint pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2" aria-hidden="true" />
                  <input
                    id="artist-search"
                    type="text"
                    aria-label="Search artists"
                    placeholder="Search artist name or genre..."
                    className="cb-input pl-10"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                <span className="cb-faint text-xs font-medium tabular-nums">
                  {filteredArtists.length} artist{filteredArtists.length !== 1 ? 's' : ''}
                </span>
              </div>
            ) : null}

            <div className="flex flex-wrap items-center gap-2.5">
              {enableSorting ? (
                <select
                  id="sort-artists"
                  aria-label="Sort artists"
                  className="cb-input w-auto min-w-[155px]"
                  value={sortOption}
                  onChange={(e) => setSortOption(e.target.value)}
                >
                  <option value="nameAsc">Name (A–Z)</option>
                  <option value="nameDesc">Name (Z–A)</option>
                  <option value="popularity">Most Followers</option>
                  <option value="newest">Newest Added</option>
                </select>
              ) : null}

              <CorbelSegmented
                small
                layoutId="artists-view-mode"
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

          {/* Genre Filter Pills + Featured Toggle */}
          {enableFiltering ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedGenre('ALL')}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                    selectedGenre === 'ALL'
                      ? 'bg-[var(--cb-pill)] text-[var(--cb-on-pill)]'
                      : 'bg-[var(--cb-well)] cb-muted hover:text-[var(--cb-text)]'
                  }`}
                >
                  All
                </button>
                {topGenres.map((g) => (
                  <button
                    key={g.label}
                    type="button"
                    onClick={() => setSelectedGenre(g.label)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold capitalize transition-colors ${
                      selectedGenre.toLowerCase() === g.label.toLowerCase()
                        ? 'bg-[var(--cb-pill)] text-[var(--cb-on-pill)]'
                        : 'bg-[var(--cb-well)] cb-muted hover:text-[var(--cb-text)]'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>

              <label htmlFor="featured-only" className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold cb-muted">
                <input
                  id="featured-only"
                  type="checkbox"
                  className="h-4 w-4 rounded accent-[var(--cb-pill)]"
                  checked={featuredOnly}
                  onChange={(e) => setFeaturedOnly(e.target.checked)}
                />
                <span>Featured only</span>
              </label>
            </div>
          ) : null}

          {/* A–Z Alphabetical Quick-Jump Index */}
          {enableFiltering ? (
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
                      aria-label={`Filter artists starting with ${ch} (${count})`}
                      className={`h-7 w-7 shrink-0 rounded-full text-[11px] font-bold transition-colors tabular-nums ${
                        active
                          ? 'bg-[var(--cb-pill)] text-[var(--cb-on-pill)]'
                          : count > 0
                            ? 'cb-muted hover:bg-[var(--cb-well)] hover:text-[var(--cb-text)]'
                            : 'opacity-25 cursor-not-allowed'
                      }`}
                    >
                      {ch}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Grid OR Table View */}
      <div ref={gridTopRef} className="scroll-mt-24 space-y-5">
      {viewMode === 'table' && enableFiltering ? (
        <div className="cb-pane overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="cb-faint border-b border-[var(--cb-line)] text-left text-xs uppercase tracking-wider">
                  <th className="w-10 px-4 py-3">#</th>
                  <th className="px-4 py-3">Artist</th>
                  <th className="hidden px-4 py-3 sm:table-cell">Genre</th>
                  <th className="px-4 py-3 text-right">Followers</th>
                  <th className="hidden px-4 py-3 md:table-cell">Audience Share</th>
                  <th className="px-4 py-3 text-right">Profile</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--cb-line)]">
                {pagedArtists.map((artist, idx) => {
                  const globalRank = (page - 1) * pageSize + idx + 1;
                  const flw = Number(artist?.spotifyData?.followers) || 0;
                  const barPct = Math.max(flw > 0 ? 4 : 0, Math.round((flw / maxFollowers) * 100));
                  return (
                    <tr key={artist._id || artist.slug || idx} className="cb-row transition-colors">
                      <td className="cb-faint px-4 py-3 tabular-nums">{globalRank}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-xl bg-[var(--cb-well)]">
                            <Image
                              src={artist.image || '/images/placeholder-artist.jpg'}
                              alt={artist.name}
                              fill
                              sizes="36px"
                              className="object-cover"
                            />
                          </div>
                          <span className="flex items-center gap-1.5 font-semibold">
                            <span>{artist.name}</span>
                            {artist.isVerified ? (
                              <CheckCircle className="h-3.5 w-3.5 text-[var(--cb-up)]" aria-hidden="true" />
                            ) : null}
                          </span>
                        </div>
                      </td>
                      <td className="cb-muted hidden px-4 py-3 capitalize sm:table-cell">
                        {getPrimaryGenre(artist) || 'Independent'}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums">
                        {flw > 0 ? formatInt(flw) : '—'}
                      </td>
                      <td className="hidden px-4 py-3 md:table-cell">
                        <div className="h-1.5 w-28 overflow-hidden rounded-full bg-[var(--cb-well)]">
                          <div
                            className="h-full rounded-full bg-[var(--cb-up)]"
                            style={{ width: `${barPct}%` }}
                          />
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          href={`/artists/${artist.slug}`}
                          prefetch={false}
                          className="cb-btn cb-btn-sm h-8 px-3 text-xs"
                        >
                          Open
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {!filteredArtists.length ? (
            <p className="cb-muted py-10 text-center text-sm">No artists match these filters.</p>
          ) : null}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          <AnimatePresence mode="popLayout" initial={false}>
            {pagedArtists.length > 0 ? (
              pagedArtists.map((artist, index) => {
                const key =
                  artist.id ||
                  (typeof artist._id === 'string' && artist._id) ||
                  artist.slug ||
                  `artist-${artist.name}-${index}`;
                return (
                  <motion.div
                    key={key}
                    layout={!reduced && (enableFiltering || enableSorting) ? 'position' : false}
                    initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={reduced ? { opacity: 0, transition: REDUCED_FADE } : { opacity: 0, scale: 0.96, transition: FADE }}
                    transition={reduced ? REDUCED_FADE : SPRING_SOFT}
                  >
                    <ArtistCard artist={artist} />
                  </motion.div>
                );
              })
            ) : (
              <motion.div
                key="empty-artists"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={FADE}
                className="col-span-full cb-pane p-10 text-center"
              >
                <Users className="cb-faint mx-auto mb-2 h-8 w-8" aria-hidden="true" />
                <p className="cb-muted text-sm">No artists found matching your criteria.</p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm('');
                    setSelectedGenre('ALL');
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

      {enableFiltering ? (
        <GsapPagination
          currentPage={page}
          totalItems={filteredArtists.length}
          pageSize={pageSize}
          onPageChange={setPage}
          pageSizeOptions={[12, 24, 48]}
          onPageSizeChange={setPageSize}
          scrollTargetRef={gridTopRef}
          label="Artists pagination"
        />
      ) : null}
      </div>
    </div>
  );
}
