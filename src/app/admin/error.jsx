'use client';

import { useEffect } from 'react';
import { ErrorDisplay } from '@/components/ui/ErrorDisplay';
import { reportError } from '@/lib/error-reporter';

export default function AdminError({ error, reset }) {
  useEffect(() => {
    reportError(error, { source: 'next-route-error', boundary: 'admin/error' });
  }, [error]);

  return (
    <div className="px-4 py-12 sm:px-6">
      <ErrorDisplay
        error={error}
        title="Admin view interrupted"
        message="This admin screen ran into an issue. Your navigation and saved data are intact."
        onRetry={() => reset()}
        homeHref="/admin"
        homeLabel="Admin Overview"
      />
    </div>
  );
}
