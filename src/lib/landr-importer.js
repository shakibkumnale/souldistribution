import crypto from 'crypto';
import { parse as parseCsv } from 'papaparse';
import Artist from '@/models/Artist';
import Release from '@/models/Release';
import RevenueData from '@/models/RevenueData';
import StreamData from '@/models/StreamData';
import Pending from '@/models/Pending';
import { generateSlug } from '@/lib/utils';
import {
  SpotifyClient,
  SpotifyRateLimitError,
  normalizeText,
  normalizeCompact,
  extractSpotifyTrackId,
  extractSpotifyArtistId,
  isValidArtistImageUrl,
} from '@/lib/spotify-service';

export const PLACEHOLDER_ARTIST_IMAGE = '/images/placeholder-artist.jpg';

export function buildPlaceholderCoverUrl(title) {
  const label = encodeURIComponent(String(title || 'Release').slice(0, 28));
  return `https://placehold.co/600x600/18181b/a855f7.png?text=${label}`;
}

export function splitArtistNames(value) {
  if (!value) return [];
  return String(value)
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);
}

export function detectLandrCsvType(headers = []) {
  const set = new Set(headers.map(h => String(h || '').trim()));
  if (set.has('ISRC') && set.has('Payment Date')) return 'royalties';
  if (set.has('Id') && set.has('Name') && set.has('# Streams')) return 'trends';
  return 'unknown';
}

export function extractDateFromTrendsFilename(filename = '') {
  const match = String(filename).match(/(\d{8})\d{6}/);
  if (match) {
    const raw = match[1];
    const year = parseInt(raw.slice(0, 4), 10);
    const month = parseInt(raw.slice(4, 6), 10) - 1;
    const day = parseInt(raw.slice(6, 8), 10);
    const d = new Date(Date.UTC(year, month, day));
    if (!isNaN(d.getTime())) return d;
  }
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

export function toUtcMidnightDate(dateInput) {
  if (!dateInput) return null;
  const s = String(dateInput).trim();
  const ymd = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (ymd) {
    return new Date(Date.UTC(parseInt(ymd[1], 10), parseInt(ymd[2], 10) - 1, parseInt(ymd[3], 10)));
  }
  const parsed = new Date(s);
  if (isNaN(parsed.getTime())) return null;
  return new Date(Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate()));
}

export function computeCsvRevenueBaseSignature(row) {
  const isrc = String(row['ISRC'] || '').trim().toUpperCase();
  const payDate = String(row['Payment Date'] || '').trim().slice(0, 10);
  const store = String(row['Store'] || '').trim();
  const storeService = String(row['Store service'] || '').trim();
  const country = String(row['Country of sale or stream'] || '').trim();
  const start = String(row['Start of reporting period'] || '').trim().slice(0, 10);
  const end = String(row['End of reporting period'] || '').trim().slice(0, 10);
  const qty = parseInt(row['Quantity of sales or streams'] || '0', 10) || 0;
  const gross = (parseFloat(row['Gross earnings (USD)'] || '0') || 0).toFixed(10);
  const net = (parseFloat(row['Net earnings (USD)'] || '0') || 0).toFixed(10);
  const shareRaw = row['Share %'];
  const share = (shareRaw !== undefined && shareRaw !== '' ? parseFloat(shareRaw) : 100);
  const shareNorm = (isNaN(share) ? 100 : share).toFixed(4);
  return [isrc, payDate, store, storeService, country, start, end, qty, gross, net, shareNorm].join('|');
}

export function computeDbRevenueBaseSignature(doc) {
  const isrc = String(doc.isrc || '').trim().toUpperCase();
  const payDate = doc.paymentDate ? new Date(doc.paymentDate).toISOString().slice(0, 10) : '';
  const store = String(doc.store || '').trim();
  const storeService = String(doc.storeService || '').trim();
  const country = String(doc.country || '').trim();
  const start = doc.reportingPeriodStart ? new Date(doc.reportingPeriodStart).toISOString().slice(0, 10) : '';
  const end = doc.reportingPeriodEnd ? new Date(doc.reportingPeriodEnd).toISOString().slice(0, 10) : '';
  const qty = Number(doc.quantity || 0) || 0;
  const gross = (Number(doc.grossEarnings || 0) || 0).toFixed(10);
  const net = (Number(doc.netEarnings || 0) || 0).toFixed(10);
  const share = (doc.sharePercentage !== undefined && doc.sharePercentage !== null ? Number(doc.sharePercentage) : 100).toFixed(4);
  return [isrc, payDate, store, storeService, country, start, end, qty, gross, net, share].join('|');
}

export function assignRevenueRowHashes(items, getSig) {
  const counts = new Map();
  return items.map(item => {
    const sig = getSig(item);
    const occ = (counts.get(sig) || 0) + 1;
    counts.set(sig, occ);
    const rowHash = crypto.createHash('sha256').update(`${sig}|#${occ}`).digest('hex');
    return { item, sig, occ, rowHash };
  });
}

export function makeUniqueSlug(baseText, usedSlugs, fallbackPrefix = 'item', fallbackId = '') {
  let base = generateSlug(baseText || '');
  if (!base || base.length < 2) {
    const suffix = String(fallbackId || '').toLowerCase().replace(/[^a-z0-9]/g, '') ||
      crypto.createHash('md5').update(String(baseText || Date.now())).digest('hex').slice(0, 8);
    base = `${fallbackPrefix}-${suffix}`;
  }

  let candidate = base;
  let counter = 2;
  while (usedSlugs.has(candidate)) {
    candidate = `${base}-${counter}`;
    counter++;
  }
  usedSlugs.add(candidate);
  return candidate;
}

/**
 * Loads existing Artists and Releases into memory and coordinates lookups/creations/updates without duplicates.
 */
class CatalogIndex {
  constructor(models = { Artist, Release }) {
    this.ArtistModel = models.Artist;
    this.ReleaseModel = models.Release;

    this.artistsById = new Map();
    this.artistsBySpotifyId = new Map();
    this.artistsByLowerName = new Map();
    this.artistsByCompactName = new Map();
    this.usedArtistSlugs = new Set();

    this.releasesById = new Map();
    this.releasesByIsrc = new Map();
    this.releasesBySpotifyId = new Map();
    this.releasesByLandrId = new Map();
    this.releasesByNormTitle = new Map();
    this.usedReleaseSlugs = new Set();
  }

  async load() {
    const [artists, releases] = await Promise.all([
      this.ArtistModel.find({}).lean(),
      this.ReleaseModel.find({}).lean(),
    ]);

    for (const a of artists) this.indexArtist(a);
    for (const r of releases) this.indexRelease(r);
  }

  indexArtist(artist) {
    const id = artist._id.toString();
    this.artistsById.set(id, artist);
    if (artist.spotifyArtistId) {
      this.artistsBySpotifyId.set(artist.spotifyArtistId, artist);
    }
    if (artist.name) {
      this.artistsByLowerName.set(artist.name.trim().toLowerCase(), artist);
      const compact = normalizeCompact(artist.name);
      if (compact.length >= 2) {
        this.artistsByCompactName.set(compact, artist);
      }
    }
    if (artist.slug) {
      this.usedArtistSlugs.add(artist.slug.toLowerCase());
    }
  }

  indexRelease(release) {
    const id = release._id.toString();
    this.releasesById.set(id, release);
    if (release.isrc) {
      this.releasesByIsrc.set(release.isrc.trim().toUpperCase(), release);
    }
    if (release.spotifyTrackId) {
      this.releasesBySpotifyId.set(release.spotifyTrackId, release);
    }
    if (release.landrTrackId) {
      this.releasesByLandrId.set(String(release.landrTrackId).trim(), release);
    }
    const titlesToIndex = [release.title, release.landrTitle].filter(Boolean);
    for (const t of titlesToIndex) {
      const norm = normalizeText(t);
      if (!norm) continue;
      if (!this.releasesByNormTitle.has(norm)) {
        this.releasesByNormTitle.set(norm, []);
      }
      const list = this.releasesByNormTitle.get(norm);
      const existingIdx = list.findIndex(r => r._id.toString() === id);
      if (existingIdx >= 0) {
        list[existingIdx] = release;
      } else {
        list.push(release);
      }
    }
    if (release.slug) {
      this.usedReleaseSlugs.add(release.slug.toLowerCase());
    }
  }

  findArtist({ spotifyArtistId, name }) {
    if (spotifyArtistId && this.artistsBySpotifyId.has(spotifyArtistId)) {
      return this.artistsBySpotifyId.get(spotifyArtistId);
    }
    if (name) {
      const lower = name.trim().toLowerCase();
      if (this.artistsByLowerName.has(lower)) {
        return this.artistsByLowerName.get(lower);
      }
      const compact = normalizeCompact(name);
      if (compact.length >= 2 && this.artistsByCompactName.has(compact)) {
        return this.artistsByCompactName.get(compact);
      }
    }
    return null;
  }

  getKnownArtistSets() {
    return {
      knownArtistSpotifyIds: new Set(this.artistsBySpotifyId.keys()),
      knownArtistNames: new Set(this.artistsByCompactName.keys()),
    };
  }

  async ensureArtistFromSpotify(stub, fullSpotifyArtist = null, stats = null) {
    const spId = stub?.id || fullSpotifyArtist?.id;
    const name = fullSpotifyArtist?.name || stub?.name;
    if (!name) return null;

    const existing = this.findArtist({ spotifyArtistId: spId, name });
    const spImages = fullSpotifyArtist?.images || [];
    const candidateImg = spImages[0]?.url || stub?.image || '';
    const spImageUrl = isValidArtistImageUrl(candidateImg) ? candidateImg : '';
    const spUrl = fullSpotifyArtist?.external_urls?.spotify || stub?.spotifyUrl || (spId ? `https://open.spotify.com/artist/${spId}` : '');
    const now = new Date();

    if (existing) {
      const updates = {};
      if (spId && !existing.spotifyArtistId) updates.spotifyArtistId = spId;
      if (spUrl && !existing.spotifyUrl) updates.spotifyUrl = spUrl;
      if (stub?.deezerArtistId && !existing.deezerArtistId) updates.deezerArtistId = stub.deezerArtistId;
      if (stub?.deezerUrl && !existing.deezerUrl) updates.deezerUrl = stub.deezerUrl;
      if (spImageUrl && !isValidArtistImageUrl(existing.image)) {
        updates.image = spImageUrl;
      }
      if (fullSpotifyArtist) {
        updates.spotifyData = {
          followers: fullSpotifyArtist.followers?.total ?? existing.spotifyData?.followers ?? 0,
          genres: fullSpotifyArtist.genres || existing.spotifyData?.genres || [],
          popularity: fullSpotifyArtist.popularity ?? existing.spotifyData?.popularity ?? 0,
          images: spImages.length > 0 ? spImages : (existing.spotifyData?.images || []),
          external_urls: fullSpotifyArtist.external_urls || existing.spotifyData?.external_urls,
          uri: fullSpotifyArtist.uri || existing.spotifyData?.uri,
        };
        updates.needsSpotifySync = false;
        updates.metadataSource = 'spotify';
        updates.lastMetadataFetchAt = now;
        updates.followersLastFetchedAt = now;
      }

      if (Object.keys(updates).length > 0) {
        const updated = await this.ArtistModel.findByIdAndUpdate(
          existing._id,
          { $set: updates },
          { new: true }
        ).lean();
        if (updated) {
          this.indexArtist(updated);
          if (stats) stats.updated++;
          return updated;
        }
      }
      if (stats) stats.matched++;
      return existing;
    }

    const slug = makeUniqueSlug(name, this.usedArtistSlugs, 'artist', spId);
    const bio = fullSpotifyArtist
      ? `${name} is an independent artist distributed by Soul Distribution${fullSpotifyArtist.genres?.length ? ` (${fullSpotifyArtist.genres.slice(0, 3).join(', ')})` : ''}.`
      : `${name} is an independent artist distributed by Soul Distribution.`;

    const created = await this.ArtistModel.create({
      name,
      slug,
      bio,
      image: spImageUrl || PLACEHOLDER_ARTIST_IMAGE,
      spotifyUrl: spUrl || undefined,
      spotifyArtistId: spId || undefined,
      deezerArtistId: stub?.deezerArtistId || undefined,
      deezerUrl: stub?.deezerUrl || undefined,
      metadataSource: fullSpotifyArtist ? 'spotify' : (spImageUrl ? 'deezer' : ''),
      lastMetadataFetchAt: fullSpotifyArtist ? now : null,
      followersLastFetchedAt: fullSpotifyArtist ? now : null,
      spotifyData: fullSpotifyArtist ? {
        followers: fullSpotifyArtist.followers?.total ?? 0,
        genres: fullSpotifyArtist.genres || [],
        popularity: fullSpotifyArtist.popularity ?? 0,
        images: spImages,
        external_urls: fullSpotifyArtist.external_urls,
        uri: fullSpotifyArtist.uri,
      } : undefined,
      featured: false,
      needsSpotifySync: !fullSpotifyArtist,
    });

    const plain = created.toObject();
    this.indexArtist(plain);
    if (stats) {
      if (fullSpotifyArtist) stats.createdFromSpotify++;
      else stats.createdFallback++;
    }
    return plain;
  }

  async ensureArtistFromName(name, stats = null) {
    const clean = String(name || '').trim();
    if (!clean) return null;

    const existing = this.findArtist({ name: clean });
    if (existing) {
      if (stats) stats.matched++;
      return existing;
    }

    const slug = makeUniqueSlug(clean, this.usedArtistSlugs, 'artist');
    const created = await this.ArtistModel.create({
      name: clean,
      slug,
      bio: `${clean} is an independent artist distributed by Soul Distribution.`,
      image: PLACEHOLDER_ARTIST_IMAGE,
      featured: false,
      needsSpotifySync: true,
    });

    const plain = created.toObject();
    this.indexArtist(plain);
    if (stats) stats.createdFallback++;
    return plain;
  }

  findReleaseForTrends({ landrTrackId, title }) {
    const cleanId = String(landrTrackId || '').trim();
    if (cleanId && this.releasesByLandrId.has(cleanId)) {
      return { release: this.releasesByLandrId.get(cleanId), matchedBy: 'landrTrackId' };
    }
    if (title) {
      const candidates = this.releasesByNormTitle.get(normalizeText(title)) || [];
      if (candidates.length > 0) {
        // Prefer a release that doesn't already belong to a different landrTrackId
        const unlinked = candidates.find(r => !r.landrTrackId || r.landrTrackId === cleanId);
        if (unlinked) {
          return { release: unlinked, matchedBy: 'title' };
        }
      }
    }
    return { release: null, matchedBy: null };
  }
}

export const ACTIVE_PENDING_STATUS = { $nin: ['resolved', 'failed'] };

function buildReleaseDescription(title, artistNames = []) {
  const names = artistNames.filter(Boolean).join(', ');
  return names
    ? `"${title}" by ${names}, distributed by Soul Distribution.`
    : `"${title}", distributed by Soul Distribution.`;
}

async function resolvePendingTrendsForRelease(catalog, release, models = { Release, StreamData, Pending }) {
  if (!release || !release.title) return 0;
  const pendingTrends = await models.Pending.find({
    landrTrackId: { $exists: true, $ne: '' },
    status: ACTIVE_PENDING_STATUS,
  }).lean();

  if (pendingTrends.length === 0) return 0;
  const releaseNorms = new Set([release.title, release.landrTitle].filter(Boolean).map(normalizeText));
  let resolvedCount = 0;

  for (const p of pendingTrends) {
    if (!releaseNorms.has(normalizeText(p.title))) continue;
    if (release.landrTrackId && p.landrTrackId && release.landrTrackId !== p.landrTrackId) continue;

    if (!release.landrTrackId && p.landrTrackId) {
      const updated = await models.Release.findByIdAndUpdate(
        release._id,
        { $set: { landrTrackId: p.landrTrackId } },
        { new: true }
      ).lean();
      if (updated) {
        release = updated;
        catalog.indexRelease(updated);
      }
    }

    if (p.snapshotData?.date) {
      await models.StreamData.updateOne(
        { releaseId: release._id, date: new Date(p.snapshotData.date) },
        {
          $set: {
            releaseId: release._id,
            landrTrackId: p.landrTrackId || release.landrTrackId || '',
            date: new Date(p.snapshotData.date),
            name: p.title || release.title,
            streams: p.snapshotData.streams || { count: 0, percentage: 0, change: 0, changePercentage: 0 },
            downloads: p.snapshotData.downloads || { count: 0, percentage: 0, change: 0, changePercentage: 0 },
            views: p.snapshotData.views || { count: 0, percentage: 0, change: 0, changePercentage: 0 },
            reportFile: p.snapshotData.reportFile || '',
            updatedAt: new Date(),
          },
          $setOnInsert: { createdAt: new Date() },
        },
        { upsert: true }
      );
    }

    await models.Pending.updateOne(
      { _id: p._id },
      { $set: { status: 'resolved', releaseId: release._id, updatedAt: new Date() } }
    );
    resolvedCount++;
  }

  return resolvedCount;
}

async function upsertPendingRecord(PendingModel, filter, updateFields) {
  await PendingModel.updateOne(
    { ...filter, status: ACTIVE_PENDING_STATUS },
    {
      $set: { ...updateFields, status: 'pending', updatedAt: new Date() },
      $setOnInsert: { createdAt: new Date(), retryCount: 0 },
    },
    { upsert: true }
  );
}

/**
 * Import a LANDR Royalties Detailed Report CSV (yearly or monthly).
 * - Resolves existing releases/artists and auto-creates missing ones via Spotify (ISRC -> UPC -> Track+Artist -> CSV fallback).
 * - Reconciles legacy unhashed RevenueData rows and deduplicates via canonical occurrence-indexed rowHash.
 * - Updates previous RevenueData rows (linking releaseId, updating metadata) without duplicating.
 */
export async function importRoyaltiesReport({
  csvText,
  filename = 'LANDR_RoyaltiesDetailedReport.csv',
  replaceOverlappingDates = false,
  syncSpotify = true,
  timeBudgetMs = 35000,
  spotifyClient = null,
  models = null,
}) {
  const dbModels = models || { Artist, Release, RevenueData, StreamData, Pending };
  const client = spotifyClient || new SpotifyClient();
  const startedAt = Date.now();

  const parsed = parseCsv(csvText, {
    header: true,
    skipEmptyLines: true,
    transformHeader: h => h.trim(),
    transform: v => (typeof v === 'string' ? v.trim() : v),
  });

  const csvType = detectLandrCsvType(parsed.meta?.fields || []);
  if (csvType === 'trends') {
    throw new Error('This file looks like a LANDR Trends Breakdown report. Please upload it in Analytics & Streaming.');
  }

  const rows = parsed.data || [];
  if (rows.length === 0) {
    throw new Error('No data rows found in CSV file.');
  }

  const catalog = new CatalogIndex(dbModels);
  await catalog.load();

  // Group unique ISRCs and collect full metadata across rows (e.g. UPC/Album present on some rows, empty on others)
  const uniqueTracks = new Map();
  const validRows = [];
  let skippedInvalid = 0;

  for (const row of rows) {
    const isrc = String(row['ISRC'] || '').trim().toUpperCase();
    const paymentDate = toUtcMidnightDate(row['Payment Date']);
    if (!isrc || !paymentDate) {
      skippedInvalid++;
      continue;
    }

    validRows.push(row);

    const upc = String(row['UPC'] || '').trim();
    const album = String(row['Album'] || '').trim();
    const trackTitle = String(row['Track'] || '').trim();
    const primaryArtists = splitArtistNames(row['Primary artist(s)']);
    const featuredArtists = splitArtistNames(row['Featured artist(s)']);
    const periodStart = toUtcMidnightDate(row['Start of reporting period']);
    const rowEarliest = periodStart || paymentDate;
    const sharePct = parseFloat(row['Share %'] || '100');

    if (!uniqueTracks.has(isrc)) {
      uniqueTracks.set(isrc, {
        isrc,
        upc,
        album,
        title: trackTitle || album || isrc,
        primaryArtists,
        featuredArtists,
        earliestDate: rowEarliest,
        sharePercentage: isNaN(sharePct) ? 100 : sharePct,
      });
    } else {
      const info = uniqueTracks.get(isrc);
      if (!info.upc && upc) info.upc = upc;
      if (!info.album && album) info.album = album;
      if ((!info.title || info.title === isrc) && trackTitle) info.title = trackTitle;
      if (rowEarliest && (!info.earliestDate || rowEarliest < info.earliestDate)) info.earliestDate = rowEarliest;
      for (const a of primaryArtists) if (!info.primaryArtists.includes(a)) info.primaryArtists.push(a);
      for (const a of featuredArtists) if (!info.featuredArtists.includes(a)) info.featuredArtists.push(a);
    }
  }

  const releaseStats = { matched: 0, createdFromSpotify: 0, createdFallback: 0, updated: 0 };
  const artistStats = { matched: 0, createdFromSpotify: 0, createdFallback: 0, updated: 0 };
  const pendingStats = { queued: 0, resolved: 0, rateLimited: false, retryAfterSeconds: 0 };
  let trendsResolvedFromPending = 0;

  // Phase 1: Identify tracks needing creation or Spotify enrichment
  const tracksToCreate = [];
  const existingReleasesToUpdate = [];

  for (const info of uniqueTracks.values()) {
    const existing = catalog.releasesByIsrc.get(info.isrc);
    if (existing) {
      releaseStats.matched++;
      const patch = {};
      if (info.upc && !existing.upc) patch.upc = info.upc;
      if (info.title && existing.title && normalizeText(info.title) !== normalizeText(existing.title) && !existing.landrTitle) {
        patch.landrTitle = info.title;
      }
      if (Object.keys(patch).length > 0 || existing.needsSpotifySync) {
        existingReleasesToUpdate.push({ release: existing, info, patch });
      }
    } else {
      tracksToCreate.push(info);
    }
  }

  // Resolve tracks on Spotify (ISRC -> UPC -> Track+Artist) within time budget & rate limit guard
  const resolvedTrackPayloads = new Map(); // isrc -> { status, track, reason }
  const spotifyArtistIdsNeeded = new Set();

  const tryResolveTrack = async (info) => {
    if (!syncSpotify || client.rateLimitState) {
      return { status: 'skipped', reason: client.rateLimitState ? 'rate_limited_429' : 'sync_disabled' };
    }
    if (Date.now() - startedAt > timeBudgetMs) {
      return { status: 'skipped', reason: 'time_budget_exceeded' };
    }
    try {
      const res = await client.resolveTrack({
        isrc: info.isrc,
        upc: info.upc,
        title: info.title,
        album: info.album,
        primaryArtists: info.primaryArtists,
        featuredArtists: info.featuredArtists,
      });
      if (res.status === 'found' && res.track) {
        for (const a of res.track.artists || []) {
          if (a.id && !catalog.artistsBySpotifyId.has(a.id)) {
            spotifyArtistIdsNeeded.add(a.id);
          }
        }
        return { status: 'found', track: res.track };
      }
      return { status: 'not_found', reason: 'spotify_not_found' };
    } catch (err) {
      if (err instanceof SpotifyRateLimitError) {
        pendingStats.rateLimited = true;
        pendingStats.retryAfterSeconds = err.retryAfterSeconds;
        return { status: 'skipped', reason: 'rate_limited_429', error: err.message };
      }
      return { status: 'not_found', reason: 'spotify_error', error: err.message };
    }
  };

  for (const info of tracksToCreate) {
    resolvedTrackPayloads.set(info.isrc, await tryResolveTrack(info));
  }
  for (const item of existingReleasesToUpdate) {
    if (item.release.needsSpotifySync) {
      resolvedTrackPayloads.set(item.info.isrc, await tryResolveTrack(item.info));
    }
  }

  // Phase 2: Batch-fetch all needed Spotify artist profiles in minimal requests
  let spotifyArtistsMap = new Map();
  if (spotifyArtistIdsNeeded.size > 0 && !client.rateLimitState && Date.now() - startedAt <= timeBudgetMs) {
    try {
      spotifyArtistsMap = await client.fetchArtistsByIds([...spotifyArtistIdsNeeded]);
    } catch (err) {
      if (err instanceof SpotifyRateLimitError) {
        pendingStats.rateLimited = true;
        pendingStats.retryAfterSeconds = err.retryAfterSeconds;
      }
    }
  }

  // Phase 3a: Update existing releases that gained UPC or Spotify enrichment
  for (const { release, info, patch } of existingReleasesToUpdate) {
    const resolved = resolvedTrackPayloads.get(info.isrc);
    const updates = { ...patch };

    if (resolved?.status === 'found' && resolved.track) {
      const spTrack = resolved.track;
      const artistIds = [];
      for (const stub of spTrack.artists || []) {
        const artistDoc = await catalog.ensureArtistFromSpotify(stub, spotifyArtistsMap.get(stub.id), artistStats);
        if (artistDoc) artistIds.push(artistDoc._id);
      }
      if (artistIds.length > 0) updates.artists = artistIds;
      if (spTrack.coverImage) updates.coverImage = spTrack.coverImage;
      if (spTrack.releaseDate) updates.releaseDate = spTrack.releaseDate;
      if (spTrack.spotifyTrackId) updates.spotifyTrackId = spTrack.spotifyTrackId;
      if (spTrack.spotifyAlbumId) updates.spotifyAlbumId = spTrack.spotifyAlbumId;
      if (spTrack.spotifyUrl) updates.spotifyUrl = spTrack.spotifyUrl;
      if (spTrack.appleMusicUrl) updates.appleMusicUrl = spTrack.appleMusicUrl;
      if (spTrack.duration_ms) updates.duration_ms = spTrack.duration_ms;
      if (spTrack.popularity !== undefined) updates.popularity = spTrack.popularity;
      if (spTrack.type) updates.type = spTrack.type;
      const src = spTrack.source || 'spotify';
      updates.metadataSource = src;
      updates.needsSpotifySync = src !== 'spotify';

      await dbModels.Pending.updateMany(
        { isrc: info.isrc, status: ACTIVE_PENDING_STATUS },
        { $set: { status: 'resolved', releaseId: release._id, updatedAt: new Date() } }
      );
      pendingStats.resolved++;
    }

    if (Object.keys(updates).length > 0) {
      updates.updatedAt = new Date();
      const updatedRel = await dbModels.Release.findByIdAndUpdate(
        release._id,
        { $set: updates },
        { new: true }
      ).lean();
      if (updatedRel) {
        catalog.indexRelease(updatedRel);
        releaseStats.updated++;
      }
    }
  }

  // Phase 3b: Create missing releases & artists
  for (const info of tracksToCreate) {
    const resolved = resolvedTrackPayloads.get(info.isrc);
    let releaseDoc = null;

    if (resolved?.status === 'found' && resolved.track) {
      const spTrack = resolved.track;
      const artistDocs = [];
      for (const stub of spTrack.artists || []) {
        const aDoc = await catalog.ensureArtistFromSpotify(stub, spotifyArtistsMap.get(stub.id), artistStats);
        if (aDoc && !artistDocs.some(d => d._id.toString() === aDoc._id.toString())) {
          artistDocs.push(aDoc);
        }
      }
      // Ensure CSV primary artists exist if Spotify returned empty artists array
      if (artistDocs.length === 0) {
        for (const name of [...info.primaryArtists, ...info.featuredArtists]) {
          const aDoc = await catalog.ensureArtistFromName(name, artistStats);
          if (aDoc && !artistDocs.some(d => d._id.toString() === aDoc._id.toString())) {
            artistDocs.push(aDoc);
          }
        }
      }

      const title = spTrack.title || info.title;
      const landrTitle = (info.title && normalizeText(info.title) !== normalizeText(title)) ? info.title : undefined;
      const slug = makeUniqueSlug(title, catalog.usedReleaseSlugs, 'release', info.isrc);
      const src = spTrack.source || 'spotify';
      const created = await dbModels.Release.create({
        title,
        landrTitle,
        slug,
        description: buildReleaseDescription(title, artistDocs.map(a => a.name)),
        artists: artistDocs.map(a => a._id),
        coverImage: spTrack.coverImage || buildPlaceholderCoverUrl(title),
        releaseDate: spTrack.releaseDate || info.earliestDate || new Date(),
        spotifyUrl: spTrack.spotifyUrl || undefined,
        spotifyTrackId: spTrack.spotifyTrackId || undefined,
        spotifyAlbumId: spTrack.spotifyAlbumId || undefined,
        appleMusicUrl: spTrack.appleMusicUrl || undefined,
        upc: info.upc || undefined,
        duration_ms: spTrack.duration_ms || undefined,
        isrc: info.isrc,
        popularity: spTrack.popularity ?? 0,
        royaltyPercentage: info.sharePercentage ?? 100,
        featured: false,
        type: spTrack.type || 'Single',
        metadataSource: src,
        needsSpotifySync: src !== 'spotify',
      });

      releaseDoc = created.toObject();
      catalog.indexRelease(releaseDoc);
      releaseStats.createdFromSpotify++;

      // Mark any old pending entry resolved
      await dbModels.Pending.updateMany(
        { isrc: info.isrc, status: ACTIVE_PENDING_STATUS },
        { $set: { status: 'resolved', releaseId: releaseDoc._id, updatedAt: new Date() } }
      );
    } else {
      // Fallback creation from CSV so RevenueData & Artists are immediately usable!
      const artistDocs = [];
      for (const name of [...info.primaryArtists, ...info.featuredArtists]) {
        const aDoc = await catalog.ensureArtistFromName(name, artistStats);
        if (aDoc && !artistDocs.some(d => d._id.toString() === aDoc._id.toString())) {
          artistDocs.push(aDoc);
        }
      }
      if (artistDocs.length === 0) {
        const fallbackArtist = await catalog.ensureArtistFromName('Unknown Artist', artistStats);
        if (fallbackArtist) artistDocs.push(fallbackArtist);
      }

      const title = info.title;
      const slug = makeUniqueSlug(title, catalog.usedReleaseSlugs, 'release', info.isrc);
      const created = await dbModels.Release.create({
        title,
        slug,
        description: buildReleaseDescription(title, artistDocs.map(a => a.name)),
        artists: artistDocs.map(a => a._id),
        coverImage: buildPlaceholderCoverUrl(title),
        releaseDate: info.earliestDate || new Date(),
        upc: info.upc || undefined,
        isrc: info.isrc,
        royaltyPercentage: info.sharePercentage ?? 100,
        featured: false,
        type: 'Single',
        metadataSource: 'csv_fallback',
        needsSpotifySync: true,
      });

      releaseDoc = created.toObject();
      catalog.indexRelease(releaseDoc);
      releaseStats.createdFallback++;

      const reason = resolved?.reason || 'spotify_not_found';
      await upsertPendingRecord(
        dbModels.Pending,
        { isrc: info.isrc },
        {
          type: 'royalty_track',
          isrc: info.isrc,
          upc: info.upc || undefined,
          title: info.title,
          album: info.album || undefined,
          primaryArtist: info.primaryArtists.join(', '),
          featuredArtist: info.featuredArtists.join(', '),
          releaseId: releaseDoc._id,
          reason,
          lastError: resolved?.error || undefined,
          nextRetryAfter: reason === 'rate_limited_429'
            ? new Date(Date.now() + (pendingStats.retryAfterSeconds || 60) * 1000)
            : undefined,
        }
      );
      pendingStats.queued++;
    }

    if (releaseDoc) {
      trendsResolvedFromPending += await resolvePendingTrendsForRelease(catalog, releaseDoc, dbModels);
    }
  }

  // Phase 4: Prepare RevenueData documents with canonical occurrence-indexed rowHash
  const hashedRows = assignRevenueRowHashes(validRows, computeCsvRevenueBaseSignature);
  const uniquePaymentDateMap = new Map();
  const docs = hashedRows.map(({ item: row, rowHash }) => {
    const isrc = String(row['ISRC'] || '').trim().toUpperCase();
    const paymentDate = toUtcMidnightDate(row['Payment Date']);
    uniquePaymentDateMap.set(paymentDate.toISOString(), paymentDate);

    const startDate = toUtcMidnightDate(row['Start of reporting period']);
    const endDate = toUtcMidnightDate(row['End of reporting period']);
    const quantity = parseInt(row['Quantity of sales or streams'] || '0', 10) || 0;
    const grossEarnings = parseFloat(row['Gross earnings (USD)'] || '0') || 0;
    const netEarnings = parseFloat(row['Net earnings (USD)'] || '0') || 0;
    const shareRaw = row['Share %'];
    const sharePercentage = shareRaw !== undefined && shareRaw !== '' ? (parseFloat(shareRaw) || 100) : 100;
    const release = catalog.releasesByIsrc.get(isrc);

    return {
      releaseId: release?._id || null,
      isrc,
      paymentDate,
      ...(startDate ? { reportingPeriodStart: startDate } : {}),
      ...(endDate ? { reportingPeriodEnd: endDate } : {}),
      store: row['Store'] || '',
      storeService: row['Store service'] || '',
      country: row['Country of sale or stream'] || '',
      album: row['Album'] || '',
      upc: row['UPC'] || '',
      track: row['Track'] || '',
      primaryArtist: row['Primary artist(s)'] || '',
      featuredArtist: row['Featured artist(s)'] || '',
      quantity,
      grossEarnings,
      netEarnings,
      sharePercentage,
      rowHash,
      reportFile: filename,
      uploadDate: new Date(),
    };
  });

  const uniquePaymentDates = [...uniquePaymentDateMap.values()];
  let inserted = 0;
  let updated = 0;
  let deletedReplaced = 0;

  if (replaceOverlappingDates) {
    const delRes = await dbModels.RevenueData.deleteMany({ paymentDate: { $in: uniquePaymentDates } });
    deletedReplaced = delRes.deletedCount || 0;

    const CHUNK = 500;
    for (let i = 0; i < docs.length; i += CHUNK) {
      const chunk = docs.slice(i, i + CHUNK).map(d => ({ ...d, createdAt: new Date(), updatedAt: new Date() }));
      const res = await dbModels.RevenueData.insertMany(chunk, { ordered: false });
      inserted += res.length;
    }
  } else {
    // Reconcile existing hashed + legacy unhashed RevenueData on overlapping paymentDates
    const existingDocs = await dbModels.RevenueData.find({
      paymentDate: { $in: uniquePaymentDates },
    }).sort({ createdAt: 1, _id: 1 }).lean();

    const existingHashedMap = new Map();
    const unhashedDocs = [];
    for (const d of existingDocs) {
      if (d.rowHash) existingHashedMap.set(d.rowHash, d._id);
      else unhashedDocs.push(d);
    }

    const legacyHashMap = new Map();
    if (unhashedDocs.length > 0) {
      const hashedLegacy = assignRevenueRowHashes(unhashedDocs, computeDbRevenueBaseSignature);
      for (const { item: legacyDoc, rowHash } of hashedLegacy) {
        if (!existingHashedMap.has(rowHash) && !legacyHashMap.has(rowHash)) {
          legacyHashMap.set(rowHash, legacyDoc._id);
        }
      }
    }

    const CHUNK = 500;
    const now = new Date();
    for (let i = 0; i < docs.length; i += CHUNK) {
      const chunk = docs.slice(i, i + CHUNK);
      const ops = chunk.map(doc => {
        const existingId = existingHashedMap.get(doc.rowHash) || legacyHashMap.get(doc.rowHash);
        if (existingId) {
          return {
            updateOne: {
              filter: { _id: existingId },
              update: {
                $set: {
                  releaseId: doc.releaseId,
                  isrc: doc.isrc,
                  album: doc.album,
                  upc: doc.upc,
                  track: doc.track,
                  primaryArtist: doc.primaryArtist,
                  featuredArtist: doc.featuredArtist,
                  rowHash: doc.rowHash,
                  reportFile: doc.reportFile,
                  uploadDate: doc.uploadDate,
                  updatedAt: now,
                },
              },
            },
          };
        }
        const { releaseId, ...docOnInsert } = doc;
        return {
          updateOne: {
            filter: { rowHash: doc.rowHash },
            update: {
              $setOnInsert: { ...docOnInsert, createdAt: now },
              $set: { releaseId: releaseId ?? null, updatedAt: now },
            },
            upsert: true,
          },
        };
      });

      const bulkRes = await dbModels.RevenueData.bulkWrite(ops, { ordered: false });
      inserted += bulkRes.upsertedCount || 0;
      updated += bulkRes.matchedCount || 0;
    }
  }

  // Phase 5: Backfill releaseId on ANY older RevenueData rows in DB where releaseId is null
  let linkedLegacyRows = 0;
  const unlinkedIsrcs = await dbModels.RevenueData.distinct('isrc', { releaseId: null });
  const linkOps = [];
  for (const rawIsrc of unlinkedIsrcs) {
    if (!rawIsrc) continue;
    const rel = catalog.releasesByIsrc.get(String(rawIsrc).trim().toUpperCase());
    if (rel) {
      linkOps.push({
        updateMany: {
          filter: { isrc: rawIsrc, releaseId: null },
          update: { $set: { releaseId: rel._id, updatedAt: new Date() } },
        },
      });
    }
  }
  if (linkOps.length > 0) {
    const linkRes = await dbModels.RevenueData.bulkWrite(linkOps, { ordered: false });
    linkedLegacyRows = linkRes.modifiedCount || 0;
  }

  const totalPending = await dbModels.Pending.countDocuments({ status: ACTIVE_PENDING_STATUS });

  return {
    success: true,
    reportType: 'royalties',
    filename,
    total: rows.length,
    inserted,
    updated,
    skipped: skippedInvalid,
    deletedReplaced,
    linkedLegacyRows,
    releases: releaseStats,
    artists: artistStats,
    trendsResolvedFromPending,
    pending: {
      ...pendingStats,
      totalPending,
    },
    spotifyApiCalls: client.apiCallCount,
    spotifyPermissionError: client.permissionError || null,
    message: `Processed ${rows.length} rows: ${inserted} inserted, ${updated} updated, ${releaseStats.createdFromSpotify + releaseStats.createdFallback} releases created, ${artistStats.createdFromSpotify + artistStats.createdFallback} artists created`,
  };
}

/**
 * Import a LANDR Trends Breakdown CSV (all-time stream snapshot).
 * - Matches releases by landrTrackId -> title (backfilling landrTrackId).
 * - Auto-creates confident Spotify matches (existing DB artist or unique title), queues ambiguous/not_found in Pending.
 * - Upserts StreamData by { releaseId, date } so re-uploading updates existing snapshot cleanly.
 */
export async function importTrendsReport({
  csvText,
  filename = 'LANDR_TrendsBreakdown.csv',
  reportDateRaw = null,
  syncSpotify = true,
  timeBudgetMs = 35000,
  spotifyClient = null,
  models = null,
}) {
  const dbModels = models || { Artist, Release, RevenueData, StreamData, Pending };
  const client = spotifyClient || new SpotifyClient();
  const startedAt = Date.now();

  const parsed = parseCsv(csvText, {
    header: true,
    skipEmptyLines: true,
    transformHeader: h => h.trim(),
    transform: v => (typeof v === 'string' ? v.trim() : v),
  });

  const csvType = detectLandrCsvType(parsed.meta?.fields || []);
  if (csvType === 'royalties') {
    throw new Error('This file looks like a LANDR Royalties Detailed Report. Please upload it in Revenue Reports.');
  }

  const records = parsed.data || [];
  if (records.length === 0) {
    throw new Error('No data rows found in CSV file.');
  }

  const date = (reportDateRaw && toUtcMidnightDate(reportDateRaw)) || extractDateFromTrendsFilename(filename);

  const catalog = new CatalogIndex(dbModels);
  await catalog.load();
  const { knownArtistSpotifyIds, knownArtistNames } = catalog.getKnownArtistSets();

  const stats = {
    inserted: 0,
    updated: 0,
    skipped: 0,
    unmatched: 0,
    releasesMatched: 0,
    releasesBackfilledLandrId: 0,
    releasesCreated: 0,
    artistsCreated: 0,
    pendingQueued: 0,
    rateLimited: false,
    retryAfterSeconds: 0,
  };

  const artistStats = { matched: 0, createdFromSpotify: 0, createdFallback: 0, updated: 0 };
  const streamBulkOps = [];
  const processedReleaseIdsForDate = new Set();

  for (const record of records) {
    const landrTrackId = String(record.Id || '').trim();
    const title = String(record.Name || '').trim();
    if (!landrTrackId || !title) {
      stats.skipped++;
      continue;
    }

    const streamsObj = {
      count: parseInt(record['# Streams'] || '0', 10) || 0,
      percentage: parseFloat(record['Streams %'] || '0') || 0,
      change: parseInt(record['# Streams change'] || '0', 10) || 0,
      changePercentage: parseFloat(record['Streams change %'] || '0') || 0,
    };
    const downloadsObj = {
      count: parseInt(record['# Downloads'] || '0', 10) || 0,
      percentage: parseFloat(record['Downloads %'] || '0') || 0,
      change: parseInt(record['# Downloads change'] || '0', 10) || 0,
      changePercentage: parseFloat(record['Downloads change %'] || '0') || 0,
    };
    const viewsObj = {
      count: parseInt(record['# Views'] || '0', 10) || 0,
      percentage: parseFloat(record['Views %'] || '0') || 0,
      change: parseInt(record['# Views change'] || '0', 10) || 0,
      changePercentage: parseFloat(record['Views change %'] || '0') || 0,
    };

    let { release, matchedBy } = catalog.findReleaseForTrends({ landrTrackId, title });

    if (release) {
      stats.releasesMatched++;
      if (matchedBy === 'title' && !release.landrTrackId) {
        const updatedRel = await dbModels.Release.findByIdAndUpdate(
          release._id,
          { $set: { landrTrackId, updatedAt: new Date() } },
          { new: true }
        ).lean();
        if (updatedRel) {
          release = updatedRel;
          catalog.indexRelease(updatedRel);
          stats.releasesBackfilledLandrId++;
        }
      }
    } else if (syncSpotify && !client.rateLimitState && Date.now() - startedAt <= timeBudgetMs) {
      // Attempt confident Spotify search by track name
      try {
        const spRes = await client.resolveTrendsTrack({
          title,
          knownArtistSpotifyIds,
          knownArtistNames,
        });

        if (spRes.status === 'found' && spRes.track) {
          const spTrack = spRes.track;
          // Check if returned Spotify track or ISRC already exists in DB (just with slightly different title)
          const existingBySp =
            (spTrack.isrc && catalog.releasesByIsrc.get(spTrack.isrc)) ||
            (spTrack.spotifyTrackId && catalog.releasesBySpotifyId.get(spTrack.spotifyTrackId));

          if (existingBySp) {
            const setFields = { updatedAt: new Date() };
            if (!existingBySp.landrTrackId) {
              setFields.landrTrackId = landrTrackId;
              stats.releasesBackfilledLandrId++;
            }
            const updatedRel = await dbModels.Release.findByIdAndUpdate(
              existingBySp._id,
              { $set: setFields },
              { new: true }
            ).lean();
            release = updatedRel || existingBySp;
            catalog.indexRelease(release);
            stats.releasesMatched++;
          } else {
            // Fetch Spotify artists & create Release
            const artistIdsToFetch = (spTrack.artists || [])
              .map(a => a.id)
              .filter(id => id && !catalog.artistsBySpotifyId.has(id));
            let spArtistsMap = new Map();
            if (artistIdsToFetch.length > 0 && !client.rateLimitState) {
              try {
                spArtistsMap = await client.fetchArtistsByIds(artistIdsToFetch);
              } catch (err) {
                if (err instanceof SpotifyRateLimitError) {
                  stats.rateLimited = true;
                  stats.retryAfterSeconds = err.retryAfterSeconds;
                }
              }
            }

            const artistDocs = [];
            for (const stub of spTrack.artists || []) {
              const aDoc = await catalog.ensureArtistFromSpotify(stub, spArtistsMap.get(stub.id), artistStats);
              if (aDoc && !artistDocs.some(d => d._id.toString() === aDoc._id.toString())) {
                artistDocs.push(aDoc);
                if (aDoc.spotifyArtistId) knownArtistSpotifyIds.add(aDoc.spotifyArtistId);
                knownArtistNames.add(normalizeCompact(aDoc.name));
              }
            }

            if (artistDocs.length > 0) {
              const relTitle = spTrack.title || title;
              const slug = makeUniqueSlug(relTitle, catalog.usedReleaseSlugs, 'release', landrTrackId);
              const src = spTrack.source || 'spotify';
              const created = await dbModels.Release.create({
                title: relTitle,
                slug,
                description: buildReleaseDescription(relTitle, artistDocs.map(a => a.name)),
                artists: artistDocs.map(a => a._id),
                coverImage: spTrack.coverImage || buildPlaceholderCoverUrl(relTitle),
                releaseDate: spTrack.releaseDate || date,
                spotifyUrl: spTrack.spotifyUrl || undefined,
                spotifyTrackId: spTrack.spotifyTrackId || undefined,
                spotifyAlbumId: spTrack.spotifyAlbumId || undefined,
                appleMusicUrl: spTrack.appleMusicUrl || undefined,
                landrTrackId,
                duration_ms: spTrack.duration_ms || undefined,
                isrc: spTrack.isrc || undefined,
                popularity: spTrack.popularity ?? 0,
                royaltyPercentage: 100,
                featured: false,
                type: spTrack.type || 'Single',
                metadataSource: src,
                needsSpotifySync: src !== 'spotify',
              });
              release = created.toObject();
              catalog.indexRelease(release);
              stats.releasesCreated++;

              // Link any RevenueData rows matching this ISRC
              if (spTrack.isrc) {
                await dbModels.RevenueData.updateMany(
                  { isrc: spTrack.isrc, releaseId: null },
                  { $set: { releaseId: release._id, updatedAt: new Date() } }
                );
              }
            }
          }
        } else {
          // Queue in Pending with snapshotData so it materializes when Royalties CSV creates the release or admin resolves it
          await upsertPendingRecord(
            dbModels.Pending,
            { landrTrackId },
            {
              type: 'trends_track',
              landrTrackId,
              title,
              reason: spRes.status === 'ambiguous' ? 'ambiguous_spotify_match' : 'release_not_found',
              snapshotData: {
                date,
                streams: streamsObj,
                downloads: downloadsObj,
                views: viewsObj,
                reportFile: filename,
              },
            }
          );
          stats.unmatched++;
          stats.pendingQueued++;
          continue;
        }
      } catch (err) {
        const is429 = err instanceof SpotifyRateLimitError;
        if (is429) {
          stats.rateLimited = true;
          stats.retryAfterSeconds = err.retryAfterSeconds;
        }
        await upsertPendingRecord(
          dbModels.Pending,
          { landrTrackId },
          {
            type: 'trends_track',
            landrTrackId,
            title,
            reason: is429 ? 'rate_limited_429' : 'release_not_found',
            lastError: err.message,
            snapshotData: {
              date,
              streams: streamsObj,
              downloads: downloadsObj,
              views: viewsObj,
              reportFile: filename,
            },
          }
        );
        stats.unmatched++;
        stats.pendingQueued++;
        continue;
      }
    } else {
      const reason = client.rateLimitState
        ? 'rate_limited_429'
        : Date.now() - startedAt > timeBudgetMs
          ? 'time_budget_exceeded'
          : 'release_not_found';

      await upsertPendingRecord(
        dbModels.Pending,
        { landrTrackId },
        {
          type: 'trends_track',
          landrTrackId,
          title,
          reason,
          snapshotData: {
            date,
            streams: streamsObj,
            downloads: downloadsObj,
            views: viewsObj,
            reportFile: filename,
          },
        }
      );
      stats.unmatched++;
      stats.pendingQueued++;
      continue;
    }

    if (!release) {
      stats.unmatched++;
      continue;
    }

    // Resolve any prior pending record for this landrTrackId
    await dbModels.Pending.updateMany(
      { landrTrackId, status: ACTIVE_PENDING_STATUS },
      { $set: { status: 'resolved', releaseId: release._id, updatedAt: new Date() } }
    );

    const releaseIdStr = release._id.toString();
    if (processedReleaseIdsForDate.has(releaseIdStr)) {
      stats.skipped++;
      continue;
    }
    processedReleaseIdsForDate.add(releaseIdStr);

    const now = new Date();
    streamBulkOps.push({
      updateOne: {
        filter: { releaseId: release._id, date },
        update: {
          $set: {
            releaseId: release._id,
            landrTrackId,
            date,
            name: title,
            streams: streamsObj,
            downloads: downloadsObj,
            views: viewsObj,
            reportFile: filename,
            updatedAt: now,
          },
          $setOnInsert: { createdAt: now },
        },
        upsert: true,
      },
    });
  }

  if (streamBulkOps.length > 0) {
    const res = await dbModels.StreamData.bulkWrite(streamBulkOps, { ordered: false });
    stats.inserted = res.upsertedCount || 0;
    stats.updated = res.matchedCount || 0;
  }

  stats.artistsCreated = artistStats.createdFromSpotify + artistStats.createdFallback;
  const totalPending = await dbModels.Pending.countDocuments({ status: ACTIVE_PENDING_STATUS });

  return {
    success: true,
    reportType: 'trends',
    message: `Stream data processed: ${stats.inserted} inserted, ${stats.updated} updated, ${stats.releasesCreated} releases created`,
    reportDate: date.toISOString().split('T')[0],
    total: records.length,
    ...stats,
    totalPending,
    spotifyApiCalls: client.apiCallCount,
    spotifyPermissionError: client.permissionError || null,
  };
}

/**
 * Process a batch of Pending metadata items (Spotify enrichment + Deezer/iTunes fallback).
 */
export async function syncPendingMetadataBatch({
  limit = 15,
  skipIds = [],
  timeBudgetMs = 40000,
  spotifyClient = null,
  models = null,
}) {
  const dbModels = models || { Artist, Release, RevenueData, StreamData, Pending };
  const client = spotifyClient || new SpotifyClient();
  const startedAt = Date.now();

  const catalog = new CatalogIndex(dbModels);
  await catalog.load();
  const { knownArtistSpotifyIds, knownArtistNames } = catalog.getKnownArtistSets();

  const pendingFilter = { status: ACTIVE_PENDING_STATUS };
  if (Array.isArray(skipIds) && skipIds.length > 0) {
    pendingFilter._id = { $nin: skipIds };
  }

  const pendingItems = await dbModels.Pending.find(pendingFilter)
    .sort({ lastAttemptAt: 1, retryCount: 1, createdAt: 1 })
    .limit(limit)
    .lean();

  const stats = {
    processed: 0,
    processedIds: [],
    resolved: 0,
    notFound: 0,
    rateLimited: false,
    retryAfterSeconds: 0,
    artistsEnriched: 0,
  };
  const artistStats = { matched: 0, createdFromSpotify: 0, createdFallback: 0, updated: 0 };

  for (const item of pendingItems) {
    if (client.rateLimitState || Date.now() - startedAt > timeBudgetMs) {
      break;
    }
    stats.processed++;
    stats.processedIds.push(item._id.toString());

    try {
      let spRes = { status: 'not_found', track: null };
      if (item.type === 'trends_track' || (!item.isrc && item.landrTrackId)) {
        // First check if a Release was already created since this pending item was queued
        const foundExisting = catalog.findReleaseForTrends({ landrTrackId: item.landrTrackId, title: item.title });
        if (foundExisting.release) {
          let rel = foundExisting.release;
          if (!rel.landrTrackId && item.landrTrackId) {
            rel = await dbModels.Release.findByIdAndUpdate(
              rel._id,
              { $set: { landrTrackId: item.landrTrackId, updatedAt: new Date() } },
              { new: true }
            ).lean();
            if (rel) catalog.indexRelease(rel);
          }
          await resolvePendingTrendsForRelease(catalog, rel, dbModels);
          stats.resolved++;
          continue;
        }

        spRes = await client.resolveTrendsTrack({
          title: item.title,
          knownArtistSpotifyIds,
          knownArtistNames,
        });
      } else {
        spRes = await client.resolveTrack({
          isrc: item.isrc || '',
          upc: item.upc || '',
          title: item.title || '',
          album: item.album || '',
          primaryArtists: splitArtistNames(item.primaryArtist),
          featuredArtists: splitArtistNames(item.featuredArtist),
        });
      }

      if (spRes.status === 'found' && spRes.track) {
        const spTrack = spRes.track;
        const neededIds = (spTrack.artists || [])
          .map(a => a.id)
          .filter(id => id && !catalog.artistsBySpotifyId.has(id));
        const spArtistsMap = neededIds.length > 0 ? await client.fetchArtistsByIds(neededIds) : new Map();

        const artistDocs = [];
        for (const stub of spTrack.artists || []) {
          const aDoc = await catalog.ensureArtistFromSpotify(stub, spArtistsMap.get(stub.id), artistStats);
          if (aDoc && !artistDocs.some(d => d._id.toString() === aDoc._id.toString())) {
            artistDocs.push(aDoc);
            if (aDoc.spotifyArtistId) knownArtistSpotifyIds.add(aDoc.spotifyArtistId);
            knownArtistNames.add(normalizeCompact(aDoc.name));
          }
        }

        let targetRelease =
          (item.releaseId && catalog.releasesById.get(item.releaseId.toString())) ||
          (item.isrc && catalog.releasesByIsrc.get(item.isrc.toUpperCase())) ||
          (spTrack.spotifyTrackId && catalog.releasesBySpotifyId.get(spTrack.spotifyTrackId));

        if (targetRelease) {
          const src = spTrack.source || 'spotify';
          const updates = {
            title: spTrack.title || targetRelease.title,
            coverImage: spTrack.coverImage || targetRelease.coverImage,
            releaseDate: spTrack.releaseDate || targetRelease.releaseDate,
            spotifyUrl: spTrack.spotifyUrl || targetRelease.spotifyUrl,
            spotifyTrackId: spTrack.spotifyTrackId || targetRelease.spotifyTrackId,
            spotifyAlbumId: spTrack.spotifyAlbumId || targetRelease.spotifyAlbumId,
            appleMusicUrl: spTrack.appleMusicUrl || targetRelease.appleMusicUrl,
            duration_ms: spTrack.duration_ms || targetRelease.duration_ms,
            popularity: spTrack.popularity ?? targetRelease.popularity,
            type: spTrack.type || targetRelease.type,
            metadataSource: src,
            needsSpotifySync: src !== 'spotify',
            updatedAt: new Date(),
          };
          if (artistDocs.length > 0) updates.artists = artistDocs.map(a => a._id);
          if (item.landrTrackId && !targetRelease.landrTrackId) updates.landrTrackId = item.landrTrackId;
          if ((item.isrc || spTrack.isrc) && !targetRelease.isrc) updates.isrc = (item.isrc || spTrack.isrc).toUpperCase();

          targetRelease = await dbModels.Release.findByIdAndUpdate(
            targetRelease._id,
            { $set: updates },
            { new: true }
          ).lean();
          if (targetRelease) catalog.indexRelease(targetRelease);
        } else {
          const relTitle = spTrack.title || item.title;
          const slug = makeUniqueSlug(relTitle, catalog.usedReleaseSlugs, 'release', item.isrc || item.landrTrackId);
          const src = spTrack.source || 'spotify';
          const created = await dbModels.Release.create({
            title: relTitle,
            slug,
            description: buildReleaseDescription(relTitle, artistDocs.map(a => a.name)),
            artists: artistDocs.map(a => a._id),
            coverImage: spTrack.coverImage || buildPlaceholderCoverUrl(relTitle),
            releaseDate: spTrack.releaseDate || new Date(),
            spotifyUrl: spTrack.spotifyUrl || undefined,
            spotifyTrackId: spTrack.spotifyTrackId || undefined,
            spotifyAlbumId: spTrack.spotifyAlbumId || undefined,
            appleMusicUrl: spTrack.appleMusicUrl || undefined,
            landrTrackId: item.landrTrackId || undefined,
            upc: item.upc || undefined,
            duration_ms: spTrack.duration_ms || undefined,
            isrc: (item.isrc || spTrack.isrc || '').toUpperCase() || undefined,
            popularity: spTrack.popularity ?? 0,
            royaltyPercentage: 100,
            featured: false,
            type: spTrack.type || 'Single',
            metadataSource: src,
            needsSpotifySync: src !== 'spotify',
          });
          targetRelease = created.toObject();
          catalog.indexRelease(targetRelease);
        }

        if (targetRelease) {
          if (targetRelease.isrc) {
            await dbModels.RevenueData.updateMany(
              { isrc: targetRelease.isrc, releaseId: null },
              { $set: { releaseId: targetRelease._id, updatedAt: new Date() } }
            );
          }
          await resolvePendingTrendsForRelease(catalog, targetRelease, dbModels);
        }

        await dbModels.Pending.updateOne(
          { _id: item._id },
          { $set: { status: 'resolved', releaseId: targetRelease?._id, updatedAt: new Date() } }
        );
        if (item.isrc) {
          await dbModels.Pending.updateMany(
            { isrc: item.isrc, status: ACTIVE_PENDING_STATUS },
            { $set: { status: 'resolved', releaseId: targetRelease?._id, updatedAt: new Date() } }
          );
        }
        stats.resolved++;
      } else {
        stats.notFound++;
        await dbModels.Pending.updateOne(
          { _id: item._id },
          {
            $inc: { retryCount: 1 },
            $set: {
              reason: spRes.status === 'ambiguous' ? 'ambiguous_spotify_match' : 'spotify_not_found',
              lastAttemptAt: new Date(),
              updatedAt: new Date(),
            },
          }
        );
      }
    } catch (err) {
      if (err instanceof SpotifyRateLimitError) {
        stats.rateLimited = true;
        stats.retryAfterSeconds = err.retryAfterSeconds;
        await dbModels.Pending.updateOne(
          { _id: item._id },
          {
            $set: {
              reason: 'rate_limited_429',
              lastError: err.message,
              lastAttemptAt: new Date(),
              nextRetryAfter: new Date(Date.now() + err.retryAfterSeconds * 1000),
              updatedAt: new Date(),
            },
          }
        );
        break;
      }
      stats.notFound++;
      await dbModels.Pending.updateOne(
        { _id: item._id },
        {
          $inc: { retryCount: 1 },
          $set: {
            lastError: err.message,
            lastAttemptAt: new Date(),
            updatedAt: new Date(),
          },
        }
      );
    }
  }

  // Also enrich any artists flagged with needsSpotifySync that have a spotifyArtistId
  if (!client.rateLimitState && Date.now() - startedAt <= timeBudgetMs) {
    const syncArtists = await dbModels.Artist.find({
      needsSpotifySync: true,
      spotifyArtistId: { $exists: true, $ne: '' },
    }).limit(25).lean();

    if (syncArtists.length > 0) {
      try {
        const spMap = await client.fetchArtistsByIds(syncArtists.map(a => a.spotifyArtistId));
        for (const a of syncArtists) {
          const full = spMap.get(a.spotifyArtistId);
          if (full) {
            await catalog.ensureArtistFromSpotify({ id: a.spotifyArtistId, name: full.name }, full, artistStats);
            stats.artistsEnriched++;
          }
        }
      } catch (err) {
        if (err instanceof SpotifyRateLimitError) {
          stats.rateLimited = true;
          stats.retryAfterSeconds = err.retryAfterSeconds;
        }
      }
    }
  }

  const remainingPending = await dbModels.Pending.countDocuments({ status: ACTIVE_PENDING_STATUS });
  return {
    ...stats,
    remainingPending,
    spotifyApiCalls: client.apiCallCount,
    spotifyPermissionError: client.permissionError || null,
  };
}

/**
 * Manually resolve a specific Pending item using a Spotify Track URL or Track ID.
 */
export async function resolvePendingItemManually({
  pendingId,
  spotifyTrackInput,
  spotifyClient = null,
  models = null,
}) {
  const dbModels = models || { Artist, Release, RevenueData, StreamData, Pending };
  const client = spotifyClient || new SpotifyClient();

  const item = await dbModels.Pending.findById(pendingId).lean();
  if (!item) throw new Error('Pending record not found');

  const trackId = extractSpotifyTrackId(spotifyTrackInput);
  if (!trackId) throw new Error('Please provide a valid Spotify Track URL or 22-character Track ID');

  const spTrack = await client.fetchTrackById(trackId, {
    isrc: item.isrc || '',
    upc: item.upc || '',
    title: item.title || '',
    primaryArtists: splitArtistNames(item.primaryArtist),
    featuredArtists: splitArtistNames(item.featuredArtist),
  });
  if (!spTrack) throw new Error('Track not found on Spotify');

  const catalog = new CatalogIndex(dbModels);
  await catalog.load();

  const neededIds = (spTrack.artists || [])
    .map(a => a.id)
    .filter(id => id && !catalog.artistsBySpotifyId.has(id));
  const spArtistsMap = neededIds.length > 0 ? await client.fetchArtistsByIds(neededIds) : new Map();

  const artistStats = { matched: 0, createdFromSpotify: 0, createdFallback: 0, updated: 0 };
  const artistDocs = [];
  for (const stub of spTrack.artists || []) {
    const aDoc = await catalog.ensureArtistFromSpotify(stub, spArtistsMap.get(stub.id), artistStats);
    if (aDoc && !artistDocs.some(d => d._id.toString() === aDoc._id.toString())) {
      artistDocs.push(aDoc);
    }
  }
  if (artistDocs.length === 0 && (item.primaryArtist || item.featuredArtist)) {
    for (const name of [...splitArtistNames(item.primaryArtist), ...splitArtistNames(item.featuredArtist)]) {
      const aDoc = await catalog.ensureArtistFromSpotify({ id: null, name }, null, artistStats);
      if (aDoc && !artistDocs.some(d => d._id.toString() === aDoc._id.toString())) {
        artistDocs.push(aDoc);
      }
    }
  }

  let targetRelease =
    (item.releaseId && catalog.releasesById.get(item.releaseId.toString())) ||
    (item.isrc && catalog.releasesByIsrc.get(item.isrc.toUpperCase())) ||
    (spTrack.isrc && catalog.releasesByIsrc.get(spTrack.isrc)) ||
    catalog.releasesBySpotifyId.get(spTrack.spotifyTrackId);

  const validSources = ['manual', 'spotify', 'deezer', 'itunes', 'csv_fallback'];
  const src = validSources.includes(spTrack.source) ? spTrack.source : 'manual';

  if (targetRelease) {
    const updates = {
      title: spTrack.title || targetRelease.title,
      coverImage: spTrack.coverImage || targetRelease.coverImage,
      releaseDate: spTrack.releaseDate || targetRelease.releaseDate,
      spotifyUrl: spTrack.spotifyUrl,
      spotifyTrackId: spTrack.spotifyTrackId,
      spotifyAlbumId: spTrack.spotifyAlbumId || targetRelease.spotifyAlbumId,
      appleMusicUrl: spTrack.appleMusicUrl || targetRelease.appleMusicUrl,
      duration_ms: spTrack.duration_ms || targetRelease.duration_ms,
      popularity: spTrack.popularity ?? targetRelease.popularity,
      type: spTrack.type || targetRelease.type,
      metadataSource: src,
      needsSpotifySync: false,
      updatedAt: new Date(),
    };
    if (artistDocs.length > 0) updates.artists = artistDocs.map(a => a._id);
    if (item.landrTrackId && !targetRelease.landrTrackId) updates.landrTrackId = item.landrTrackId;
    if ((item.isrc || spTrack.isrc) && !targetRelease.isrc) updates.isrc = (item.isrc || spTrack.isrc).toUpperCase();

    targetRelease = await dbModels.Release.findByIdAndUpdate(
      targetRelease._id,
      { $set: updates },
      { new: true }
    ).lean();
    if (targetRelease) catalog.indexRelease(targetRelease);
  } else {
    const relTitle = spTrack.title || item.title;
    const slug = makeUniqueSlug(relTitle, catalog.usedReleaseSlugs, 'release', item.isrc || item.landrTrackId || spTrack.spotifyTrackId);
    const created = await dbModels.Release.create({
      title: relTitle,
      slug,
      description: buildReleaseDescription(relTitle, artistDocs.map(a => a.name)),
      artists: artistDocs.map(a => a._id),
      coverImage: spTrack.coverImage || buildPlaceholderCoverUrl(relTitle),
      releaseDate: spTrack.releaseDate || new Date(),
      spotifyUrl: spTrack.spotifyUrl,
      spotifyTrackId: spTrack.spotifyTrackId,
      spotifyAlbumId: spTrack.spotifyAlbumId || undefined,
      appleMusicUrl: spTrack.appleMusicUrl || undefined,
      landrTrackId: item.landrTrackId || undefined,
      upc: item.upc || undefined,
      duration_ms: spTrack.duration_ms || undefined,
      isrc: (item.isrc || spTrack.isrc || '').toUpperCase() || undefined,
      popularity: spTrack.popularity ?? 0,
      royaltyPercentage: 100,
      featured: false,
      type: spTrack.type || 'Single',
      metadataSource: src,
      needsSpotifySync: false,
    });
    targetRelease = created.toObject();
    catalog.indexRelease(targetRelease);
  }

  if (targetRelease) {
    if (targetRelease.isrc) {
      await dbModels.RevenueData.updateMany(
        { isrc: targetRelease.isrc, releaseId: null },
        { $set: { releaseId: targetRelease._id, updatedAt: new Date() } }
      );
    }
    await resolvePendingTrendsForRelease(catalog, targetRelease, dbModels);
  }

  await dbModels.Pending.updateOne(
    { _id: item._id },
    { $set: { status: 'resolved', releaseId: targetRelease?._id, updatedAt: new Date() } }
  );
  if (item.isrc) {
    await dbModels.Pending.updateMany(
      { isrc: item.isrc, status: ACTIVE_PENDING_STATUS },
      { $set: { status: 'resolved', releaseId: targetRelease?._id, updatedAt: new Date() } }
    );
  }

  return {
    success: true,
    release: targetRelease,
    artists: artistDocs,
  };
}

/**
 * Apply enriched metadata fetched for a single artist onto MongoDB without downgrading existing valid images
 * or overwriting positive Spotify followers with zero fallback counts.
 */
async function applyArtistMetadataResult(artist, releases, client, dbModels) {
  const now = new Date();
  const meta = await client.fetchArtistWithFallback({
    spotifyArtistId: artist.spotifyArtistId || artist.spotifyUrl || '',
    deezerArtistId: artist.deezerArtistId || '',
    name: artist.name,
    releases,
  });

  const updates = {
    lastMetadataFetchAt: now,
    updatedAt: now,
  };

  if (meta.spotifyArtistId && !artist.spotifyArtistId) {
    updates.spotifyArtistId = meta.spotifyArtistId;
  }
  if (meta.spotifyUrl && !artist.spotifyUrl) {
    updates.spotifyUrl = meta.spotifyUrl;
  }
  if (meta.deezerArtistId && !artist.deezerArtistId) {
    updates.deezerArtistId = meta.deezerArtistId;
  }
  if (meta.deezerUrl && !artist.deezerUrl) {
    updates.deezerUrl = meta.deezerUrl;
  }

  let imageUpdated = false;
  const currentHasValidImg = isValidArtistImageUrl(artist.image);
  const currentIsCoverFallback = artist.metadataSource === 'release_fallback';
  if (meta.image) {
    const shouldReplaceImage =
      meta.source === 'spotify' ||
      (!currentHasValidImg && isValidArtistImageUrl(meta.image)) ||
      (!currentHasValidImg && meta.source === 'release_fallback') ||
      (currentIsCoverFallback && meta.isPortraitImage) ||
      (artist.image && artist.image.includes('dzcdn.net/images/artist/') && meta.isPortraitImage);

    if (shouldReplaceImage && meta.image !== artist.image) {
      updates.image = meta.image;
      imageUpdated = true;
    }
  }

  let followersUpdated = false;
  const existingSpotifyData = artist.spotifyData || {};
  const nextSpotifyData = {
    followers: existingSpotifyData.followers ?? 0,
    genres: Array.isArray(existingSpotifyData.genres) ? existingSpotifyData.genres : [],
    popularity: existingSpotifyData.popularity ?? 0,
    images: Array.isArray(existingSpotifyData.images) ? existingSpotifyData.images : [],
    external_urls: existingSpotifyData.external_urls,
    uri: existingSpotifyData.uri,
  };

  if (meta.source === 'spotify') {
    if (typeof meta.followers === 'number') {
      nextSpotifyData.followers = meta.followers;
      updates.followersLastFetchedAt = now;
      followersUpdated = true;
    }
    if (meta.genres?.length > 0) nextSpotifyData.genres = meta.genres;
    if (typeof meta.popularity === 'number') nextSpotifyData.popularity = meta.popularity;
    if (meta.images?.length > 0) nextSpotifyData.images = meta.images;
    if (meta.external_urls) nextSpotifyData.external_urls = meta.external_urls;
    if (meta.uri) nextSpotifyData.uri = meta.uri;
    updates.needsSpotifySync = !meta.isPortraitImage;
    updates.metadataSource = 'spotify';
  } else {
    // Public fallback (Spotify oEmbed / Deezer / iTunes / release cover fallback)
    if (
      typeof meta.followers === 'number' &&
      (meta.followers > 0 || typeof existingSpotifyData.followers !== 'number')
    ) {
      nextSpotifyData.followers = meta.followers;
      updates.followersLastFetchedAt = now;
      followersUpdated = true;
    }
    if (nextSpotifyData.genres.length === 0 && meta.genres?.length > 0) {
      nextSpotifyData.genres = meta.genres;
    }
    if (nextSpotifyData.images.length === 0 && meta.images?.length > 0) {
      nextSpotifyData.images = meta.images;
    }
    if (meta.source) updates.metadataSource = meta.source;
    updates.needsSpotifySync = true;
  }

  updates.spotifyData = nextSpotifyData;

  if (
    (!artist.bio || artist.bio.includes('is an independent artist distributed by Soul Distribution')) &&
    nextSpotifyData.genres?.length > 0
  ) {
    updates.bio = `${artist.name} is an independent artist distributed by Soul Distribution (${nextSpotifyData.genres.slice(0, 3).join(', ')}).`;
  }

  const updatedDoc = await dbModels.Artist.findByIdAndUpdate(
    artist._id,
    { $set: updates },
    { new: true }
  ).lean();

  return {
    artist: updatedDoc || { ...artist, ...updates },
    meta,
    imageUpdated,
    followersUpdated,
  };
}

/**
 * Fetch and update latest metadata for one specific artist using their Spotify Artist ID and/or uploaded releases.
 */
export async function syncSingleArtistMetadata({
  artistId,
  spotifyArtistInput = '',
  spotifyClient = null,
  models = null,
}) {
  const dbModels = models || { Artist, Release };
  const client = spotifyClient || new SpotifyClient();

  const artist = await dbModels.Artist.findById(artistId).lean();
  if (!artist) throw new Error('Artist not found');

  const overrideSpId = extractSpotifyArtistId(spotifyArtistInput);
  const artistInput = overrideSpId ? { ...artist, spotifyArtistId: overrideSpId } : artist;

  const releases = await dbModels.Release.find({ artists: artist._id })
    .sort({ popularity: -1, releaseDate: -1 })
    .lean();

  const res = await applyArtistMetadataResult(artistInput, releases, client, dbModels);
  return {
    success: true,
    ...res,
    spotifyPermissionError: client.permissionError || null,
  };
}

/**
 * Batch-update all (or selected) artists' metadata, images, followers, and fetch timestamps (429-safe).
 */
export async function syncArtistsMetadataBatch({
  artistIds = null,
  limit = 15,
  skipIds = [],
  timeBudgetMs = 40000,
  spotifyClient = null,
  models = null,
}) {
  const dbModels = models || { Artist, Release };
  const client = spotifyClient || new SpotifyClient();
  const startedAt = Date.now();

  const filter = {};
  if (Array.isArray(artistIds) && artistIds.length > 0) {
    filter._id = { $in: artistIds };
  } else if (Array.isArray(skipIds) && skipIds.length > 0) {
    filter._id = { $nin: skipIds };
  }

  const targetArtists = await dbModels.Artist.find(filter)
    .sort({ lastMetadataFetchAt: 1, updatedAt: 1 })
    .limit(limit)
    .lean();

  const allArtistsReleases = targetArtists.length > 0
    ? await dbModels.Release.find({ artists: { $in: targetArtists.map(a => a._id) } })
        .sort({ popularity: -1, releaseDate: -1 })
        .lean()
    : [];

  const relsByArtist = new Map();
  for (const r of allArtistsReleases) {
    for (const aid of r.artists || []) {
      const k = String(aid);
      if (!relsByArtist.has(k)) relsByArtist.set(k, []);
      relsByArtist.get(k).push(r);
    }
  }

  const stats = {
    processed: 0,
    processedIds: [],
    updated: 0,
    imagesUpdated: 0,
    followersUpdated: 0,
    rateLimited: false,
    retryAfterSeconds: 0,
  };

  for (const artist of targetArtists) {
    if (client.rateLimitState || Date.now() - startedAt > timeBudgetMs) {
      break;
    }
    stats.processed++;
    stats.processedIds.push(artist._id.toString());

    try {
      const rels = relsByArtist.get(artist._id.toString()) || [];
      const res = await applyArtistMetadataResult(artist, rels, client, dbModels);
      stats.updated++;
      if (res.imageUpdated) stats.imagesUpdated++;
      if (res.followersUpdated) stats.followersUpdated++;
    } catch (err) {
      if (err instanceof SpotifyRateLimitError) {
        stats.rateLimited = true;
        stats.retryAfterSeconds = err.retryAfterSeconds;
        break;
      }
      console.warn(`Artist metadata sync skipped for ${artist.name}:`, err.message);
    }
  }

  const totalArtists = await dbModels.Artist.countDocuments({});
  return {
    ...stats,
    totalArtists,
    remainingCount: Math.max(0, totalArtists - stats.processed - (Array.isArray(skipIds) ? skipIds.length : 0)),
    spotifyPermissionError: client.permissionError || null,
  };
}
