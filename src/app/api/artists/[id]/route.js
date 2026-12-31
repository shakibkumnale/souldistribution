import { NextResponse } from 'next/server';
import { getAdminSessionFromCookies, requireAdminApi } from '@/lib/admin-auth';
import { connectToDatabase } from '@/lib/db';
import Artist from '@/models/Artist';
import { PUBLIC_ARTIST_SELECT } from '@/lib/cache-tags';
import { revalidateCatalogEvent } from '@/lib/revalidate';

// Cache individual artist data for 10 minutes
export const revalidate = 600;

// Delete artist
export async function DELETE(request, { params }) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;
  try {
    await connectToDatabase();
    const { id } = await params;
    
    const artist = await Artist.findByIdAndDelete(id);
    
    if (!artist) {
      return NextResponse.json(
        { error: 'Artist not found' },
        { status: 404 }
      );
    }
    revalidateCatalogEvent('artist.changed', {
      id: artist._id.toString(),
      slug: artist.slug,
    });
    
    // Set no-cache headers for mutations
    const response = NextResponse.json({ success: true });
    response.headers.set('Cache-Control', 'no-store');
    
    return response;
  } catch (error) {
    console.error('Error deleting artist:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}

// Update artist
export async function PUT(request, { params }) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;
  try {
    await connectToDatabase();
    const { id } = await params;
    const data = await request.json();
    const previous = await Artist.findById(id).select('slug').lean();
    
    // Ensure each plan has a price if not already set
    if (data.plans) {
      data.plans = data.plans.map(plan => {
        if (!plan.price) {
          return {
            ...plan,
            price: getPlanPrice(plan.type)
          };
        }
        return plan;
      });
    }
    
    const artist = await Artist.findByIdAndUpdate(
      id,
      { $set: data },
      { new: true, runValidators: true }
    );
    
    if (!artist) {
      return NextResponse.json(
        { error: 'Artist not found' },
        { status: 404 }
      );
    }
    revalidateCatalogEvent('artist.changed', {
      id: artist._id.toString(),
      slug: artist.slug,
      previousSlug: previous?.slug,
    });
    
    // Set cache control headers to no-store for mutations
    const response = NextResponse.json(artist);
    response.headers.set('Cache-Control', 'no-store');
    
    return response;
  } catch (error) {
    console.error('Error updating artist:', error);
    
    if (error.name === 'ValidationError') {
      const errors = Object.keys(error.errors).reduce((acc, key) => {
        acc[key] = error.errors[key].message;
        return acc;
      }, {});
      
      return NextResponse.json(
        { error: 'Validation Error', details: errors },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}

// Get artist by ID (public reads exclude plans/paymentHistory; admins receive full document)
export async function GET(request, { params }) {
  try {
    await connectToDatabase();
    const session = await getAdminSessionFromCookies().catch(() => ({ valid: false }));
    const isAdmin = Boolean(session?.valid);
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const fresh = searchParams.get('fresh') === 'true';

    const query = Artist.findById(id);
    if (!isAdmin) {
      query.select(PUBLIC_ARTIST_SELECT);
    }
    const artist = await query.lean();
    
    if (!artist) {
      return NextResponse.json(
        { error: 'Artist not found' },
        { status: 404 }
      );
    }
    
    const response = NextResponse.json(artist);
    response.headers.set(
      'Cache-Control',
      isAdmin || fresh ? 'no-store, max-age=0' : 'public, s-maxage=600, stale-while-revalidate=1200'
    );
    
    return response;
  } catch (error) {
    console.error('Error fetching artist:', error);
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 }
    );
  }
}

// Helper function to get plan amount
function getPlanPrice(planType) {
  switch (planType) {
    case 'basic': return 9.99;
    case 'pro': return 19.99;
    case 'premium': return 29.99;
    case 'aoc': return 39.99;
    default: return 0;
  }
} 