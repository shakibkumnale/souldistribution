import AnalyticsClient from './AnalyticsClient';
import { getCachedPublicStreamAnalytics } from '@/lib/public-queries';

// Static-first ISR backed by event-driven cache invalidation (`monthly-analytics`, `catalog`)
export const revalidate = 3600;

export default async function AnalyticsPage() {
  let initialData = null;
  try {
    initialData = await getCachedPublicStreamAnalytics();
  } catch (error) {
    console.error('[analytics page] SSR prefetch failed:', error?.message);
  }

  const analyticsJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        name: 'Stream Analytics | Soul Distribution',
        url: 'https://souldistribution.in/analytics',
        description:
          'Public catalog streaming telemetry showing tracked streams, release cadence, and artist reach across Soul Distribution.',
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://souldistribution.in' },
          { '@type': 'ListItem', position: 2, name: 'Stream Analytics', item: 'https://souldistribution.in/analytics' },
        ],
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(analyticsJsonLd) }}
      />
      <AnalyticsClient initialData={initialData} />
    </>
  );
}
