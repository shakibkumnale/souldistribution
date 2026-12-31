'use client';

import { useEffect } from 'react';
import { ErrorDisplay } from '@/components/ui/ErrorDisplay';
import { reportError } from '@/lib/error-reporter';

export default function ArtistsError({ error, reset }) {
  useEffect(() => {
    reportError(error, { source: 'next-route-error', boundary: 'artists/error' });
  }, [error]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-16">
      <ErrorDisplay
        error={error}
        title="Artists catalog unavailable"
        message="We couldn't load this artist page right now. Try again shortly."
        onRetry={() => reset()}
        homeHref="/artists"
        homeLabel="All Artists"
      />
    </div>
  );
}
