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

  return <AnalyticsClient initialData={initialData} />;
}
