import { NextResponse } from 'next/server';
import { getAdminSessionFromCookies } from '@/lib/admin-auth';
import connectToDatabase from '@/lib/db';
import Artist from '@/models/Artist';
import { PUBLIC_ARTIST_SELECT } from '@/lib/cache-tags';

export async function GET(request, { params }) {
  try {
    await connectToDatabase();
    const session = await getAdminSessionFromCookies().catch(() => ({ valid: false }));
    const isAdmin = Boolean(session?.valid);
    const { slug } = await params;
    
    const query = Artist.findOne({ slug });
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
    
    const res = NextResponse.json(artist);
    res.headers.set(
      'Cache-Control',
      isAdmin ? 'no-store, max-age=0' : 'public, s-maxage=600, stale-while-revalidate=1200'
    );
    return res;
  } catch (error) {
    console.error('Error fetching artist by slug:', error);
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 }
    );
  }
} 