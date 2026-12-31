import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/admin-auth';
import { connectToDatabase } from '@/lib/db';
import { importRoyaltiesReport } from '@/lib/landr-importer';
import ReportUpload from '@/models/ReportUpload';
import {
  MAX_CSV_UPLOAD_BYTES,
  computeBufferChecksum,
  extractPeriodBoundsFromCsv,
  inspectCsvReport,
  validateUploadFile,
} from '@/lib/report-parsers';
import { revalidateCatalogEvent } from '@/lib/revalidate';

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function POST(request) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  let auditDoc = null;
  try {
    await connectToDatabase();

    const formData = await request.formData();
    const reportFile = formData.get('file');
    const validation = validateUploadFile(reportFile, {
      allowedExtensions: ['.csv'],
      maxBytes: MAX_CSV_UPLOAD_BYTES,
    });
    if (!validation.ok) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const csvText = await reportFile.text();
    const filename = reportFile.name || 'LANDR_RoyaltiesDetailedReport.csv';
    const replaceOverlappingDates = String(formData.get('replaceOverlappingDates') || '') === 'true';
    const syncSpotify = String(formData.get('syncSpotify') || 'true') !== 'false';
    const checksumSha256 = computeBufferChecksum(csvText);

    // Format detection + column normalization via pluggable adapter layer
    const inspection = inspectCsvReport(csvText);
    if (inspection.kind === 'trends') {
      return NextResponse.json(
        { error: 'This appears to be a Trends Breakdown CSV. Upload it via the Streams uploader instead.' },
        { status: 400 }
      );
    }

    // Duplicate upload detection (skip silently re-adding identical file unless explicitly replacing)
    const priorSameFile = await ReportUpload.findOne({
      reportKind: 'royalties',
      filename,
      status: { $in: ['completed', 'completed_with_warnings'] },
    })
      .sort({ version: -1 })
      .lean();

    const priorExactChecksum = await ReportUpload.findOne({
      reportKind: 'royalties',
      checksumSha256,
      status: { $in: ['completed', 'completed_with_warnings'] },
    }).lean();

    const nextVersion = priorSameFile ? (priorSameFile.version || 1) + 1 : 1;
    const periodBounds = extractPeriodBoundsFromCsv(inspection.canonicalCsvText);

    auditDoc = await ReportUpload.create({
      filename,
      reportKind: 'royalties',
      sourceFormat: inspection.format || 'unknown',
      checksumSha256,
      byteSize: Buffer.byteLength(csvText, 'utf8'),
      version: nextVersion,
      replaceOverlappingDates,
      supersedesId: replaceOverlappingDates && priorSameFile ? priorSameFile._id : null,
      status: 'processing',
      reportingPeriodStart: periodBounds.reportingPeriodStart,
      reportingPeriodEnd: periodBounds.reportingPeriodEnd,
      currency: inspection.currency || 'USD',
      rowCount: periodBounds.rowCount,
      warnings: [
        ...(inspection.warnings || []),
        ...(priorExactChecksum ? [`Duplicate checksum matches earlier upload "${priorExactChecksum.filename}" (idempotency enforced via rowHash).`] : []),
      ],
      uploadedBy: auth.admin?.username || 'admin',
    });

    const result = await importRoyaltiesReport({
      csvText: inspection.canonicalCsvText,
      filename,
      replaceOverlappingDates,
      syncSpotify,
      timeBudgetMs: 35000,
    });

    if (replaceOverlappingDates && priorSameFile) {
      await ReportUpload.updateOne(
        { _id: priorSameFile._id },
        { $set: { status: 'superseded' } }
      );
    }

    const warningList = [
      ...(auditDoc.warnings || []),
      ...(Array.isArray(result?.warnings) ? result.warnings : []),
    ];
    await ReportUpload.updateOne(
      { _id: auditDoc._id },
      {
        $set: {
          status: warningList.length > 0 ? 'completed_with_warnings' : 'completed',
          insertedCount: result?.inserted ?? result?.revenueInserted ?? 0,
          updatedCount: result?.updated ?? result?.revenueUpdated ?? 0,
          skippedCount: result?.skipped ?? result?.duplicatesSkipped ?? 0,
          unmatchedCount: result?.pending ?? result?.unmatched ?? 0,
          warningCount: warningList.length,
          warnings: warningList.slice(0, 50),
          completedAt: new Date(),
        },
      }
    );

    revalidateCatalogEvent('revenue-report.published', { reportFile: filename });

    return NextResponse.json({
      ...result,
      audit: {
        uploadId: auditDoc._id.toString(),
        format: inspection.format,
        version: nextVersion,
        checksumSha256,
        duplicateChecksum: Boolean(priorExactChecksum),
        reportingPeriodStart: periodBounds.reportingPeriodStart,
        reportingPeriodEnd: periodBounds.reportingPeriodEnd,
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
    console.error('[revenue upload] Error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to process revenue report' },
      { status: error.message?.includes('Trends Breakdown') ? 400 : 500 }
    );
  }
}
