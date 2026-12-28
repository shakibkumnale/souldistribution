import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/db';
import { importTrendsReport } from '@/lib/landr-importer';

export const runtime = 'nodejs';
export const maxDuration = 60;

/**
 * POST /api/analytics/upload
 * Upload and process a LANDR Trends Breakdown CSV → StreamData + auto-create/link Releases & Artists
 * Body (multipart): file (.csv), optional reportDate (YYYY-MM-DD), optional syncSpotify
 */
export async function POST(request) {
  try {
    await connectToDatabase();

    const data = await request.formData();
    const file = data.get('file');

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    const reportDateRaw = data.get('reportDate');
    const syncSpotify = String(data.get('syncSpotify') || 'true') !== 'false';
    const csvText = await file.text();

    const result = await importTrendsReport({
      csvText,
      filename: file.name || 'LANDR_TrendsBreakdown.csv',
      reportDateRaw: reportDateRaw ? String(reportDateRaw) : null,
      syncSpotify,
      timeBudgetMs: 35000,
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error('[analytics upload] Error processing stream data:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to process stream data', message: error.message },
      { status: error.message?.includes('Royalties Detailed') ? 400 : 500 }
    );
  }
}
