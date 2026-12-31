import { cache } from 'react';
import { unstable_cache } from 'next/cache';
import mongoose from 'mongoose';
import connectToDatabase from '@/lib/db';
import Artist from '@/models/Artist';
import Release from '@/models/Release';
import StreamData from '@/models/StreamData';
import { serializeMongoDB } from '@/lib/utils';
import {
  CACHE_TAGS,
  PUBLIC_ARTIST_CARD_SELECT,
  PUBLIC_ARTIST_REF_SELECT,
  PUBLIC_ARTIST_SELECT,
  PUBLIC_RELEASE_SELECT,
} from '@/lib/cache-tags';

/**
 * Shared public catalog queries backed by Next.js 15.2.8 unstable_cache (taggable ISR Data Cache)
 * + React cache() for per-request deduplication between generateMetadata() and page components.
 *
 * SECURITY: Only returns explicitly projected public catalog data. Never caches cookies,
 * auth sessions, plans, paymentHistory, billingDetails, or private revenue data.
 */

export const getHomePageData = unstable_cache(
  async () => {
    await connectToDatabase();

    const [
      totalReleases,
      totalArtists,
      popularArtists,
      latestReleases,
      topReleases,
      discoveryLatestReleases,
      streamAgg,
    ] = await Promise.all([
      Release.countDocuments(),
      Artist.countDocuments(),
      Artist.find({})
        .select(PUBLIC_ARTIST_CARD_SELECT)
        .sort({ 'spotifyData.followers': -1 })
        .limit(10)
        .lean(),
      Release.find({})
        .select('title slug coverImage releaseDate type artists spotifyUrl spotifyTrackId popularity')
        .sort({ releaseDate: -1 })
        .limit(10)
        .populate('artists', 'name slug spotifyArtistId')
        .lean(),
      Release.find({ spotifyTrackId: { $nin: [null, ''] } })
        .select('title slug coverImage artists spotifyTrackId popularity')
        .sort({ popularity: -1 })
        .limit(6)
        .populate('artists', 'name slug')
        .lean(),
      Release.find({ spotifyTrackId: { $nin: [null, ''] } })
        .select('title slug coverImage releaseDate artists spotifyTrackId')
        .sort({ releaseDate: -1 })
        .limit(6)
        .populate('artists', 'name slug')
        .lean(),
      StreamData.aggregate([
        { $group: { _id: '$releaseId', maxStreams: { $max: '$streams.count' } } },
        { $group: { _id: null, totalStreams: { $sum: '$maxStreams' } } },
      ]),
    ]);

    return {
      popularArtists: serializeMongoDB(popularArtists),
      latestReleases: serializeMongoDB(latestReleases),
      topReleases: serializeMongoDB(topReleases),
      discoveryLatestReleases: serializeMongoDB(discoveryLatestReleases),
      metrics: {
        totalReleases,
        totalArtists,
        totalStreams: streamAgg?.[0]?.totalStreams || 0,
      },
    };
  },
  ['public-home-page-data-v1'],
  {
    revalidate: 3600,
    tags: [CACHE_TAGS.catalog, CACHE_TAGS.artists, CACHE_TAGS.featuredArtists, CACHE_TAGS.releases, CACHE_TAGS.monthlyAnalytics],
  }
);

export const getPublicArtists = unstable_cache(
  async () => {
    await connectToDatabase();
    const artists = await Artist.find({})
      .select(PUBLIC_ARTIST_SELECT)
      .sort({ name: 1 })
      .lean();
    return serializeMongoDB(artists);
  },
  ['public-artists-list-v1'],
  {
    revalidate: 3600,
    tags: [CACHE_TAGS.artists, CACHE_TAGS.catalog],
  }
);

export const getPublicReleases = unstable_cache(
  async () => {
    await connectToDatabase();
    const releases = await Release.find({})
      .select(PUBLIC_RELEASE_SELECT)
      .sort({ releaseDate: -1 })
      .populate('artists', PUBLIC_ARTIST_REF_SELECT)
      .lean();

    return serializeMongoDB(
      releases.map((release) => ({
        ...release,
        artistName: release.artists?.[0]?.name || 'Unknown Artist',
      }))
    );
  },
  ['public-releases-list-v1'],
  {
    revalidate: 3600,
    tags: [CACHE_TAGS.releases, CACHE_TAGS.catalog],
  }
);

const getArtistBySlugCached = (slug) =>
  unstable_cache(
    async () => {
      await connectToDatabase();
      const artist = await Artist.findOne({ slug })
        .select(PUBLIC_ARTIST_SELECT)
        .lean();
      if (!artist) return null;

      const releases = await Release.find({ artists: artist._id })
        .select(PUBLIC_RELEASE_SELECT)
        .populate('artists', PUBLIC_ARTIST_REF_SELECT)
        .sort({ releaseDate: -1 })
        .lean();

      return {
        artist: serializeMongoDB(artist),
        releases: serializeMongoDB(
          releases.map((r) => ({ ...r, artistName: artist.name }))
        ),
      };
    },
    [`public-artist-by-slug-v1-${slug}`],
    {
      revalidate: 3600,
      tags: [CACHE_TAGS.artists, CACHE_TAGS.artist(slug), CACHE_TAGS.releases],
    }
  )();

// React cache() ensures generateMetadata() and page render share one lookup per request
export const getPublicArtistBySlug = cache(async (slug) => {
  if (!slug || typeof slug !== 'string') return null;
  return getArtistBySlugCached(slug);
});

const getReleaseBySlugCached = (slug) =>
  unstable_cache(
    async () => {
      await connectToDatabase();
      const release = await Release.findOne({ slug })
        .select(PUBLIC_RELEASE_SELECT)
        .populate('artists', PUBLIC_ARTIST_REF_SELECT)
        .lean();
      if (!release) return null;

      const primaryArtist = release.artists?.[0] || null;
      const [duplicateTitleCount, moreReleases] = await Promise.all([
        Release.countDocuments({ title: release.title }),
        primaryArtist?._id
          ? Release.find({
              artists: primaryArtist._id,
              _id: { $ne: release._id },
            })
              .select('title slug coverImage releaseDate type artists popularity')
              .sort({ releaseDate: -1 })
              .limit(4)
              .populate('artists', PUBLIC_ARTIST_REF_SELECT)
              .lean()
          : Promise.resolve([]),
      ]);

      return {
        release: serializeMongoDB(release),
        moreReleases: serializeMongoDB(moreReleases),
        hasDuplicateTitle: duplicateTitleCount > 1,
      };
    },
    [`public-release-by-slug-v2-${slug}`],
    {
      revalidate: 3600,
      tags: [CACHE_TAGS.releases, CACHE_TAGS.release(slug)],
    }
  )();

export const getPublicReleaseBySlug = cache(async (slug) => {
  if (!slug || typeof slug !== 'string') return null;
  return getReleaseBySlugCached(slug);
});

export const getSitemapCatalogEntries = unstable_cache(
  async () => {
    await connectToDatabase();
    const [releases, artists] = await Promise.all([
      Release.find({ slug: { $exists: true, $ne: '' } })
        .select('slug updatedAt')
        .limit(5000)
        .lean(),
      Artist.find({ slug: { $exists: true, $ne: '' } })
        .select('slug updatedAt')
        .limit(5000)
        .lean(),
    ]);
    return {
      releases: serializeMongoDB(releases),
      artists: serializeMongoDB(artists),
    };
  },
  ['sitemap-catalog-entries-v1'],
  {
    revalidate: 3600,
    tags: [CACHE_TAGS.sitemap, CACHE_TAGS.catalog, CACHE_TAGS.artists, CACHE_TAGS.releases],
  }
);

/**
 * Cached public stream telemetry used by GET /api/analytics and SSR /analytics.
 * Contains ONLY aggregate stream/download counts (zero revenue/financial data).
 */
export async function queryStreamAnalytics({
  release = '',
  artist = '',
  from = '',
  to = '',
  limit = 1000,
  includeArtists = true,
} = {}) {
  await connectToDatabase();

  const query = {};
  if (release && mongoose.Types.ObjectId.isValid(release)) {
    query.releaseId = new mongoose.Types.ObjectId(release);
  }

  if (artist && mongoose.Types.ObjectId.isValid(artist)) {
    const artistReleases = await Release.find({
      artists: new mongoose.Types.ObjectId(artist),
    })
      .select('_id')
      .lean();
    const releaseIds = artistReleases.map((r) => r._id);
    if (releaseIds.length > 0) {
      query.releaseId = { $in: releaseIds };
    } else {
      return {
        analytics: [],
        recentReports: [],
        reportTimeline: [],
        artists: [],
        currentArtist: null,
      };
    }
  }

  if (from || to) {
    query.date = {};
    if (from) query.date.$gte = new Date(from);
    if (to) query.date.$lte = new Date(to);
  }

  const [streamSummary, reportTimelineAgg, recentReports, artistsWithData, currentArtist] =
    await Promise.all([
      StreamData.aggregate([
        { $match: query },
        { $sort: { date: -1 } },
        {
          $group: {
            _id: '$releaseId',
            landrTrackId: { $first: '$landrTrackId' },
            latestStreams: { $first: '$streams' },
            latestDownloads: { $first: '$downloads' },
            totalStreams: { $max: '$streams.count' },
            totalDownloads: { $max: '$downloads.count' },
            latestDate: { $max: '$date' },
          },
        },
        { $sort: { totalStreams: -1 } },
        { $limit: limit },
      ]),
      StreamData.aggregate([
        { $match: { ...query, date: { $type: 'date' } } },
        {
          $group: {
            _id: {
              day: { $dateToString: { format: '%Y-%m-%d', date: '$date' } },
              releaseId: '$releaseId',
            },
            streams: { $max: '$streams.count' },
            downloads: { $max: '$downloads.count' },
          },
        },
        {
          $group: {
            _id: '$_id.day',
            streams: { $sum: '$streams' },
            downloads: { $sum: '$downloads' },
            releaseCount: { $sum: 1 },
          },
        },
        { $sort: { _id: -1 } },
        { $limit: 24 },
        { $sort: { _id: 1 } },
      ]),
      StreamData.aggregate([
        { $sort: { date: -1 } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } } } },
        { $limit: 5 },
        { $sort: { _id: -1 } },
      ]),
      includeArtists
        ? Artist.aggregate([
            {
              $lookup: {
                from: 'releases',
                localField: '_id',
                foreignField: 'artists',
                as: 'releases',
              },
            },
            { $match: { releases: { $ne: [] } } },
            {
              $lookup: {
                from: 'streamdatas',
                let: { releaseIds: '$releases._id' },
                pipeline: [
                  { $match: { $expr: { $in: ['$releaseId', '$$releaseIds'] } } },
                  {
                    $group: {
                      _id: '$releaseId',
                      maxStreams: { $max: '$streams.count' },
                      maxDownloads: { $max: '$downloads.count' },
                    },
                  },
                ],
                as: 'releaseStreams',
              },
            },
            { $match: { releaseStreams: { $ne: [] } } },
            {
              $project: {
                _id: 1,
                name: 1,
                slug: 1,
                image: 1,
                releaseCount: { $size: '$releases' },
                totalReleases: { $size: '$releases' },
                trackedReleaseCount: { $size: '$releaseStreams' },
                totalStreams: { $sum: '$releaseStreams.maxStreams' },
                totalDownloads: { $sum: '$releaseStreams.maxDownloads' },
              },
            },
            { $sort: { name: 1 } },
          ])
        : Promise.resolve([]),
      artist && mongoose.Types.ObjectId.isValid(artist)
        ? Artist.findById(artist).select('name slug image').lean()
        : Promise.resolve(null),
    ]);

  const releaseIds = streamSummary.map((item) => item._id);
  const releases = await Release.find({ _id: { $in: releaseIds } })
    .select('title slug coverImage releaseDate type popularity isrc artists')
    .populate('artists', 'name slug image')
    .lean();

  const releaseMap = {};
  for (const r of releases) releaseMap[r._id.toString()] = r;

  const analyticsData = streamSummary.map((item) => {
    const releaseId = item._id.toString();
    const rel = releaseMap[releaseId] || {};
    return {
      releaseId,
      title: rel.title || 'Unknown Release',
      slug: rel.slug || '',
      coverImage: rel.coverImage || '',
      releaseDate: rel.releaseDate || null,
      type: rel.type || 'Single',
      popularity: typeof rel.popularity === 'number' ? rel.popularity : 0,
      isrc: rel.isrc || '',
      artists: rel.artists || [],
      landrTrackId: item.landrTrackId,
      totalStreams: item.totalStreams || 0,
      totalDownloads: item.totalDownloads || 0,
      latestDate: item.latestDate,
      latestData: {
        streams: item.latestStreams,
        downloads: item.latestDownloads,
      },
    };
  });

  return serializeMongoDB({
    analytics: analyticsData,
    recentReports: recentReports.map((r) => r._id),
    reportTimeline: reportTimelineAgg.map((entry) => ({
      date: entry._id,
      streams: entry.streams || 0,
      downloads: entry.downloads || 0,
      releaseCount: entry.releaseCount || 0,
    })),
    artists: artistsWithData,
    currentArtist,
  });
}

export const getCachedPublicStreamAnalytics = unstable_cache(
  async () => queryStreamAnalytics({ limit: 1000 }),
  ['public-stream-analytics-all-v1'],
  {
    revalidate: 3600,
    tags: [CACHE_TAGS.monthlyAnalytics, CACHE_TAGS.catalog, CACHE_TAGS.releases, CACHE_TAGS.artists],
  }
);
