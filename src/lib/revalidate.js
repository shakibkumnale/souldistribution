import { revalidatePath, revalidateTag } from 'next/cache';
import { CACHE_TAGS } from '@/lib/cache-tags';
import { invalidateDbCacheByPattern } from '@/lib/db-cache';

function safeTag(tag) {
  if (!tag) return;
  try {
    revalidateTag(tag);
  } catch (err) {
    console.warn(`[revalidate] tag failed (${tag}):`, err?.message);
  }
}

function safePath(path, type = 'page') {
  if (!path) return;
  try {
    revalidatePath(path, type);
  } catch (err) {
    console.warn(`[revalidate] path failed (${path}):`, err?.message);
  }
}

/**
 * Centralized event-driven cache invalidation.
 * Only invalidates the affected tags and routes instead of triggering full rebuilds.
 */
export function revalidateCatalogEvent(event, payload = {}) {
  const { id, slug, previousSlug, artistIds = [], artistSlugs = [] } = payload;

  switch (event) {
    case 'artist.changed': {
      safeTag(CACHE_TAGS.artists);
      safeTag(CACHE_TAGS.featuredArtists);
      safeTag(CACHE_TAGS.catalog);
      safeTag(CACHE_TAGS.sitemap);
      if (id) {
        safeTag(CACHE_TAGS.artist(id));
        safeTag(CACHE_TAGS.analyticsForArtist(id));
      }
      if (slug) {
        safeTag(CACHE_TAGS.artist(slug));
        safePath(`/artists/${slug}`);
      }
      if (previousSlug && previousSlug !== slug) {
        safeTag(CACHE_TAGS.artist(previousSlug));
        safePath(`/artists/${previousSlug}`);
      }
      invalidateDbCacheByPattern(/^artists:/);
      safePath('/');
      safePath('/artists');
      safePath('/analytics');
      safePath('/sitemap.xml');
      break;
    }

    case 'release.changed': {
      safeTag(CACHE_TAGS.releases);
      safeTag(CACHE_TAGS.catalog);
      safeTag(CACHE_TAGS.monthlyAnalytics);
      safeTag(CACHE_TAGS.sitemap);
      if (id) safeTag(CACHE_TAGS.release(id));
      if (slug) {
        safeTag(CACHE_TAGS.release(slug));
        safePath(`/releases/${slug}`);
      }
      if (previousSlug && previousSlug !== slug) {
        safeTag(CACHE_TAGS.release(previousSlug));
        safePath(`/releases/${previousSlug}`);
      }
      for (const aId of artistIds) {
        if (!aId) continue;
        safeTag(CACHE_TAGS.artist(aId));
        safeTag(CACHE_TAGS.analyticsForArtist(aId));
      }
      for (const aSlug of artistSlugs) {
        if (!aSlug) continue;
        safeTag(CACHE_TAGS.artist(aSlug));
        safePath(`/artists/${aSlug}`);
      }
      invalidateDbCacheByPattern(/^(releases|artists):/);
      safePath('/');
      safePath('/releases');
      safePath('/analytics');
      safePath('/sitemap.xml');
      break;
    }

    case 'stream-report.published': {
      safeTag(CACHE_TAGS.monthlyAnalytics);
      safeTag(CACHE_TAGS.catalog);
      safeTag(CACHE_TAGS.releases);
      safeTag(CACHE_TAGS.artists);
      safeTag(CACHE_TAGS.sitemap);
      for (const aId of artistIds) {
        if (!aId) continue;
        safeTag(CACHE_TAGS.analyticsForArtist(aId));
      }
      invalidateDbCacheByPattern(/^(analytics|releases|artists):/);
      safePath('/');
      safePath('/analytics');
      safePath('/artists');
      safePath('/releases');
      safePath('/sitemap.xml');
      break;
    }

    case 'revenue-report.published':
    case 'revenue-report.deleted': {
      safeTag(CACHE_TAGS.revenue);
      safeTag(CACHE_TAGS.catalog);
      safeTag(CACHE_TAGS.releases);
      safeTag(CACHE_TAGS.artists);
      safeTag(CACHE_TAGS.sitemap);
      for (const aId of artistIds) {
        if (!aId) continue;
        safeTag(CACHE_TAGS.revenueForArtist(aId));
      }
      invalidateDbCacheByPattern(/^(revenue|releases|artists):/);
      safePath('/');
      safePath('/artists');
      safePath('/releases');
      safePath('/analytics/revenue');
      safePath('/sitemap.xml');
      break;
    }

    case 'metadata.synced': {
      safeTag(CACHE_TAGS.artists);
      safeTag(CACHE_TAGS.featuredArtists);
      safeTag(CACHE_TAGS.releases);
      safeTag(CACHE_TAGS.catalog);
      safeTag(CACHE_TAGS.monthlyAnalytics);
      safeTag(CACHE_TAGS.sitemap);
      invalidateDbCacheByPattern(/^(artists|releases|analytics):/);
      safePath('/');
      safePath('/artists');
      safePath('/releases');
      safePath('/analytics');
      safePath('/sitemap.xml');
      break;
    }

    default:
      break;
  }
}
