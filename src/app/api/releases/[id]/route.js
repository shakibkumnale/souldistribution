import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/admin-auth';
import { connectToDatabase } from '@/lib/db';
import Release from '@/models/Release';
import mongoose from 'mongoose';
import { PUBLIC_ARTIST_REF_SELECT } from '@/lib/cache-tags';
import { revalidateCatalogEvent } from '@/lib/revalidate';

/**
 * GET /api/releases/[id]
 * Fetch a specific release by ID (public artist ref fields only)
 */
export async function GET(request, { params }) {
  try {
    await connectToDatabase();
    const { id } = await params;
    
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { error: 'Invalid release ID format' },
        { status: 400 }
      );
    }
    
    const release = await Release.findById(id)
      .populate('artists', PUBLIC_ARTIST_REF_SELECT)
      .lean();
    
    if (!release) {
      return NextResponse.json(
        { error: 'Release not found' },
        { status: 404 }
      );
    }
    
    const res = NextResponse.json(release);
    res.headers.set('Cache-Control', 'public, s-maxage=600, stale-while-revalidate=1200');
    return res;
  } catch (error) {
    console.error('Error fetching release:', error);
    return NextResponse.json(
      { error: 'Failed to fetch release' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/releases/[id]
 * Update a specific release
 */
export async function PUT(request, { params }) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;
  try {
    await connectToDatabase();
    const { id } = await params;
    const data = await request.json();
    
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { error: 'Invalid release ID format' },
        { status: 400 }
      );
    }

    const previous = await Release.findById(id).select('slug artists').lean();
    
    // Make sure artists is an array
    if (data.artists && !Array.isArray(data.artists)) {
      data.artists = [data.artists];
    }
    
    const release = await Release.findByIdAndUpdate(
      id,
      { $set: data },
      { new: true, runValidators: true }
    ).populate('artists', PUBLIC_ARTIST_REF_SELECT);
    
    if (!release) {
      return NextResponse.json(
        { error: 'Release not found' },
        { status: 404 }
      );
    }

    const artistIds = [
      ...(previous?.artists || []).map((a) => a.toString()),
      ...(release.artists || []).map((a) => (a._id || a).toString()),
    ];
    revalidateCatalogEvent('release.changed', {
      id: release._id.toString(),
      slug: release.slug,
      previousSlug: previous?.slug,
      artistIds: [...new Set(artistIds)],
      artistSlugs: (release.artists || []).map((a) => a.slug).filter(Boolean),
    });
    
    return NextResponse.json(release);
  } catch (error) {
    console.error('Error updating release:', error);
    
    // Handle duplicate slug error
    if (error.code === 11000 && error.keyPattern?.slug) {
      return NextResponse.json(
        { error: 'A release with this slug already exists' },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { error: 'Failed to update release' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/releases/[id]
 * Delete a specific release
 */
export async function DELETE(request, { params }) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;
  try {
    await connectToDatabase();
    const { id } = await params;
    
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { error: 'Invalid release ID format' },
        { status: 400 }
      );
    }
    
    const release = await Release.findByIdAndDelete(id);
    
    if (!release) {
      return NextResponse.json(
        { error: 'Release not found' },
        { status: 404 }
      );
    }

    revalidateCatalogEvent('release.changed', {
      id: release._id.toString(),
      slug: release.slug,
      artistIds: (release.artists || []).map((a) => a.toString()),
    });
    
    return NextResponse.json({ message: 'Release deleted successfully' });
  } catch (error) {
    console.error('Error deleting release:', error);
    return NextResponse.json(
      { error: 'Failed to delete release' },
      { status: 500 }
    );
  }
} 