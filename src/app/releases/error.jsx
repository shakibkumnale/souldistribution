'use client';

import { useEffect } from 'react';
import { ErrorDisplay } from '@/components/ui/ErrorDisplay';
import { reportError } from '@/lib/error-reporter';

export default function ReleasesError({ error, reset }) {
  useEffect(() => {
    reportError(error, { source: 'next-route-error', boundary: 'releases/error' });
  }, [error]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-16">
      <ErrorDisplay
        error={error}
        title="Releases catalog unavailable"
        message="We couldn't load this release right now. Try again shortly."
        onRetry={() => reset()}
        homeHref="/releases"
        homeLabel="All Releases"
      />
    </div>
  );
}
