import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/admin-auth';
import { connectToDatabase } from '@/lib/db';
import { importTrendsReport } from '@/lib/landr-importer';
import ReportUpload from '@/models/ReportUpload';
import {
  MAX_CSV_UPLOAD_BYTES,
  computeBufferChecksum,
  inspectCsvReport,
  validateUploadFile,
} from '@/lib/report-parsers';
import { revalidateCatalogEvent } from '@/lib/revalidate';

export const runtime = 'nodejs';
export const maxDuration = 60;

/**
 * POST /api/analytics/upload
 * Upload and process a LANDR Trends Breakdown CSV → StreamData + auto-create/link Releases & Artists
 * Body (multipart): file (.csv), optional reportDate (YYYY-MM-DD), optional syncSpotify
 */
export async function POST(request) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  let auditDoc = null;
  try {
    await connectToDatabase();

    const data = await request.formData();
    const file = data.get('file');
    const validation = validateUploadFile(file, {
      allowedExtensions: ['.csv'],
      maxBytes: MAX_CSV_UPLOAD_BYTES,
    });
    if (!validation.ok) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const reportDateRaw = data.get('reportDate');
    const syncSpotify = String(data.get('syncSpotify') || 'true') !== 'false';
    const csvText = await file.text();
    const filename = file.name || 'LANDR_TrendsBreakdown.csv';
    const checksumSha256 = computeBufferChecksum(csvText);

    const inspection = inspectCsvReport(csvText);
    if (inspection.kind === 'royalties') {
      return NextResponse.json(
        { error: 'This appears to be a Royalties Detailed CSV. Upload it via the Revenue uploader instead.' },
        { status: 400 }
      );
    }

    const priorExact = await ReportUpload.findOne({
      reportKind: 'trends',
      checksumSha256,
      status: { $in: ['completed', 'completed_with_warnings'] },
    }).lean();

    auditDoc = await ReportUpload.create({
      filename,
      reportKind: 'trends',
      sourceFormat: inspection.format || 'unknown',
      checksumSha256,
      byteSize: Buffer.byteLength(csvText, 'utf8'),
      status: 'processing',
      warnings: [
        ...(inspection.warnings || []),
        ...(priorExact ? [`Duplicate checksum matches earlier upload "${priorExact.filename}".`] : []),
      ],
      uploadedBy: auth.admin?.username || 'admin',
    });

    const result = await importTrendsReport({
      csvText: inspection.canonicalCsvText,
      filename,
      reportDateRaw: reportDateRaw ? String(reportDateRaw) : null,
      syncSpotify,
      timeBudgetMs: 35000,
    });

    await ReportUpload.updateOne(
      { _id: auditDoc._id },
      {
        $set: {
          status: auditDoc.warnings.length > 0 ? 'completed_with_warnings' : 'completed',
          insertedCount: result?.inserted ?? 0,
          updatedCount: result?.updated ?? 0,
          skippedCount: result?.skipped ?? 0,
          warningCount: auditDoc.warnings.length,
          completedAt: new Date(),
        },
      }
    );

    revalidateCatalogEvent('stream-report.published', {});

    return NextResponse.json({
      ...result,
      audit: {
        uploadId: auditDoc._id.toString(),
        format: inspection.format,
        checksumSha256,
        duplicateChecksum: Boolean(priorExact),
      },
    });
  } catch (error) {
    if (auditDoc?._id) {
      await ReportUpload.updateOne(
        { _id: auditDoc._id },
        {
          $set: {
            status: 'failed',
            errorCount: 1,
            errorMessages: [String(error?.message || 'Upload failed').slice(0, 500)],
            completedAt: new Date(),
          },
        }
      ).catch(() => {});
    }
    console.error('[analytics upload] Error processing stream data:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to process stream data' },
      { status: error.message?.includes('Royalties Detailed') ? 400 : 500 }
    );
  }
}
