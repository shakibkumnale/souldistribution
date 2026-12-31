import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/admin-auth';
import { connectToDatabase } from '@/lib/db';
import { revalidateCatalogEvent } from '@/lib/revalidate';
import {
  syncSingleArtistMetadata,
  syncArtistsMetadataBatch,
} from '@/lib/landr-importer';

export const runtime = 'nodejs';
export const maxDuration = 60;

/**
 * POST /api/admin/artists/sync
 * - { artistId, spotifyArtistInput? } -> refresh latest metadata/followers/image for one artist
 * - { limit?, skipIds?, artistIds? } -> 429-safe batch update across all artists
 */
export async function POST(request) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;
  try {
    await connectToDatabase();
    const body = await request.json().catch(() => ({}));

    if (body?.artistId) {
      const result = await syncSingleArtistMetadata({
        artistId: body.artistId,
        spotifyArtistInput: body.spotifyArtistInput || '',
      });
      revalidateCatalogEvent('artist.changed', {
        id: body.artistId,
        slug: result?.artist?.slug,
      });
      const res = NextResponse.json(result);
      res.headers.set('Cache-Control', 'no-store');
      return res;
    }

    const limit = Math.min(30, Math.max(1, parseInt(body?.limit || '15', 10)));
    const skipIds = Array.isArray(body?.skipIds) ? body.skipIds : [];
    const artistIds = Array.isArray(body?.artistIds) ? body.artistIds : null;

    const result = await syncArtistsMetadataBatch({
      artistIds,
      limit,
      skipIds,
      timeBudgetMs: 40000,
    });
    revalidateCatalogEvent('metadata.synced', {});

    const res = NextResponse.json({ success: true, ...result });
    res.headers.set('Cache-Control', 'no-store');
    return res;
  } catch (error) {
    console.error('[admin artists sync POST] Error:', error);
    return NextResponse.json(
      { error: error.message || 'Artist metadata sync failed' },
      { status: 500 }
    );
  }
}
