import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/admin-auth';
import { revalidateCatalogEvent } from '@/lib/revalidate';

export const runtime = 'nodejs';

const ALLOWED_EVENTS = new Set([
  'artist.changed',
  'release.changed',
  'stream-report.published',
  'revenue-report.published',
  'revenue-report.deleted',
  'metadata.synced',
]);

function hasValidWebhookSecret(request) {
  const expected = process.env.REVALIDATE_SECRET;
  if (!expected) return false;
  const provided =
    request.headers.get('x-revalidate-secret') ||
    request.headers.get('authorization')?.replace(/^Bearer\s+/i, '') ||
    '';
  if (!provided) return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * POST /api/revalidate
 * Secure event-driven cache invalidation endpoint.
 * Authenticated by either:
 *   1. x-revalidate-secret / Bearer REVALIDATE_SECRET (constant-time match), OR
 *   2. Verified admin session cookie.
 */
export async function POST(request) {
  if (!hasValidWebhookSecret(request)) {
    const auth = await requireAdminApi(request);
    if (!auth.ok) return auth.response;
  }

  try {
    const body = await request.json().catch(() => ({}));
    const event = String(body?.event || '');

    if (!ALLOWED_EVENTS.has(event)) {
      return NextResponse.json(
        { error: 'Unsupported revalidation event', allowed: [...ALLOWED_EVENTS] },
        { status: 400 }
      );
    }

    revalidateCatalogEvent(event, body?.payload || {});

    const res = NextResponse.json({
      revalidated: true,
      event,
      timestamp: new Date().toISOString(),
    });
    res.headers.set('Cache-Control', 'no-store');
    res.headers.set('X-Robots-Tag', 'noindex, nofollow');
    return res;
  } catch (error) {
    console.error('[api/revalidate] Error:', error);
    return NextResponse.json(
      { error: 'Revalidation failed' },
      { status: 500 }
    );
  }
}
