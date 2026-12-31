/**
 * Canonical cache tags and public field projections for Soul Distribution.
 * Compatible with Next.js 15.2.8 unstable_cache / revalidateTag.
 *
 * IMPORTANT: Never pass authenticated, cookie-scoped, or financial revenue
 * data through shared public cache tags.
 */

export const CACHE_TAGS = {
  catalog: 'catalog',
  artists: 'artists',
  featuredArtists: 'featured-artists',
  releases: 'releases',
  monthlyAnalytics: 'monthly-analytics',
  sitemap: 'sitemap',
  revenue: 'revenue',
  artist: (idOrSlug) => `artist:${String(idOrSlug).toLowerCase()}`,
  release: (idOrSlug) => `release:${String(idOrSlug).toLowerCase()}`,
  analyticsForArtist: (artistId) => `analytics:${String(artistId)}`,
  revenueForArtist: (artistId) => `revenue:${String(artistId)}`,
};

/**
 * Explicit allow-list projection for public artist reads.
 * Excludes sensitive private fields: plans, paymentHistory, billingDetails, transactionId.
 */
export const PUBLIC_ARTIST_PROJECTION = {
  name: 1,
  slug: 1,
  bio: 1,
  image: 1,
  spotifyUrl: 1,
  spotifyArtistId: 1,
  deezerArtistId: 1,
  deezerUrl: 1,
  spotifyData: 1,
  spotifyPlaylists: 1,
  youtubeUrl: 1,
  youtubeChannelId: 1,
  youtubeVideos: 1,
  instagramUrl: 1,
  instagramId: 1,
  instagramFollowers: 1,
  joinedDate: 1,
  isVerified: 1,
  featured: 1,
  createdAt: 1,
  updatedAt: 1,
};

export const PUBLIC_ARTIST_SELECT = Object.keys(PUBLIC_ARTIST_PROJECTION).join(' ');

export const PUBLIC_ARTIST_CARD_SELECT =
  'name slug bio image spotifyArtistId spotifyUrl spotifyData.followers spotifyData.genres spotifyData.popularity spotifyData.images isVerified featured createdAt updatedAt';

export const PUBLIC_ARTIST_REF_SELECT = 'name slug image spotifyArtistId spotifyUrl';

export const PUBLIC_RELEASE_SELECT =
  'title description slug artists featuringArtists coverImage releaseDate spotifyUrl spotifyTrackId spotifyAlbumId landrTrackId upc duration_ms isrc popularity appleMusicUrl youtubeUrl featured type createdAt updatedAt';
