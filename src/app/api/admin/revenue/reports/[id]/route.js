import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/admin-auth';
import { connectToDatabase } from '@/lib/db';
import RevenueData from '@/models/RevenueData';
import { revalidateCatalogEvent } from '@/lib/revalidate';

function csvEscape(val) {
  const raw = val === null || val === undefined ? '' : String(val);
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (safe.includes(',') || safe.includes('"') || safe.includes('\n')) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export async function GET(request, { params }) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;
  try {
    await connectToDatabase();
    const { id } = await params;
    const reportFile = decodeURIComponent(id);

    const rows = await RevenueData.find({ reportFile }).lean();
    if (!rows.length) {
      return NextResponse.json({ error: 'Report not found' }, { status: 404 });
    }

    const headers = [
      'Payment Date',
      'Start of reporting period',
      'End of reporting period',
      'Store',
      'Store service',
      'Country of sale or stream',
      'Album',
      'UPC',
      'Track',
      'ISRC',
      'Primary artist(s)',
      'Featured artist(s)',
      'Quantity of sales or streams',
      'Gross earnings (USD)',
      'Net earnings (USD)',
      'Share %',
    ];

    const lines = [headers.join(',')];
    for (const r of rows) {
      lines.push([
        r.paymentDate ? new Date(r.paymentDate).toISOString().slice(0, 10) : '',
        r.reportingPeriodStart ? new Date(r.reportingPeriodStart).toISOString().slice(0, 10) : '',
        r.reportingPeriodEnd ? new Date(r.reportingPeriodEnd).toISOString().slice(0, 10) : '',
        r.store || '',
        r.storeService || '',
        r.country || '',
        r.album || '',
        r.upc || '',
        r.track || '',
        r.isrc || '',
        r.primaryArtist || '',
        r.featuredArtist || '',
        r.quantity ?? 0,
        r.grossEarnings ?? 0,
        r.netEarnings ?? 0,
        r.sharePercentage ?? 100,
      ].map(csvEscape).join(','));
    }

    return new NextResponse(lines.join('\n'), {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${reportFile.replace(/[^a-zA-Z0-9._-]/g, '_')}"`,
      },
    });
  } catch (error) {
    console.error('Error exporting revenue report:', error);
    return NextResponse.json(
      { error: 'Failed to export revenue report', message: error.message },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;
  try {
    await connectToDatabase();
    const { id } = await params;
    const reportFile = decodeURIComponent(id);

    const result = await RevenueData.deleteMany({ reportFile });
    if (!result.deletedCount) {
      return NextResponse.json({ error: 'Report not found' }, { status: 404 });
    }

    revalidateCatalogEvent('revenue-report.deleted', { reportFile });

    return NextResponse.json({
      success: true,
      message: `Successfully deleted ${result.deletedCount} entries`,
      deletedCount: result.deletedCount,
    });
  } catch (error) {
    console.error('Error deleting revenue report:', error);
    return NextResponse.json(
      { error: 'Failed to delete revenue report', message: error.message },
      { status: 500 }
    );
  }
}
