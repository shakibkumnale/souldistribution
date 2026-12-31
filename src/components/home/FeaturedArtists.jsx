'use client';

import { useState, useRef, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ChevronLeft, ChevronRight, Music, Users } from 'lucide-react';
import {
  CorbelPillTabs,
  CorbelTiltSurface,
} from '@/components/corbel/CorbelPrimitives';
import { GsapVelocitySlider } from '@/components/corbel/GsapMotionKit';
import { FADE, REDUCED_FADE, SPRING_SOFT } from '@/lib/motion';

const FILTER_ITEMS = [
  { id: 'all', label: 'All' },
  { id: 'top', label: 'Top' },
  { id: 'new', label: 'New' },
];

export default function FeaturedArtists({ artists = [] }) {
  const reduced = useReducedMotion();
  const scrollRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);
  const [filter, setFilter] = useState('all');

  const filteredArtists = () => {
    switch (filter) {
      case 'top':
        return [...artists]
          .sort((a, b) => (b.spotifyData?.followers || 0) - (a.spotifyData?.followers || 0))
          .slice(0, 5);
      case 'new':
        return [...artists]
          .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
          .slice(0, 5);
      default:
        return artists;
    }
  };

  const handleScrollState = useCallback(({ canLeft, canRight }) => {
    setCanScrollLeft(canLeft);
    setCanScrollRight(canRight);
  }, []);

  const scroll = (direction) => {
    if (scrollRef.current) {
      const { clientWidth } = scrollRef.current;
      const scrollAmount = direction === 'left' ? -clientWidth / 1.5 : clientWidth / 1.5;
      scrollRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  const formatFollowers = (count) => {
    if (!count) return '0';
    if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M`;
    if (count >= 1000) return `${(count / 1000).toFixed(1)}K`;
    return count.toString();
  };

  const getPrimaryGenre = (genres) => {
    if (!genres || genres.length === 0) return 'Artist';
    return genres[0].charAt(0).toUpperCase() + genres[0].slice(1);
  };

  return (
    <div className="w-full">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <span className="cb-faint text-xs font-semibold uppercase tracking-wider block">
            Roster Spotlight
          </span>
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight mt-0.5">
            Featured Artists
          </h2>
        </div>

        <div className="flex items-center justify-between w-full sm:w-auto gap-3">
          <CorbelPillTabs
            size="sm"
            variant="ink"
            layoutId="featured-artists-filter"
            items={FILTER_ITEMS}
            value={filter}
            onSelect={setFilter}
            label="Filter featured artists"
          />

          <div className="flex space-x-2">
            <button
              type="button"
              onClick={() => scroll('left')}
              disabled={!canScrollLeft}
              className={`min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center transition-all active:scale-90 ${
                canScrollLeft
                  ? 'bg-[var(--cb-pill)] text-[var(--cb-on-pill)]'
                  : 'bg-[var(--cb-well)] cb-faint cursor-not-allowed'
              }`}
              aria-label="Scroll artists left"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => scroll('right')}
              disabled={!canScrollRight}
              className={`min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center transition-all active:scale-90 ${
                canScrollRight
                  ? 'bg-[var(--cb-pill)] text-[var(--cb-on-pill)]'
                  : 'bg-[var(--cb-well)] cb-faint cursor-not-allowed'
              }`}
              aria-label="Scroll artists right"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      <GsapVelocitySlider
        scrollRef={scrollRef}
        onScrollState={handleScrollState}
        trackClassName="flex space-x-4 sm:space-x-5 pb-3 min-w-max"
        maxTilt={5.5}
      >
        <AnimatePresence mode="popLayout" initial={false}>
          {filteredArtists().map((artist, index) => {
            const artistKey =
              typeof artist._id === 'string' && artist._id
                ? artist._id
                : artist.slug || `artist-${index}`;
            return (
              <motion.div
                key={artistKey}
                layout={!reduced ? 'position' : false}
                initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={reduced ? { opacity: 0, transition: REDUCED_FADE } : { opacity: 0, scale: 0.95, transition: FADE }}
                transition={reduced ? REDUCED_FADE : SPRING_SOFT}
              >
                <CorbelTiltSurface maxTilt={4.5}>
                  <Link
                    href={`/artists/${artist.slug}`}
                    prefetch={false}
                    className="block group relative"
                  >
                    <div className="w-40 sm:w-48 md:w-52 rounded-[18px] overflow-hidden bg-[var(--cb-glass-2)] shadow-[inset_0_0_0_1px_var(--cb-line)] transition-shadow duration-200 hover:shadow-[var(--cb-shadow-lift)]">
                      <div className="relative w-full h-40 sm:h-48 md:h-52 overflow-hidden bg-[var(--cb-well)]">
                        <Image
                          src={artist.image || artist.spotifyData?.images?.[0]?.url || '/images/placeholder-cover.jpg'}
                          alt={artist.name}
                          fill
                          sizes="(max-width: 640px) 160px, (max-width: 768px) 192px, 208px"
                          className="object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />

                        <div className="absolute bottom-0 left-0 right-0 p-2.5 flex justify-between items-center gap-1.5">
                          {artist.spotifyData?.followers ? (
                            <div className="flex items-center text-[11px] font-semibold text-white bg-black/55 backdrop-blur-sm px-2 py-0.5 rounded-full">
                              <Users className="h-3 w-3 mr-1" aria-hidden="true" />
                              <span>{formatFollowers(artist.spotifyData.followers)}</span>
                            </div>
                          ) : null}

                          {artist.spotifyData?.genres?.length ? (
                            <div className="flex items-center text-[11px] font-medium text-white bg-black/55 backdrop-blur-sm px-2 py-0.5 rounded-full truncate max-w-[96px]">
                              <Music className="h-3 w-3 mr-1 flex-shrink-0" aria-hidden="true" />
                              <span className="truncate">{getPrimaryGenre(artist.spotifyData.genres)}</span>
                            </div>
                          ) : null}
                        </div>
                      </div>

                      <div className="p-3.5">
                        <h3 className="text-sm sm:text-base font-semibold truncate">{artist.name}</h3>
                        <div className="flex items-center justify-between mt-1">
                          <p className="text-xs cb-faint">
                            {artist.releases?.length
                              ? `${artist.releases.length} Release${artist.releases.length !== 1 ? 's' : ''}`
                              : 'Artist Profile'}
                          </p>
                          <span className="text-xs font-semibold cb-muted group-hover:text-[var(--cb-text)] transition-colors">
                            View →
                          </span>
                        </div>
                      </div>
                    </div>
                  </Link>
                </CorbelTiltSurface>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </GsapVelocitySlider>

      <div className="text-center mt-6">
        <Link href="/artists" prefetch={false} className="cb-btn cb-btn-ink">
          <span>View All Artists</span>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
