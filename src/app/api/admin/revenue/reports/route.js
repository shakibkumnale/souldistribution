import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/admin-auth';
import { connectToDatabase } from '@/lib/db';
import RevenueData from '@/models/RevenueData';
import ReportUpload from '@/models/ReportUpload';

export async function GET(request) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;
  try {
    await connectToDatabase();
    
    const [reports, uploadHistory] = await Promise.all([
      RevenueData.aggregate([
        { 
          $group: {
            _id: '$reportFile',
            filename: { $first: '$reportFile' },
            uploadDate: { $max: '$uploadDate' },
            reportingPeriodStart: { $min: '$reportingPeriodStart' },
            reportingPeriodEnd: { $max: '$reportingPeriodEnd' },
            entriesCount: { $sum: 1 },
            totalNetEarnings: { $sum: '$netEarnings' },
            totalGrossEarnings: { $sum: '$grossEarnings' },
            totalQuantity: { $sum: '$quantity' }
          }
        },
        { $sort: { uploadDate: -1 } }
      ]),
      ReportUpload.find({})
        .sort({ uploadedAt: -1 })
        .limit(50)
        .lean(),
    ]);
    
    const res = NextResponse.json({ reports, uploadHistory });
    res.headers.set('Cache-Control', 'no-store');
    return res;
  } catch (error) {
    console.error('Error fetching revenue reports:', error);
    return NextResponse.json(
      { error: 'Failed to fetch revenue reports' },
      { status: 500 }
    );
  }
}