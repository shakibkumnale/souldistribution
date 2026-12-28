import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/db';
import { importRoyaltiesReport } from '@/lib/landr-importer';

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function POST(request) {
  try {
    await connectToDatabase();

    const formData = await request.formData();
    const reportFile = formData.get('file');

    if (!reportFile) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    const csvText = await reportFile.text();
    const filename = reportFile.name || 'LANDR_RoyaltiesDetailedReport.csv';
    const replaceOverlappingDates = String(formData.get('replaceOverlappingDates') || '') === 'true';
    const syncSpotify = String(formData.get('syncSpotify') || 'true') !== 'false';

    const result = await importRoyaltiesReport({
      csvText,
      filename,
      replaceOverlappingDates,
      syncSpotify,
      timeBudgetMs: 35000,
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error('[revenue upload] Error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to process revenue report', message: error.message },
      { status: error.message?.includes('Trends Breakdown') ? 400 : 500 }
    );
  }
}
