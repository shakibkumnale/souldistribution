'use client';

import { useEffect } from 'react';
import { ErrorDisplay } from '@/components/ui/ErrorDisplay';
import { reportError } from '@/lib/error-reporter';

export default function AnalyticsError({ error, reset }) {
  useEffect(() => {
    reportError(error, { source: 'next-route-error', boundary: 'analytics/error' });
  }, [error]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-16">
      <ErrorDisplay
        error={error}
        title="Analytics temporarily unavailable"
        message="We couldn't render these metrics right now. Please try again."
        onRetry={() => reset()}
        homeHref="/"
        homeLabel="Back to Home"
      />
    </div>
  );
}
