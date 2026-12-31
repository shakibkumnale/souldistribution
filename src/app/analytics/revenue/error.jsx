'use client';

import { useEffect } from 'react';
import { ErrorDisplay } from '@/components/ui/ErrorDisplay';
import { reportError } from '@/lib/error-reporter';

export default function RevenueAnalyticsError({ error, reset }) {
  useEffect(() => {
    reportError(error, { source: 'next-route-error', boundary: 'analytics/revenue/error' });
  }, [error]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-16">
      <ErrorDisplay
        error={error}
        title="Revenue breakdown unavailable"
        message="We couldn't load the revenue analytics view. Try again or return to Analytics."
        onRetry={() => reset()}
        homeHref="/analytics"
        homeLabel="Back to Analytics"
      />
    </div>
  );
}
