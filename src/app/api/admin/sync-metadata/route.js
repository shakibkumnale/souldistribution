import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/admin-auth';
import { connectToDatabase } from '@/lib/db';
import Pending from '@/models/Pending';
import Release from '@/models/Release';
import Artist from '@/models/Artist';
import {
  ACTIVE_PENDING_STATUS,
  syncPendingMetadataBatch,
  resolvePendingItemManually,
} from '@/lib/landr-importer';
import { revalidateCatalogEvent } from '@/lib/revalidate';

export const runtime = 'nodejs';
export const maxDuration = 60;

/**
 * GET /api/admin/sync-metadata
 * Returns current pending metadata queue + counts of fallback releases/artists needing Spotify sync.
 */
export async function GET(request) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;
  try {
    await connectToDatabase();

    const [items, pendingCount, fallbackReleasesCount, fallbackArtistsCount] = await Promise.all([
      Pending.find({ status: ACTIVE_PENDING_STATUS })
        .sort({ retryCount: 1, createdAt: -1 })
        .limit(100)
        .lean(),
      Pending.countDocuments({ status: ACTIVE_PENDING_STATUS }),
      Release.countDocuments({ needsSpotifySync: true }),
      Artist.countDocuments({ needsSpotifySync: true }),
    ]);

    return NextResponse.json({
      pendingCount,
      fallbackReleasesCount,
      fallbackArtistsCount,
      items: items.map(item => ({
        ...item,
        _id: item._id.toString(),
        releaseId: item.releaseId ? item.releaseId.toString() : null,
        artistId: item.artistId ? item.artistId.toString() : null,
      })),
    });
  } catch (error) {
    console.error('[sync-metadata GET] Error:', error);
    return NextResponse.json(
      { error: 'Failed to load pending metadata', message: error.message },
      { status: 500 }
    );
  }
}

/**
 * POST /api/admin/sync-metadata
 * Actions:
 * - { action: 'sync', limit?: number } -> batch sync pending records with Spotify
 * - { action: 'resolve', pendingId, spotifyTrackInput } -> manually resolve a pending record with Spotify URL/ID
 * - { action: 'dismiss', pendingId } -> mark a pending item as failed/ignored
 */
export async function POST(request) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;
  try {
    await connectToDatabase();
    const body = await request.json();
    const action = body?.action || 'sync';

    if (action === 'sync') {
      const limit = Math.min(30, Math.max(1, parseInt(body?.limit || '15', 10)));
      const skipIds = Array.isArray(body?.skipIds) ? body.skipIds : [];
      const result = await syncPendingMetadataBatch({ limit, skipIds, timeBudgetMs: 40000 });
      revalidateCatalogEvent('metadata.synced', {});
      return NextResponse.json({ success: true, ...result });
    }

    if (action === 'resolve') {
      if (!body.pendingId || !body.spotifyTrackInput) {
        return NextResponse.json(
          { error: 'pendingId and spotifyTrackInput are required' },
          { status: 400 }
        );
      }
      const result = await resolvePendingItemManually({
        pendingId: body.pendingId,
        spotifyTrackInput: body.spotifyTrackInput,
      });
      revalidateCatalogEvent('metadata.synced', {});
      return NextResponse.json(result);
    }

    if (action === 'dismiss') {
      if (!body.pendingId) {
        return NextResponse.json({ error: 'pendingId is required' }, { status: 400 });
      }
      await Pending.updateOne(
        { _id: body.pendingId },
        { $set: { status: 'failed', lastError: 'Dismissed by admin', updatedAt: new Date() } }
      );
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  } catch (error) {
    console.error('[sync-metadata POST] Error:', error);
    return NextResponse.json(
      { error: error.message || 'Metadata sync failed', message: error.message },
      { status: 500 }
    );
  }
}
