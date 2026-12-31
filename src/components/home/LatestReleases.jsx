'use client';

import { useState, useRef, useCallback } from 'react';
import Link from 'next/link';
import { ChevronRight, Music, ChevronLeft } from 'lucide-react';
import { GsapVelocitySlider } from '@/components/corbel/GsapMotionKit';
import ReleasesGrid from '@/components/releases/ReleasesGrid';

export default function LatestReleases({ releases = [] }) {
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);
  const scrollRef = useRef(null);

  const handleScrollState = useCallback(({ canLeft, canRight }) => {
    setCanScrollLeft(canLeft);
    setCanScrollRight(canRight);
  }, []);

  const scroll = (direction) => {
    if (scrollRef.current) {
      const { clientWidth } = scrollRef.current;
      const scrollAmount = direction === 'left' ? -clientWidth / 2 : clientWidth / 2;
      scrollRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  return (
    <div className="w-full">
      <div className="flex justify-between items-center mb-6">
        <div>
          <span className="cb-faint text-xs font-semibold uppercase tracking-wider block">
            Fresh Catalog
          </span>
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight mt-0.5">
            Latest Releases
          </h2>
        </div>

        {releases.length > 0 ? (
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
              aria-label="Scroll releases left"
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
              aria-label="Scroll releases right"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ) : null}
      </div>

      {releases.length > 0 ? (
        <GsapVelocitySlider
          scrollRef={scrollRef}
          onScrollState={handleScrollState}
          className="pb-3"
          trackClassName="min-w-max"
          maxTilt={5.5}
        >
          <ReleasesGrid releases={releases} className="flex space-x-4 sm:space-x-5" />
        </GsapVelocitySlider>
      ) : (
        <div className="flex flex-col items-center justify-center w-full min-h-[260px] rounded-[18px] bg-[var(--cb-well)]">
          <Music className="h-12 w-12 cb-faint mb-3" aria-hidden="true" />
          <p className="cb-muted">No featured releases yet</p>
        </div>
      )}

      <div className="text-center mt-6">
        <Link href="/releases" prefetch={false} className="cb-btn cb-btn-ink">
          <span>View All Releases</span>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
