import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/db';
import RevenueData from '@/models/RevenueData';
import Release from '@/models/Release';
import Artist from '@/models/Artist';
import mongoose from 'mongoose';

export const runtime = 'nodejs';

function escapeRegex(value) {
  return String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildIsrcRegex(isrc) {
  return new RegExp(`^${escapeRegex(String(isrc || '').trim())}$`, 'i');
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function monthLabel(ym) {
  if (!ym || !ym.month) return '—';
  return `${MONTH_NAMES[(ym.month - 1) % 12] || '—'} ${String(ym.year || '').slice(2)}`;
}

function normalizeRangeLimit(range) {
  const key = String(range || '12M').toUpperCase();
  if (key === '3M') return 3;
  if (key === '6M') return 6;
  if (key === 'ALL') return 24;
  return 12;
}

export async function GET(request) {
  try {
    await connectToDatabase();

    const { searchParams } = new URL(request.url);
    const trackParam = searchParams.get('track');
    const view = searchParams.get('view') || (trackParam ? 'track' : 'overview');
    const artistId = searchParams.get('artist');
    const isrc = searchParams.get('isrc');
    const releaseId = searchParams.get('release');
    const store = searchParams.get('store');
    const country = searchParams.get('country');
    const range = searchParams.get('range') || '12M';
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
    const limit = Math.min(200, Math.max(1, parseInt(searchParams.get('limit') || '50', 10) || 50));
    const skip = (page - 1) * limit;

    // ─── VIEW: track (supports /analytics/revenue/[track] ?track=<id|isrc>) ──
    if (view === 'track' && trackParam) {
      const trimmed = String(trackParam).trim();
      const orClauses = [{ isrc: buildIsrcRegex(trimmed) }];
      let releaseDoc = null;

      if (mongoose.Types.ObjectId.isValid(trimmed)) {
        const oid = new mongoose.Types.ObjectId(trimmed);
        orClauses.push({ releaseId: oid });
        releaseDoc = await Release.findById(oid).select('_id isrc').lean();
        if (releaseDoc?.isrc) {
          orClauses.push({ isrc: buildIsrcRegex(releaseDoc.isrc) });
        }
      } else {
        releaseDoc = await Release.findOne({ isrc: buildIsrcRegex(trimmed) })
          .select('_id isrc')
          .lean();
        if (releaseDoc?._id) {
          orClauses.push({ releaseId: releaseDoc._id });
        }
      }

      const revenue = await RevenueData.find({ $or: orClauses })
        .sort({ paymentDate: -1 })
        .lean();

      return NextResponse.json({ revenue, total: revenue.length });
    }

    // ─── VIEW: overview ──────────────────────────────────────────────────────
    if (view === 'overview') {
      const rangeMonths = normalizeRangeLimit(range);

      const [
        summary,
        topStores,
        topCountries,
        monthlyDesc,
        distinctStores,
        distinctCountries,
        totalReleasesCount,
        releasesWithIsrc,
        earningReleasesAgg,
      ] = await Promise.all([
        RevenueData.aggregate([
          {
            $group: {
              _id: null,
              totalNetEarnings: { $sum: '$netEarnings' },
              totalGrossEarnings: { $sum: '$grossEarnings' },
              totalQuantity: { $sum: '$quantity' },
            },
          },
        ]),
        RevenueData.aggregate([
          { $match: { store: { $nin: [null, ''] } } },
          {
            $group: {
              _id: '$store',
              netEarnings: { $sum: '$netEarnings' },
              quantity: { $sum: '$quantity' },
              trackCount: { $addToSet: '$isrc' },
            },
          },
          { $project: { netEarnings: 1, quantity: 1, trackCount: { $size: '$trackCount' } } },
          { $sort: { netEarnings: -1 } },
          { $limit: 12 },
        ]),
        RevenueData.aggregate([
          { $match: { country: { $nin: [null, ''] } } },
          {
            $group: {
              _id: '$country',
              netEarnings: { $sum: '$netEarnings' },
              quantity: { $sum: '$quantity' },
            },
          },
          { $sort: { netEarnings: -1 } },
          { $limit: 20 },
        ]),
        // Latest 24 months (fix: previously sorted ascending & took oldest 24!)
        RevenueData.aggregate([
          { $match: { paymentDate: { $type: 'date' } } },
          {
            $group: {
              _id: { year: { $year: '$paymentDate' }, month: { $month: '$paymentDate' } },
              netEarnings: { $sum: '$netEarnings' },
              grossEarnings: { $sum: '$grossEarnings' },
              quantity: { $sum: '$quantity' },
            },
          },
          { $sort: { '_id.year': -1, '_id.month': -1 } },
          { $limit: 24 },
        ]),
        RevenueData.distinct('store'),
        RevenueData.distinct('country'),
        Release.countDocuments(),
        Release.countDocuments({ isrc: { $nin: [null, ''] } }),
        RevenueData.aggregate([
          { $match: { isrc: { $nin: [null, ''] } } },
          { $group: { _id: { $toUpper: '$isrc' } } },
          { $count: 'count' },
        ]),
      ]);

      const monthlyTrend = [...monthlyDesc].reverse();
      const curSlice = monthlyTrend.slice(-rangeMonths);
      const prevSlice =
        rangeMonths < monthlyTrend.length
          ? monthlyTrend.slice(
              Math.max(0, monthlyTrend.length - rangeMonths * 2),
              monthlyTrend.length - rangeMonths
            )
          : [];

      const curEarnings = curSlice.reduce((s, m) => s + (Number(m.netEarnings) || 0), 0);
      const curStreams = curSlice.reduce((s, m) => s + (Number(m.quantity) || 0), 0);
      const prevEarnings = prevSlice.reduce((s, m) => s + (Number(m.netEarnings) || 0), 0);
      const prevStreams = prevSlice.reduce((s, m) => s + (Number(m.quantity) || 0), 0);

      const comparisonSeries = curSlice.map((m, i) => ({
        label: monthLabel(m._id),
        current: Number(m.netEarnings) || 0,
        previous: Number(prevSlice[i]?.netEarnings) || 0,
        currentStreams: Number(m.quantity) || 0,
        previousStreams: Number(prevSlice[i]?.quantity) || 0,
      }));

      // Top 5 tracks quick list for overview card
      const topTracksRaw = await RevenueData.aggregate([
        {
          $group: {
            _id: { isrc: { $toUpper: { $ifNull: ['$isrc', ''] } }, track: '$track' },
            netEarnings: { $sum: '$netEarnings' },
            quantity: { $sum: '$quantity' },
            stores: { $addToSet: '$store' },
          },
        },
        { $sort: { netEarnings: -1 } },
        { $limit: 6 },
      ]);
      const topIsrcs = topTracksRaw.map((t) => t._id.isrc).filter(Boolean);
      const releaseByIsrc = {};
      if (topIsrcs.length) {
        const rels = await Release.find({
          isrc: { $in: topIsrcs.map((code) => buildIsrcRegex(code)) },
        })
          .select('title slug isrc coverImage artists')
          .populate('artists', 'name slug')
          .lean();
        rels.forEach((r) => {
          if (r.isrc) releaseByIsrc[r.isrc.toUpperCase()] = r;
        });
      }
      const topTracks = topTracksRaw.map((t) => {
        const rel = t._id.isrc ? releaseByIsrc[t._id.isrc] || null : null;
        return {
          _id: rel?._id || null,
          isrc: t._id.isrc || '',
          track: t._id.track || rel?.title || t._id.isrc || 'Unknown Track',
          coverImage: rel?.coverImage || '',
          slug: rel?.slug || '',
          artistNames: (rel?.artists || []).map((a) => a?.name).filter(Boolean).join(', '),
          netEarnings: t.netEarnings,
          quantity: t.quantity,
          stores: (t.stores || []).filter(Boolean),
          release: rel,
        };
      });

      const matrixRows = topStores.slice(0, 5).map((s) => s._id).filter(Boolean);
      const matrixCols = topCountries.slice(0, 7).map((c) => c._id).filter(Boolean);
      let storeCountryMatrix = { rows: matrixRows, cols: matrixCols, values: [], amounts: [] };

      if (matrixRows.length > 0 && matrixCols.length > 0) {
        const matrixAgg = await RevenueData.aggregate([
          { $match: { store: { $in: matrixRows }, country: { $in: matrixCols } } },
          {
            $group: {
              _id: { store: '$store', country: '$country' },
              quantity: { $sum: '$quantity' },
              netEarnings: { $sum: '$netEarnings' },
            },
          },
        ]);
        const cellMap = new Map(
          matrixAgg.map((item) => [`${item._id.store}::${item._id.country}`, item])
        );
        storeCountryMatrix = {
          rows: matrixRows,
          cols: matrixCols,
          values: matrixRows.map((r) =>
            matrixCols.map((c) => cellMap.get(`${r}::${c}`)?.quantity || 0)
          ),
          amounts: matrixRows.map((r) =>
            matrixCols.map((c) => cellMap.get(`${r}::${c}`)?.netEarnings || 0)
          ),
        };
      }

      const earningTracksCount = earningReleasesAgg?.[0]?.count || 0;

      return NextResponse.json({
        range,
        summary: summary[0] || { totalNetEarnings: 0, totalGrossEarnings: 0, totalQuantity: 0 },
        periodSummary: {
          currentNetEarnings: curEarnings,
          currentQuantity: curStreams,
          previousNetEarnings: prevEarnings,
          previousQuantity: prevStreams,
          hasPrevious: prevSlice.length > 0,
        },
        comparisonSeries,
        topStores,
        topCountries,
        topTracks,
        monthlyTrend,
        totalStoreCount: distinctStores.filter(Boolean).length,
        totalCountryCount: distinctCountries.filter(Boolean).length,
        storeCountryMatrix,
        funnel: [
          { label: 'Total Catalog Releases', value: totalReleasesCount },
          { label: 'Releases with ISRC', value: releasesWithIsrc },
          { label: 'Earning Releases (Reported)', value: earningTracksCount },
          { label: 'Active Earning Stores', value: distinctStores.filter(Boolean).length },
        ],
      });
    }

    // ─── VIEW: artists ────────────────────────────────────────────────────────
    if (view === 'artists') {
      const artistReleases = await Release.aggregate([
        { $match: { artists: { $exists: true, $not: { $size: 0 } } } },
        { $unwind: { path: '$artists', includeArrayIndex: 'artistIndex' } },
        {
          $group: {
            _id: '$artists',
            releaseIds: { $addToSet: '$_id' },
            isrcList: { $addToSet: '$isrc' },
            primaryReleaseIds: {
              $addToSet: {
                $cond: [{ $eq: ['$artistIndex', 0] }, '$_id', '$$REMOVE'],
              },
            },
            primaryIsrcList: {
              $addToSet: {
                $cond: [{ $eq: ['$artistIndex', 0] }, '$isrc', '$$REMOVE'],
              },
            },
          },
        },
      ]);

      const artistReleaseMap = {};
      const releaseIdToUpperIsrc = {};
      const allReleaseIds = [];
      const allUpperIsrcs = new Set();

      const rawReleases = await Release.find({}).select('_id isrc').lean();
      rawReleases.forEach((rel) => {
        if (rel.isrc) {
          releaseIdToUpperIsrc[rel._id.toString()] = rel.isrc.toUpperCase();
        }
      });

      for (const ar of artistReleases) {
        const isrcs = ar.isrcList.filter(Boolean).map((x) => x.toUpperCase());
        const primaryIsrcs = (ar.primaryIsrcList || []).filter(Boolean).map((x) => x.toUpperCase());
        artistReleaseMap[ar._id.toString()] = {
          releaseIds: ar.releaseIds,
          isrcList: isrcs,
          primaryReleaseIds: ar.primaryReleaseIds || [],
          primaryIsrcList: primaryIsrcs,
        };
        ar.releaseIds.forEach((id) => allReleaseIds.push(id));
        isrcs.forEach((code) => allUpperIsrcs.add(code));
      }

      const artistIds = artistReleases.map((ar) => ar._id);
      const artists = await Artist.find({ _id: { $in: artistIds } })
        .select('name slug image')
        .lean();

      const isrcRegexList = Array.from(allUpperIsrcs).map((code) => buildIsrcRegex(code));
      const revenueAgg = await RevenueData.aggregate([
        {
          $match: {
            $or: [
              ...(allReleaseIds.length ? [{ releaseId: { $in: allReleaseIds } }] : []),
              ...(isrcRegexList.length ? [{ isrc: { $in: isrcRegexList } }] : []),
            ],
          },
        },
        {
          $group: {
            _id: {
              releaseId: '$releaseId',
              isrc: { $toUpper: { $ifNull: ['$isrc', ''] } },
              store: '$store',
            },
            netEarnings: { $sum: '$netEarnings' },
            quantity: { $sum: '$quantity' },
          },
        },
      ]);

      // Canonical key per release prevents double-counting when both releaseId & isrc match
      const revByReleaseId = {};
      const revByIsrc = {};
      for (const row of revenueAgg) {
        const rid = row._id.releaseId ? row._id.releaseId.toString() : null;
        const code = row._id.isrc || '';
        const storeName = row._id.store || 'Other';

        if (rid) {
          if (!revByReleaseId[rid]) revByReleaseId[rid] = {};
          if (!revByReleaseId[rid][storeName]) revByReleaseId[rid][storeName] = { net: 0, qty: 0 };
          revByReleaseId[rid][storeName].net += Number(row.netEarnings) || 0;
          revByReleaseId[rid][storeName].qty += Number(row.quantity) || 0;
        } else if (code) {
          // Only index standalone rows (releaseId === null) by ISRC to avoid double counting
          if (!revByIsrc[code]) revByIsrc[code] = {};
          if (!revByIsrc[code][storeName]) revByIsrc[code][storeName] = { net: 0, qty: 0 };
          revByIsrc[code][storeName].net += Number(row.netEarnings) || 0;
          revByIsrc[code][storeName].qty += Number(row.quantity) || 0;
        }
      }

      const sumArtistBucket = (releaseIds, isrcList, collectPlatforms = false) => {
        const platformMap = {};
        let netEarnings = 0;
        let quantity = 0;
        const seenIsrcs = new Set();

        for (const rid of releaseIds) {
          const ridStr = rid.toString();
          const stores = revByReleaseId[ridStr];
          if (stores) {
            for (const [s, vals] of Object.entries(stores)) {
              if (collectPlatforms) platformMap[s] = (platformMap[s] || 0) + vals.net;
              netEarnings += vals.net;
              quantity += vals.qty;
            }
          }
          const linkedIsrc = releaseIdToUpperIsrc[ridStr];
          if (linkedIsrc && !seenIsrcs.has(linkedIsrc) && revByIsrc[linkedIsrc]) {
            seenIsrcs.add(linkedIsrc);
            for (const [s, vals] of Object.entries(revByIsrc[linkedIsrc])) {
              if (collectPlatforms) platformMap[s] = (platformMap[s] || 0) + vals.net;
              netEarnings += vals.net;
              quantity += vals.qty;
            }
          }
        }

        for (const code of isrcList) {
          if (seenIsrcs.has(code)) continue;
          const stores = revByIsrc[code];
          if (stores) {
            for (const [s, vals] of Object.entries(stores)) {
              if (collectPlatforms) platformMap[s] = (platformMap[s] || 0) + vals.net;
              netEarnings += vals.net;
              quantity += vals.qty;
            }
          }
        }

        return { netEarnings, quantity, platformMap };
      };

      const artistSummaries = artists
        .map((artist) => {
          const info = artistReleaseMap[artist._id.toString()] || {
            releaseIds: [],
            isrcList: [],
            primaryReleaseIds: [],
            primaryIsrcList: [],
          };
          const {
            netEarnings: totalNetEarnings,
            quantity: totalQuantity,
            platformMap,
          } = sumArtistBucket(info.releaseIds, info.isrcList, true);
          const {
            netEarnings: actualNetEarnings,
            quantity: actualQuantity,
          } = sumArtistBucket(info.primaryReleaseIds, info.primaryIsrcList, false);

          const platformBreakdown = Object.entries(platformMap)
            .map(([storeName, netEarnings]) => ({ store: storeName, netEarnings }))
            .sort((a, b) => b.netEarnings - a.netEarnings);

          return {
            _id: artist._id,
            name: artist.name,
            slug: artist.slug,
            image: artist.image,
            totalNetEarnings,
            totalQuantity, // FIX: previously omitted, causing "0 total streams"!
            actualNetEarnings,
            actualQuantity,
            releaseCount: info.releaseIds.length,
            primaryReleaseCount: info.primaryReleaseIds.length,
            topPlatform: platformBreakdown[0]?.store || null,
            platformBreakdown,
          };
        })
        .sort((a, b) => b.totalNetEarnings - a.totalNetEarnings);

      const total = artistSummaries.length;
      return NextResponse.json({
        artists: artistSummaries.slice(skip, skip + limit),
        total,
        page,
        limit,
      });
    }

    // ─── VIEW: releases (per artist) ─────────────────────────────────────────
    if (view === 'releases') {
      if (!artistId || !mongoose.Types.ObjectId.isValid(artistId)) {
        return NextResponse.json({ error: 'Valid artist ID required' }, { status: 400 });
      }

      const artistObjectId = new mongoose.Types.ObjectId(artistId);
      const releases = await Release.find({ artists: artistObjectId })
        .select('_id title slug isrc coverImage artists')
        .populate('artists', 'name slug')
        .lean();

      const releaseIds = releases.map((r) => r._id);
      const isrcRegexList = releases
        .map((r) => r.isrc)
        .filter(Boolean)
        .map((code) => buildIsrcRegex(code));
      const isrcToRelease = {};
      const idToRelease = {};
      for (const r of releases) {
        idToRelease[r._id.toString()] = r;
        if (r.isrc) isrcToRelease[r.isrc.toUpperCase()] = r;
      }

      const revenueRows = await RevenueData.aggregate([
        {
          $match: {
            $or: [
              ...(releaseIds.length ? [{ releaseId: { $in: releaseIds } }] : []),
              ...(isrcRegexList.length ? [{ isrc: { $in: isrcRegexList } }] : []),
            ],
          },
        },
        {
          $group: {
            _id: {
              releaseId: '$releaseId',
              isrc: { $toUpper: { $ifNull: ['$isrc', ''] } },
              store: '$store',
            },
            netEarnings: { $sum: '$netEarnings' },
            grossEarnings: { $sum: '$grossEarnings' },
            quantity: { $sum: '$quantity' },
          },
        },
      ]);

      const releaseMap = {};
      for (const row of revenueRows) {
        let release = null;
        let key = null;
        if (row._id.releaseId) {
          const ridStr = row._id.releaseId.toString();
          release = idToRelease[ridStr] || null;
          if (release) key = ridStr;
        }
        if (!release && row._id.isrc) {
          release = isrcToRelease[row._id.isrc] || null;
          key = release ? release._id.toString() : `isrc:${row._id.isrc}`;
        }
        if (!key) continue;

        if (!releaseMap[key]) {
          releaseMap[key] = {
            _id: release?._id || null,
            title: release?.title || row._id.isrc || 'Unknown',
            slug: release?.slug || '',
            isrc: release?.isrc || row._id.isrc || '',
            coverImage: release?.coverImage || '',
            artists: release?.artists || [],
            totalNetEarnings: 0,
            totalGrossEarnings: 0,
            totalQuantity: 0,
            platformBreakdown: {},
          };
        }
        const entry = releaseMap[key];
        entry.totalNetEarnings += Number(row.netEarnings) || 0;
        entry.totalGrossEarnings += Number(row.grossEarnings) || 0;
        entry.totalQuantity += Number(row.quantity) || 0;
        const storeName = row._id.store || 'Other';
        entry.platformBreakdown[storeName] =
          (entry.platformBreakdown[storeName] || 0) + (Number(row.netEarnings) || 0);
      }

      const releaseSummaries = Object.values(releaseMap)
        .map((r) => {
          const firstArtistId = r.artists?.[0]?._id ? r.artists[0]._id.toString() : null;
          const isPrimaryArtist = !firstArtistId || firstArtistId === artistId;
          return {
            ...r,
            isPrimaryArtist,
            actualNetEarnings: isPrimaryArtist ? r.totalNetEarnings : 0,
            actualQuantity: isPrimaryArtist ? r.totalQuantity : 0,
            platformBreakdown: Object.entries(r.platformBreakdown)
              .map(([storeName, netEarnings]) => ({ store: storeName, netEarnings }))
              .sort((a, b) => b.netEarnings - a.netEarnings),
          };
        })
        .sort((a, b) => b.totalNetEarnings - a.totalNetEarnings);

      const artist = await Artist.findById(artistId).select('name slug image').lean();
      return NextResponse.json({
        releases: releaseSummaries.slice(skip, skip + limit),
        total: releaseSummaries.length,
        page,
        limit,
        artist,
      });
    }

    // ─── VIEW: stores ─────────────────────────────────────────────────────────
    if (view === 'stores') {
      const stores = await RevenueData.aggregate([
        { $match: { store: { $nin: [null, ''] } } },
        {
          $group: {
            _id: '$store',
            netEarnings: { $sum: '$netEarnings' },
            grossEarnings: { $sum: '$grossEarnings' },
            quantity: { $sum: '$quantity' },
            trackCount: { $addToSet: { $toUpper: { $ifNull: ['$isrc', ''] } } },
            countryCount: { $addToSet: '$country' },
          },
        },
        {
          $project: {
            netEarnings: 1,
            grossEarnings: 1,
            quantity: 1,
            trackCount: { $size: '$trackCount' },
            countryCount: { $size: '$countryCount' },
          },
        },
        { $sort: { netEarnings: -1 } },
      ]);
      return NextResponse.json({ stores });
    }

    // ─── VIEW: store-detail ───────────────────────────────────────────────────
    if (view === 'store-detail') {
      if (!store) return NextResponse.json({ error: 'store param required' }, { status: 400 });
      const [topTracks, topCountries, storeSummary] = await Promise.all([
        RevenueData.aggregate([
          { $match: { store } },
          {
            $group: {
              _id: { isrc: { $toUpper: { $ifNull: ['$isrc', ''] } }, track: '$track' },
              netEarnings: { $sum: '$netEarnings' },
              quantity: { $sum: '$quantity' },
            },
          },
          { $sort: { netEarnings: -1 } },
          { $limit: 20 },
        ]),
        RevenueData.aggregate([
          { $match: { store } },
          {
            $group: {
              _id: '$country',
              netEarnings: { $sum: '$netEarnings' },
              quantity: { $sum: '$quantity' },
            },
          },
          { $sort: { netEarnings: -1 } },
          { $limit: 20 },
        ]),
        RevenueData.aggregate([
          { $match: { store } },
          {
            $group: {
              _id: null,
              netEarnings: { $sum: '$netEarnings' },
              quantity: { $sum: '$quantity' },
            },
          },
        ]),
      ]);

      const isrcs = topTracks.map((t) => t._id.isrc).filter(Boolean);
      const releaseInfoMap = {};
      if (isrcs.length) {
        const rels = await Release.find({
          isrc: { $in: isrcs.map((code) => buildIsrcRegex(code)) },
        })
          .select('title slug isrc coverImage artists')
          .populate('artists', 'name')
          .lean();
        rels.forEach((r) => {
          if (r.isrc) releaseInfoMap[r.isrc.toUpperCase()] = r;
        });
      }

      const enrichedTracks = topTracks.map((t) => {
        const rel = t._id.isrc ? releaseInfoMap[t._id.isrc] || null : null;
        return {
          _id: rel?._id || null,
          isrc: t._id.isrc,
          track: t._id.track || rel?.title || t._id.isrc,
          coverImage: rel?.coverImage || '', // FIX: expose top-level coverImage!
          netEarnings: t.netEarnings,
          quantity: t.quantity,
          release: rel,
        };
      });

      return NextResponse.json({
        store,
        summary: storeSummary[0] || {},
        topTracks: enrichedTracks,
        topCountries,
      });
    }

    // ─── VIEW: countries ──────────────────────────────────────────────────────
    if (view === 'countries') {
      const countries = await RevenueData.aggregate([
        { $match: { country: { $nin: [null, ''] } } },
        {
          $group: {
            _id: '$country',
            netEarnings: { $sum: '$netEarnings' },
            quantity: { $sum: '$quantity' },
            storeCount: { $addToSet: '$store' },
            trackCount: { $addToSet: { $toUpper: { $ifNull: ['$isrc', ''] } } },
          },
        },
        {
          $project: {
            netEarnings: 1,
            quantity: 1,
            storeCount: { $size: '$storeCount' },
            trackCount: { $size: '$trackCount' },
          },
        },
        { $sort: { netEarnings: -1 } },
        { $limit: 50 },
      ]);
      return NextResponse.json({ countries });
    }

    // ─── VIEW: country-detail ─────────────────────────────────────────────────
    if (view === 'country-detail') {
      if (!country) return NextResponse.json({ error: 'country param required' }, { status: 400 });
      const [topTracks, storeBreakdown, countrySummary] = await Promise.all([
        RevenueData.aggregate([
          { $match: { country } },
          {
            $group: {
              _id: { isrc: { $toUpper: { $ifNull: ['$isrc', ''] } }, track: '$track' },
              netEarnings: { $sum: '$netEarnings' },
              quantity: { $sum: '$quantity' },
            },
          },
          { $sort: { netEarnings: -1 } },
          { $limit: 20 },
        ]),
        RevenueData.aggregate([
          { $match: { country } },
          {
            $group: {
              _id: '$store',
              netEarnings: { $sum: '$netEarnings' },
              quantity: { $sum: '$quantity' },
            },
          },
          { $sort: { netEarnings: -1 } },
        ]),
        RevenueData.aggregate([
          { $match: { country } },
          {
            $group: {
              _id: null,
              netEarnings: { $sum: '$netEarnings' },
              quantity: { $sum: '$quantity' },
            },
          },
        ]),
      ]);

      const isrcs = topTracks.map((t) => t._id.isrc).filter(Boolean);
      const releaseInfoMap = {};
      if (isrcs.length) {
        const rels = await Release.find({
          isrc: { $in: isrcs.map((code) => buildIsrcRegex(code)) },
        })
          .select('title slug isrc coverImage artists')
          .populate('artists', 'name')
          .lean();
        rels.forEach((r) => {
          if (r.isrc) releaseInfoMap[r.isrc.toUpperCase()] = r;
        });
      }

      const enrichedTracks = topTracks.map((t) => {
        const rel = t._id.isrc ? releaseInfoMap[t._id.isrc] || null : null;
        return {
          _id: rel?._id || null,
          isrc: t._id.isrc,
          track: t._id.track || rel?.title || t._id.isrc,
          coverImage: rel?.coverImage || '', // FIX: expose top-level coverImage!
          netEarnings: t.netEarnings,
          quantity: t.quantity,
          release: rel,
        };
      });

      return NextResponse.json({
        country,
        summary: countrySummary[0] || {},
        topTracks: enrichedTracks,
        storeBreakdown,
      });
    }

    // ─── VIEW: tracks ─────────────────────────────────────────────────────────
    if (view === 'tracks') {
      // FIX: support both ?q= and ?search= and match track title OR ISRC safely
      const rawSearch = (searchParams.get('q') || searchParams.get('search') || '').trim();
      const matchQuery = rawSearch
        ? {
            $or: [
              { track: { $regex: escapeRegex(rawSearch), $options: 'i' } },
              { isrc: { $regex: escapeRegex(rawSearch), $options: 'i' } },
            ],
          }
        : {};

      const [tracks, total] = await Promise.all([
        RevenueData.aggregate([
          { $match: matchQuery },
          {
            $group: {
              _id: { isrc: { $toUpper: { $ifNull: ['$isrc', ''] } }, track: '$track' },
              netEarnings: { $sum: '$netEarnings' },
              grossEarnings: { $sum: '$grossEarnings' },
              quantity: { $sum: '$quantity' },
              stores: { $addToSet: '$store' },
            },
          },
          { $sort: { netEarnings: -1 } },
          { $skip: skip },
          { $limit: limit },
        ]),
        RevenueData.aggregate([
          { $match: matchQuery },
          { $group: { _id: { isrc: { $toUpper: { $ifNull: ['$isrc', ''] } }, track: '$track' } } },
          { $count: 'total' },
        ]),
      ]);

      const isrcs = tracks.map((t) => t._id.isrc).filter(Boolean);
      const releaseInfoMap = {};
      if (isrcs.length) {
        const rels = await Release.find({
          isrc: { $in: isrcs.map((code) => buildIsrcRegex(code)) },
        })
          .select('title slug isrc coverImage artists')
          .populate('artists', 'name')
          .lean();
        rels.forEach((r) => {
          if (r.isrc) releaseInfoMap[r.isrc.toUpperCase()] = r;
        });
      }

      const enriched = tracks.map((t) => {
        const rel = t._id.isrc ? releaseInfoMap[t._id.isrc] || null : null;
        return {
          _id: rel?._id || null,
          isrc: t._id.isrc,
          track: t._id.track || rel?.title || t._id.isrc,
          coverImage: rel?.coverImage || '', // FIX: expose top-level coverImage!
          slug: rel?.slug || '',
          artistNames: (rel?.artists || []).map((a) => a?.name).filter(Boolean).join(', '),
          netEarnings: t.netEarnings,
          quantity: t.quantity,
          stores: (t.stores || []).filter(Boolean),
          release: rel,
        };
      });

      return NextResponse.json({
        tracks: enriched,
        total: total[0]?.total || 0,
        page,
        limit,
      });
    }

    // ─── VIEW: detail (raw paginated rows) ────────────────────────────────────
    if (view === 'detail') {
      const query = {};
      if (isrc) {
        const regex = buildIsrcRegex(isrc);
        const rel = await Release.findOne({ isrc: regex }).select('_id').lean();
        query.$or = rel ? [{ releaseId: rel._id }, { isrc: regex }] : [{ isrc: regex }];
      } else if (releaseId && mongoose.Types.ObjectId.isValid(releaseId)) {
        const rel = await Release.findById(releaseId).select('_id isrc').lean();
        query.$or = rel
          ? [{ releaseId: rel._id }, ...(rel.isrc ? [{ isrc: buildIsrcRegex(rel.isrc) }] : [])]
          : [{ releaseId: new mongoose.Types.ObjectId(releaseId) }];
      }
      if (store) query.store = store;
      if (country) query.country = country;

      const [rows, total, platformBreakdown, countryBreakdown, summary] = await Promise.all([
        RevenueData.find(query).sort({ paymentDate: -1 }).skip(skip).limit(limit).lean(),
        RevenueData.countDocuments(query),
        RevenueData.aggregate([
          { $match: query },
          {
            $group: {
              _id: '$store',
              netEarnings: { $sum: '$netEarnings' },
              quantity: { $sum: '$quantity' },
            },
          },
          { $sort: { netEarnings: -1 } },
        ]),
        RevenueData.aggregate([
          { $match: query },
          {
            $group: {
              _id: '$country',
              netEarnings: { $sum: '$netEarnings' },
              quantity: { $sum: '$quantity' },
            },
          },
          { $sort: { netEarnings: -1 } },
          { $limit: 15 },
        ]),
        RevenueData.aggregate([
          { $match: query },
          {
            $group: {
              _id: null,
              totalNetEarnings: { $sum: '$netEarnings' },
              totalGrossEarnings: { $sum: '$grossEarnings' },
              totalQuantity: { $sum: '$quantity' },
            },
          },
        ]),
      ]);

      let releaseInfo = null;
      if (isrc) {
        releaseInfo = await Release.findOne({ isrc: buildIsrcRegex(isrc) })
          .select('title slug coverImage artists isrc')
          .populate('artists', 'name slug image')
          .lean();
      } else if (releaseId && mongoose.Types.ObjectId.isValid(releaseId)) {
        releaseInfo = await Release.findById(releaseId)
          .select('title slug coverImage artists isrc')
          .populate('artists', 'name slug image')
          .lean();
      }

      return NextResponse.json({
        rows,
        total,
        page,
        limit,
        summary: summary[0] || {},
        platformBreakdown,
        countryBreakdown,
        release: releaseInfo,
      });
    }

    return NextResponse.json({ error: 'Unknown view' }, { status: 400 });
  } catch (error) {
    console.error('[revenue GET] Error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch revenue data', message: error.message },
      { status: 500 }
    );
  }
}
