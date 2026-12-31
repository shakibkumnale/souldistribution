'use client';

import { useEffect } from 'react';
import { FullPageError } from '@/components/ui/ErrorDisplay';
import { reportError } from '@/lib/error-reporter';

export default function AppError({ error, reset }) {
  useEffect(() => {
    reportError(error, { source: 'next-route-error', boundary: 'app/error' });
  }, [error]);

  return (
    <FullPageError
      error={error}
      title="We couldn't load this page"
      onRetry={() => reset()}
      homeHref="/"
      homeLabel="Back to Home"
    />
  );
}
