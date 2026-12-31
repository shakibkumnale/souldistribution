'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { GsapVelocitySlider } from '@/components/corbel/GsapMotionKit';
import SpotifyPlayer from '@/components/spotify/SpotifyPlayer';

const PLAYLISTS = [
  { name: 'Hip Hop Hits', uri: 'spotify:playlist:4em3bjfD0NUHdQ8dOQksb2' },
  { name: 'Fresh Finds', uri: 'spotify:playlist:489gNtWbMEtVZh42u8N1bZ' },
  { name: 'Soul Vibes', uri: 'spotify:playlist:6GLqINUW7l9wPm2X2G2XgI' },
];

export default function TrendingPlaylistsSlider() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);
  const scrollRef = useRef(null);
  const rafRef = useRef(0);

  const checkScroll = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      const el = scrollRef.current;
      if (!el) return;
      const { scrollLeft, scrollWidth, clientWidth } = el;
      setCanScrollLeft(scrollLeft > 0);
      setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 10);
      if (clientWidth > 0) {
        const idx = Math.round(scrollLeft / clientWidth);
        if (idx >= 0 && idx < PLAYLISTS.length) {
          setCurrentIndex(idx);
        }
      }
    });
  }, []);

  useEffect(() => {
    const scrollEl = scrollRef.current;
    if (scrollEl) {
      scrollEl.addEventListener('scroll', checkScroll, { passive: true });
    }
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (scrollEl) scrollEl.removeEventListener('scroll', checkScroll);
    };
  }, [checkScroll]);

  const scroll = (direction) => {
    if (scrollRef.current) {
      const { clientWidth } = scrollRef.current;
      const scrollAmount = direction === 'left' ? -clientWidth : clientWidth;
      scrollRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  return (
    <div className="w-full">
      <div className="flex justify-between items-center mb-6">
        <div>
          <span className="cb-faint text-xs font-semibold uppercase tracking-wider block">
            Curated Lists
          </span>
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight mt-0.5">
            Trending Playlists
          </h2>
        </div>

        <div className="flex lg:hidden space-x-2">
          <button
            type="button"
            onClick={() => scroll('left')}
            disabled={!canScrollLeft}
            className={`min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center ${
              canScrollLeft ? 'bg-[var(--cb-pill)] text-[var(--cb-on-pill)]' : 'bg-[var(--cb-well)] cb-faint cursor-not-allowed'
            }`}
            aria-label="Previous playlist"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => scroll('right')}
            disabled={!canScrollRight}
            className={`min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center ${
              canScrollRight ? 'bg-[var(--cb-pill)] text-[var(--cb-on-pill)]' : 'bg-[var(--cb-well)] cb-faint cursor-not-allowed'
            }`}
            aria-label="Next playlist"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="lg:hidden">
        <GsapVelocitySlider
          scrollRef={scrollRef}
          onScrollState={({ canLeft, canRight, progress }) => {
            setCanScrollLeft(canLeft);
            setCanScrollRight(canRight);
            const idx = Math.round(progress * (PLAYLISTS.length - 1));
            if (idx >= 0 && idx < PLAYLISTS.length) setCurrentIndex(idx);
          }}
          trackClassName="flex gap-4 w-max snap-x snap-mandatory pb-1"
          maxTilt={4.5}
        >
          {PLAYLISTS.map((playlist, index) => (
            <div
              key={`playlist-m-${index}`}
              className="w-[280px] sm:w-[340px] flex-shrink-0 snap-center"
            >
              <SpotifyPlayer
                spotifyUri={playlist.uri}
                title={playlist.name}
                subtitle="Curated Spotify Playlist"
                height={360}
              />
            </div>
          ))}
        </GsapVelocitySlider>
      </div>

      <div className="hidden lg:grid lg:grid-cols-3 gap-5 w-full">
        {PLAYLISTS.map((playlist, index) => (
          <div key={`playlist-d-${index}`} className="w-full">
            <SpotifyPlayer
              spotifyUri={playlist.uri}
              title={playlist.name}
              subtitle="Curated Spotify Playlist"
              height={360}
            />
          </div>
        ))}
      </div>

      <div className="flex lg:hidden justify-center mt-4 gap-2">
        {PLAYLISTS.map((playlist, index) => (
          <button
            type="button"
            key={`dot-${index}`}
            onClick={() => {
              if (scrollRef.current) {
                const { clientWidth } = scrollRef.current;
                scrollRef.current.scrollTo({ left: clientWidth * index, behavior: 'smooth' });
              }
            }}
            className="w-7 h-7 flex items-center justify-center rounded-full"
            aria-label={`Go to playlist ${index + 1}: ${playlist.name}`}
          >
            <span
              className={`w-2.5 h-2.5 rounded-full transition-colors ${
                currentIndex === index ? 'bg-[var(--cb-pill)]' : 'bg-[var(--cb-line-2)]'
              }`}
            />
          </button>
        ))}
      </div>
    </div>
  );
}
