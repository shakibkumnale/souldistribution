import { NextResponse } from 'next/server';
import {
  getCachedPublicStreamAnalytics,
  queryStreamAnalytics,
} from '@/lib/public-queries';

/**
 * GET /api/analytics
 * Public aggregate streaming telemetry (no private revenue/financial data).
 * Uses tag-cached snapshot when unfiltered (`monthly-analytics`, `catalog`).
 */
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const release = searchParams.get('release') || '';
    const artist = searchParams.get('artist') || '';
    const from = searchParams.get('from') || '';
    const to = searchParams.get('to') || '';
    const limit = Math.min(2000, Math.max(1, parseInt(searchParams.get('limit') || '1000', 10) || 1000));
    const fresh = searchParams.get('fresh') === 'true';
    const includeArtists = searchParams.get('includeArtists') !== '0';

    const canUseCache = !fresh && !release && !artist && !from && !to && limit === 1000 && includeArtists;
    const payload = canUseCache
      ? await getCachedPublicStreamAnalytics()
      : await queryStreamAnalytics({ release, artist, from, to, limit, includeArtists });

    const res = NextResponse.json(payload);
    res.headers.set(
      'Cache-Control',
      canUseCache
        ? 'public, s-maxage=1800, stale-while-revalidate=3600'
        : 'public, s-maxage=300, stale-while-revalidate=900'
    );
    return res;
  } catch (error) {
    console.error('Error fetching analytics:', error);
    return NextResponse.json(
      { error: 'Failed to fetch analytics data' },
      { status: 500 }
    );
  }
}
