import { getSpotifyAccessToken, refreshSpotifyToken } from './spotify-auth';

/**
 * Error thrown when Spotify rate-limits requests (HTTP 429) beyond safe inline wait thresholds.
 */
export class SpotifyRateLimitError extends Error {
  constructor(message, retryAfterSeconds = 30, isQuotaExceeded = false) {
    super(message);
    this.name = 'SpotifyRateLimitError';
    this.status = 429;
    this.retryAfterSeconds = retryAfterSeconds;
    this.isQuotaExceeded = isQuotaExceeded;
  }
}

/**
 * Error thrown when Spotify rejects requests with HTTP 403 (e.g. Feb 2026 Active Premium requirement).
 */
export class SpotifyPermissionError extends Error {
  constructor(message) {
    super(message);
    this.name = 'SpotifyPermissionError';
    this.status = 403;
  }
}

export function sanitizeSearchTerm(str) {
  return String(str || '')
    .replace(/[+\-!(){}[\]^"~*?:\\/]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeText(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFKC')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

export function normalizeCompact(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFKC')
    .replace(/[^\p{L}\p{N}]/gu, '');
}

export function isValidArtistImageUrl(url) {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.includes('placeholder') || trimmed.includes('placehold.co')) return false;
  // Reject Deezer empty-hash placeholder avatars (`artist//` or md5("") = d41d8cd98f00b204e9800998ecf8427e)
  if (trimmed.includes('dzcdn.net/images/artist//') || trimmed.includes('d41d8cd98f00b204e9800998ecf8427e')) {
    return false;
  }
  return true;
}

export function isValidReleaseCoverUrl(url) {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.includes('placeholder') || trimmed.includes('placehold.co')) return false;
  if (trimmed.includes('dzcdn.net/images/cover//') || trimmed.includes('d41d8cd98f00b204e9800998ecf8427e')) {
    return false;
  }
  return true;
}

/**
 * Parse partial release dates ("YYYY", "YYYY-MM", "YYYY-MM-DD", ISO) into a Date.
 */
export function parseSpotifyDate(dateStr, fallbackDate = null) {
  if (!dateStr) return fallbackDate || new Date();
  const s = String(dateStr).trim();
  if (/^\d{4}$/.test(s)) {
    return new Date(`${s}-01-01T00:00:00.000Z`);
  }
  if (/^\d{4}-\d{2}$/.test(s)) {
    return new Date(`${s}-01T00:00:00.000Z`);
  }
  const parsed = new Date(s);
  return isNaN(parsed.getTime()) ? (fallbackDate || new Date()) : parsed;
}

export function mapSpotifyAlbumType(album) {
  if (!album) return 'Single';
  const t = (album.album_type || '').toLowerCase();
  const total = album.total_tracks || 1;
  if (t === 'album' || t === 'compilation') return 'Album';
  if (t === 'ep' || (t === 'single' && total >= 4 && total <= 6)) return 'EP';
  return 'Single';
}

export function formatSpotifyTrack(track, fallbackIsrc = '') {
  if (!track || !track.id) return null;
  const album = track.album || {};
  return {
    source: 'spotify',
    title: track.name,
    spotifyTrackId: track.id,
    spotifyAlbumId: album.id || '',
    spotifyUrl: track.external_urls?.spotify || `https://open.spotify.com/track/${track.id}`,
    coverImage: album.images?.[0]?.url || '',
    releaseDate: parseSpotifyDate(album.release_date),
    duration_ms: track.duration_ms || 0,
    isrc: (track.external_ids?.isrc || fallbackIsrc || '').toUpperCase(),
    popularity: track.popularity ?? 0,
    type: mapSpotifyAlbumType(album),
    albumName: album.name || '',
    artists: (track.artists || []).map(a => ({
      id: a.id,
      name: a.name,
      uri: a.uri || `spotify:artist:${a.id}`,
      spotifyUrl: a.external_urls?.spotify || `https://open.spotify.com/artist/${a.id}`,
    })),
  };
}

function formatDeezerTrack(dz, fallbackIsrc = '') {
  if (!dz || !dz.id || dz.error) return null;
  const rawArtists = Array.isArray(dz.contributors) && dz.contributors.length > 0
    ? dz.contributors
    : (dz.artist ? [dz.artist] : []);

  const seenNames = new Set();
  const artists = [];
  for (const a of rawArtists) {
    if (!a?.name) continue;
    const key = normalizeCompact(a.name);
    if (seenNames.has(key)) continue;
    seenNames.add(key);
    const pic = [a.picture_xl, a.picture_big, a.picture_medium].find(isValidArtistImageUrl) || '';
    artists.push({
      id: null,
      deezerArtistId: a.id ? String(a.id) : '',
      deezerUrl: a.link || '',
      name: a.name,
      image: pic,
    });
  }

  return {
    source: 'deezer',
    title: dz.title || dz.title_short,
    spotifyTrackId: '',
    spotifyAlbumId: '',
    spotifyUrl: '',
    coverImage: dz.album?.cover_xl || dz.album?.cover_big || dz.album?.cover_medium || '',
    releaseDate: parseSpotifyDate(dz.release_date || dz.album?.release_date),
    duration_ms: dz.duration ? Number(dz.duration) * 1000 : 0,
    isrc: (dz.isrc || fallbackIsrc || '').toUpperCase(),
    popularity: 0,
    type: 'Single',
    albumName: dz.album?.title || '',
    artists,
  };
}

function splitItunesArtistNames(artistName = '') {
  return String(artistName || '')
    .split(/\s*(?:,|&|\bfeat\.?\b|\bft\.?\b)\s*/i)
    .map(s => s.trim())
    .filter(Boolean);
}

function formatItunesTrack(item, fallbackIsrc = '', primaryArtists = [], featuredArtists = []) {
  if (!item) return null;
  const rawTitle = item.trackName || item.collectionName?.replace(/\s*-\s*(Single|EP)$/i, '') || '';
  if (!rawTitle) return null;
  const art = item.artworkUrl100
    ? item.artworkUrl100.replace(/\/\d+x\d+bb\./, '/600x600bb.')
    : '';
  const combinedArtists = [...primaryArtists, ...featuredArtists].filter(Boolean);
  const parsedArtists = combinedArtists.length > 0
    ? combinedArtists
    : splitItunesArtistNames(item.artistName);

  return {
    source: 'itunes',
    title: rawTitle,
    spotifyTrackId: '',
    spotifyAlbumId: '',
    spotifyUrl: '',
    appleMusicUrl: item.trackViewUrl || item.collectionViewUrl || '',
    coverImage: art,
    releaseDate: parseSpotifyDate(item.releaseDate),
    duration_ms: item.trackTimeMillis || 0,
    isrc: (fallbackIsrc || '').toUpperCase(),
    popularity: 0,
    type: item.trackCount > 6 ? 'Album' : (item.trackCount >= 4 ? 'EP' : 'Single'),
    albumName: item.collectionName || '',
    artists: parsedArtists.map(name => ({ id: null, name, image: '' })),
  };
}

function defaultSleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Rate-limit-aware catalog metadata client.
 * Queries Spotify first (ISRC -> UPC -> Track+Artist) with pacing, 429 handling, and 403 detection,
 * and falls back cleanly to Deezer (ISRC) and iTunes (UPC / Search) if Spotify is unavailable or restricted.
 */
export class SpotifyClient {
  constructor(options = {}) {
    this.minIntervalMs = options.minIntervalMs ?? 350;
    this.maxWaitRetrySeconds = options.maxWaitRetrySeconds ?? 12;
    this.maxRetries = options.maxRetries ?? 3;
    this.enablePublicFallback = options.enablePublicFallback ?? true;
    this.fetchImpl = options.fetchImpl || fetch;
    this.sleepImpl = options.sleepImpl || defaultSleep;
    this.getToken = options.getToken || getSpotifyAccessToken;
    this.refreshToken = options.refreshToken || refreshSpotifyToken;

    this._lastRequestAt = 0;
    this._queue = Promise.resolve();
    this._trackCache = new Map();
    this._artistCache = new Map();
    this._batchArtistsDisabled = false;
    this.rateLimitState = null;
    this.permissionError = null;
    this.apiCallCount = 0;
  }

  _enqueue(fn) {
    const run = this._queue.then(async () => {
      const now = Date.now();
      const elapsed = now - this._lastRequestAt;
      if (this._lastRequestAt > 0 && elapsed < this.minIntervalMs) {
        await this.sleepImpl(this.minIntervalMs - elapsed);
      }
      this._lastRequestAt = Date.now();
      return fn();
    });
    this._queue = run.catch(() => {});
    return run;
  }

  async request(endpoint, attempt = 0, tokenOverride = null) {
    if (this.permissionError) {
      throw new SpotifyPermissionError(this.permissionError);
    }
    if (this.rateLimitState) {
      throw new SpotifyRateLimitError(
        'Spotify rate limit circuit breaker active',
        this.rateLimitState.retryAfterSeconds,
        this.rateLimitState.isQuotaExceeded
      );
    }

    return this._enqueue(async () => {
      if (this.permissionError) {
        throw new SpotifyPermissionError(this.permissionError);
      }
      if (this.rateLimitState) {
        throw new SpotifyRateLimitError(
          'Spotify rate limit circuit breaker active',
          this.rateLimitState.retryAfterSeconds,
          this.rateLimitState.isQuotaExceeded
        );
      }

      const token = tokenOverride || (await this.getToken());
      this.apiCallCount++;

      const res = await this.fetchImpl(`https://api.spotify.com/v1${endpoint}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (res.status === 401 && attempt === 0) {
        const freshToken = await this.refreshToken();
        return this._rawRequest(endpoint, freshToken);
      }

      if (res.status === 403) {
        let detail = '';
        try { detail = await res.text(); } catch {}
        const msg = detail || 'Spotify API 403 Forbidden';
        // Detect app-level Premium requirement so we stop calling Spotify instead of retrying 90 times
        if (msg.toLowerCase().includes('premium') || !endpoint.startsWith('/artists?ids=')) {
          this.permissionError = msg;
        }
        throw new SpotifyPermissionError(msg);
      }

      if (res.status === 429) {
        const retryHeader = res.headers?.get?.('retry-after');
        const retrySeconds = Math.max(1, parseInt(retryHeader || '5', 10) || 5);
        let bodyText = '';
        try { bodyText = await res.text(); } catch {}
        const isQuotaExceeded = bodyText.includes('QUOTA_EXCEEDED');

        if (!isQuotaExceeded && retrySeconds <= this.maxWaitRetrySeconds && attempt < this.maxRetries) {
          const waitMs = (retrySeconds + 0.5) * 1000;
          await this.sleepImpl(waitMs);
          return this._rawRequestWithRetry(endpoint, attempt + 1);
        }

        this.rateLimitState = { retryAfterSeconds: retrySeconds, isQuotaExceeded };
        throw new SpotifyRateLimitError(
          `Spotify API 429 (retry after ${retrySeconds}s${isQuotaExceeded ? ', QUOTA_EXCEEDED' : ''})`,
          retrySeconds,
          isQuotaExceeded
        );
      }

      if (!res.ok) {
        let detail = '';
        try { detail = await res.text(); } catch {}
        const err = new Error(`Spotify API error ${res.status}: ${detail.slice(0, 200)}`);
        err.status = res.status;
        throw err;
      }

      return res.json();
    });
  }

  async _rawRequest(endpoint, token) {
    this.apiCallCount++;
    const res = await this.fetchImpl(`https://api.spotify.com/v1${endpoint}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });
    if (res.status === 403) {
      let detail = '';
      try { detail = await res.text(); } catch {}
      this.permissionError = detail || 'Spotify API 403 Forbidden';
      throw new SpotifyPermissionError(this.permissionError);
    }
    if (res.status === 429) {
      const retrySeconds = Math.max(1, parseInt(res.headers?.get?.('retry-after') || '5', 10) || 5);
      this.rateLimitState = { retryAfterSeconds: retrySeconds, isQuotaExceeded: false };
      throw new SpotifyRateLimitError(`Spotify API 429 (retry after ${retrySeconds}s)`, retrySeconds, false);
    }
    if (!res.ok) {
      const err = new Error(`Spotify API error ${res.status}`);
      err.status = res.status;
      throw err;
    }
    return res.json();
  }

  async _rawRequestWithRetry(endpoint, attempt) {
    const token = await this.getToken();
    this.apiCallCount++;
    const res = await this.fetchImpl(`https://api.spotify.com/v1${endpoint}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });
    if (res.status === 403) {
      let detail = '';
      try { detail = await res.text(); } catch {}
      this.permissionError = detail || 'Spotify API 403 Forbidden';
      throw new SpotifyPermissionError(this.permissionError);
    }
    if (res.status === 429) {
      const retrySeconds = Math.max(1, parseInt(res.headers?.get?.('retry-after') || '5', 10) || 5);
      let bodyText = '';
      try { bodyText = await res.text(); } catch {}
      const isQuotaExceeded = bodyText.includes('QUOTA_EXCEEDED');
      if (!isQuotaExceeded && retrySeconds <= this.maxWaitRetrySeconds && attempt < this.maxRetries) {
        await this.sleepImpl((retrySeconds + 0.5) * 1000);
        return this._rawRequestWithRetry(endpoint, attempt + 1);
      }
      this.rateLimitState = { retryAfterSeconds: retrySeconds, isQuotaExceeded };
      throw new SpotifyRateLimitError(
        `Spotify API 429 (retry after ${retrySeconds}s)`,
        retrySeconds,
        isQuotaExceeded
      );
    }
    if (!res.ok) {
      const err = new Error(`Spotify API error ${res.status}`);
      err.status = res.status;
      throw err;
    }
    return res.json();
  }

  async _publicJson(url) {
    return this._enqueue(async () => {
      const res = await this.fetchImpl(url);
      if (!res?.ok) return null;
      return res.json();
    });
  }

  async resolveFromPublicCatalog({ isrc = '', upc = '', title = '', primaryArtists = [], featuredArtists = [] }) {
    if (!this.enablePublicFallback) return null;
    const cleanIsrc = String(isrc || '').trim().toUpperCase();
    const cleanUpc = String(upc || '').trim();
    let matched = null;

    // 1. Deezer exact ISRC lookup
    if (cleanIsrc) {
      try {
        const dz = await this._publicJson(`https://api.deezer.com/track/isrc:${encodeURIComponent(cleanIsrc)}`);
        matched = formatDeezerTrack(dz, cleanIsrc);
      } catch {}
    }

    // 2. iTunes exact UPC lookup (also enriches appleMusicUrl even if Deezer already matched!)
    if (cleanUpc) {
      try {
        const it = await this._publicJson(`https://itunes.apple.com/lookup?upc=${encodeURIComponent(cleanUpc)}&entity=song`);
        const results = it?.results || [];
        const targetNorm = normalizeText(title);
        const trackItem =
          results.find(r => r.wrapperType === 'track' && normalizeText(r.trackName) === targetNorm) ||
          results.find(r => r.wrapperType === 'track') ||
          results.find(r => r.wrapperType === 'collection');
        if (trackItem) {
          const itFormatted = formatItunesTrack(trackItem, cleanIsrc, primaryArtists, featuredArtists);
          if (matched && itFormatted?.appleMusicUrl) {
            matched.appleMusicUrl = itFormatted.appleMusicUrl;
          } else if (!matched) {
            matched = itFormatted;
          }
        }
      } catch {}
    }

    // 3. iTunes Track + Artist search fallback
    if (!matched && title && primaryArtists.length > 0) {
      try {
        const term = `${sanitizeSearchTerm(title)} ${sanitizeSearchTerm(primaryArtists[0])}`.trim();
        const it = await this._publicJson(`https://itunes.apple.com/search?term=${encodeURIComponent(term)}&entity=song&limit=5`);
        const results = it?.results || [];
        const expectedArtists = [...primaryArtists, ...featuredArtists].map(normalizeCompact).filter(Boolean);
        const targetNorm = normalizeText(title);
        const targetCompact = normalizeCompact(title);
        const hit = results.find(r => {
          const tNorm = normalizeText(r.trackName);
          const tCompact = normalizeCompact(r.trackName);
          const titleOk = tNorm === targetNorm || tCompact === targetCompact;
          if (!titleOk) return false;
          const artistCompact = normalizeCompact(r.artistName);
          return expectedArtists.some(ea => artistCompact.includes(ea) || ea.includes(artistCompact));
        });
        if (hit) {
          matched = formatItunesTrack(hit, cleanIsrc, primaryArtists, featuredArtists);
        }
      } catch {}
    }

    return matched;
  }

  /**
   * Look up a track on Spotify using ISRC -> UPC -> Track+Artist,
   * automatically falling back to Deezer ISRC / iTunes UPC if Spotify returns 403 or not found.
   */
  async resolveTrack({ isrc = '', upc = '', title = '', album = '', primaryArtists = [], featuredArtists = [] }) {
    const cleanIsrc = String(isrc || '').trim().toUpperCase();
    const cleanUpc = String(upc || '').trim();
    const effectiveTitle = String(title || album || '').trim();
    const cacheKey = cleanIsrc
      ? `isrc:${cleanIsrc}`
      : (cleanUpc ? `upc:${cleanUpc}:${normalizeText(effectiveTitle)}` : `title:${normalizeText(effectiveTitle)}`);

    if (this._trackCache.has(cacheKey)) {
      return this._trackCache.get(cacheKey);
    }

    let matchedTrack = null;

    if (!this.permissionError) {
      try {
        // 1. Exact ISRC search (1 call)
        if (cleanIsrc) {
          const data = await this.request(`/search?type=track&q=${encodeURIComponent(`isrc:${cleanIsrc}`)}&limit=5`);
          const items = data?.tracks?.items || [];
          if (items.length > 0) {
            const exact = items.find(t => t.external_ids?.isrc?.toUpperCase() === cleanIsrc) || items[0];
            matchedTrack = formatSpotifyTrack(exact, cleanIsrc);
          }
        }

        // 2. Fallback: UPC album search -> pick matching track from album tracks
        if (!matchedTrack && cleanUpc) {
          const albumData = await this.request(`/search?type=album&q=${encodeURIComponent(`upc:${cleanUpc}`)}&limit=5`);
          const albumItem = albumData?.albums?.items?.[0];
          if (albumItem?.id) {
            const tracksData = await this.request(`/albums/${albumItem.id}/tracks?limit=50`);
            const albumTracks = tracksData?.items || [];
            if (albumTracks.length > 0) {
              const targetNorm = normalizeText(effectiveTitle);
              const bestTrack =
                albumTracks.find(t => normalizeText(t.name) === targetNorm) ||
                albumTracks.find(t => normalizeCompact(t.name) === normalizeCompact(effectiveTitle)) ||
                (albumTracks.length === 1 ? albumTracks[0] : null);

              if (bestTrack) {
                matchedTrack = formatSpotifyTrack({
                  ...bestTrack,
                  album: albumItem,
                  external_ids: { isrc: cleanIsrc },
                  popularity: 0,
                }, cleanIsrc);
              }
            }
          }
        }

        // 3. Fallback: Track + Primary Artist search with strict verification
        if (!matchedTrack && effectiveTitle && primaryArtists.length > 0) {
          const cleanTitleQ = sanitizeSearchTerm(effectiveTitle);
          const cleanArtistQ = sanitizeSearchTerm(primaryArtists[0]);
          if (cleanTitleQ && cleanArtistQ) {
            const q = `track:${cleanTitleQ} artist:${cleanArtistQ}`;
            const data = await this.request(`/search?type=track&q=${encodeURIComponent(q)}&limit=5`);
            const items = data?.tracks?.items || [];
            const expectedArtists = [...primaryArtists, ...featuredArtists].map(normalizeCompact).filter(Boolean);
            const targetNorm = normalizeText(effectiveTitle);
            const targetCompact = normalizeCompact(effectiveTitle);

            const candidate = items.find(t => {
              const tNorm = normalizeText(t.name);
              const tCompact = normalizeCompact(t.name);
              const titleMatches = tNorm === targetNorm || tCompact === targetCompact;
              if (!titleMatches) return false;

              const spArtists = (t.artists || []).map(a => normalizeCompact(a.name));
              return spArtists.some(sa => expectedArtists.some(ea => sa === ea || sa.includes(ea) || ea.includes(sa)));
            });

            if (candidate) {
              matchedTrack = formatSpotifyTrack(candidate, cleanIsrc);
            }
          }
        }
      } catch (err) {
        if (err instanceof SpotifyRateLimitError) throw err;
        if (!(err instanceof SpotifyPermissionError)) throw err;
        // On 403 Permission Error, fall through to Deezer/iTunes public catalog fallback!
      }
    }

    if (!matchedTrack) {
      matchedTrack = await this.resolveFromPublicCatalog({
        isrc: cleanIsrc,
        upc: cleanUpc,
        title: effectiveTitle,
        primaryArtists,
        featuredArtists,
      });
    }

    const result = matchedTrack ? { status: 'found', track: matchedTrack } : { status: 'not_found', track: null };
    this._trackCache.set(cacheKey, result);
    return result;
  }

  /**
   * Look up a track from LANDR Trends Breakdown using title only.
   * Falls back to iTunes / Deezer title search matched against known DB artists when Spotify is restricted.
   */
  async resolveTrendsTrack({ title = '', knownArtistSpotifyIds = new Set(), knownArtistNames = new Set() }) {
    const cleanTitle = String(title || '').trim();
    const searchTitle = sanitizeSearchTerm(cleanTitle);
    if (!cleanTitle || !searchTitle) return { status: 'not_found', track: null };

    const cacheKey = `trends:${normalizeText(cleanTitle)}`;
    if (this._trackCache.has(cacheKey)) {
      return this._trackCache.get(cacheKey);
    }

    const targetNorm = normalizeText(cleanTitle);
    const targetCompact = normalizeCompact(cleanTitle);

    if (!this.permissionError) {
      try {
        const data = await this.request(`/search?type=track&q=${encodeURIComponent(`track:${searchTitle}`)}&limit=10`);
        const items = data?.tracks?.items || [];
        if (items.length > 0) {
          const exactMatches = items.filter(t => {
            const n = normalizeText(t.name);
            const c = normalizeCompact(t.name);
            return n === targetNorm || c === targetCompact;
          });

          const artistMatched = exactMatches.find(t =>
            (t.artists || []).some(a =>
              knownArtistSpotifyIds.has(a.id) ||
              knownArtistNames.has(normalizeCompact(a.name))
            )
          );

          if (artistMatched) {
            const res = { status: 'found', track: formatSpotifyTrack(artistMatched) };
            this._trackCache.set(cacheKey, res);
            return res;
          }

          if (exactMatches.length === 1 && items.length <= 3) {
            const res = { status: 'found', track: formatSpotifyTrack(exactMatches[0]) };
            this._trackCache.set(cacheKey, res);
            return res;
          }

          const res = { status: exactMatches.length > 0 ? 'ambiguous' : 'not_found', track: null };
          this._trackCache.set(cacheKey, res);
          return res;
        }
      } catch (err) {
        if (err instanceof SpotifyRateLimitError) throw err;
        if (!(err instanceof SpotifyPermissionError)) throw err;
      }
    }

    // Fallback to iTunes Search when Spotify is unavailable/403
    if (this.enablePublicFallback) {
      try {
        const it = await this._publicJson(`https://itunes.apple.com/search?term=${encodeURIComponent(searchTitle)}&entity=song&limit=10`);
        const results = it?.results || [];
        const exactMatches = results.filter(r => {
          const n = normalizeText(r.trackName);
          const c = normalizeCompact(r.trackName);
          return n === targetNorm || c === targetCompact;
        });

        const artistMatched = exactMatches.find(r => {
          const parts = splitItunesArtistNames(r.artistName).map(normalizeCompact);
          return parts.some(p => p.length >= 2 && knownArtistNames.has(p));
        });

        if (artistMatched) {
          const formatted = formatItunesTrack(artistMatched);
          const res = { status: 'found', track: formatted };
          this._trackCache.set(cacheKey, res);
          return res;
        }

        if (exactMatches.length === 1 && results.length <= 3) {
          const formatted = formatItunesTrack(exactMatches[0]);
          const res = { status: 'found', track: formatted };
          this._trackCache.set(cacheKey, res);
          return res;
        }

        const res = { status: exactMatches.length > 0 ? 'ambiguous' : 'not_found', track: null };
        this._trackCache.set(cacheKey, res);
        return res;
      } catch {}
    }

    const res = { status: 'not_found', track: null };
    this._trackCache.set(cacheKey, res);
    return res;
  }

  /**
   * Fetch full artist metadata for a batch of Spotify artist IDs.
   * Skips cleanly if Spotify returned 403 Permission Error.
   */
  async fetchArtistsByIds(artistIds = []) {
    const unique = [...new Set(artistIds.filter(Boolean))];
    const result = new Map();
    if (unique.length === 0 || this.permissionError) return result;

    const toFetch = [];
    for (const id of unique) {
      if (this._artistCache.has(id)) {
        result.set(id, this._artistCache.get(id));
      } else {
        toFetch.push(id);
      }
    }

    if (toFetch.length === 0) return result;

    if (!this._batchArtistsDisabled) {
      for (let i = 0; i < toFetch.length; i += 50) {
        const chunk = toFetch.slice(i, i + 50);
        try {
          const data = await this.request(`/artists?ids=${chunk.join(',')}`);
          for (const artist of data?.artists || []) {
            if (artist?.id) {
              this._artistCache.set(artist.id, artist);
              result.set(artist.id, artist);
            }
          }
        } catch (err) {
          if (err instanceof SpotifyRateLimitError) throw err;
          if (err instanceof SpotifyPermissionError) {
            if (this.permissionError) return result;
            this._batchArtistsDisabled = true;
            break;
          }
          if (err.status === 400 || err.status === 404) {
            this._batchArtistsDisabled = true;
            break;
          }
          throw err;
        }
      }
    }

    for (const id of toFetch) {
      if (result.has(id) || this.permissionError) continue;
      try {
        const artist = await this.request(`/artists/${id}`);
        if (artist?.id) {
          this._artistCache.set(artist.id, artist);
          result.set(artist.id, artist);
        }
      } catch (err) {
        if (err instanceof SpotifyRateLimitError) throw err;
        if (err instanceof SpotifyPermissionError) return result;
        console.warn(`Unable to fetch Spotify artist ${id}:`, err.message);
      }
    }

    return result;
  }

  /**
   * Fetch a single track directly by Spotify Track ID (used for manual resolve).
   * Falls back to Spotify oEmbed + Deezer/iTunes if Web API returns 403 Permission Error.
   */
  async fetchTrackById(trackId, fallbackContext = {}) {
    const clean = String(trackId || '').trim();
    if (!clean) return null;

    if (!this.permissionError) {
      try {
        const data = await this.request(`/tracks/${encodeURIComponent(clean)}`);
        return formatSpotifyTrack(data);
      } catch (err) {
        if (!(err instanceof SpotifyPermissionError)) throw err;
      }
    }

    const spotifyUrl = `https://open.spotify.com/track/${encodeURIComponent(clean)}`;
    const oembed = await this._publicJson(`https://open.spotify.com/oembed?url=${encodeURIComponent(spotifyUrl)}`).catch(() => null);
    const catalogHit = await this.resolveFromPublicCatalog({
      isrc: fallbackContext.isrc || '',
      upc: fallbackContext.upc || '',
      title: oembed?.title || fallbackContext.title || '',
      primaryArtists: fallbackContext.primaryArtists || [],
      featuredArtists: fallbackContext.featuredArtists || [],
    }).catch(() => null);

    if (!oembed?.title && !catalogHit) {
      return null;
    }

    return {
      source: catalogHit?.source || 'manual',
      title: oembed?.title || catalogHit?.title || fallbackContext.title || '',
      spotifyTrackId: clean,
      spotifyAlbumId: '',
      spotifyUrl,
      appleMusicUrl: catalogHit?.appleMusicUrl || '',
      coverImage: catalogHit?.coverImage || oembed?.thumbnail_url || '',
      releaseDate: catalogHit?.releaseDate || new Date(),
      duration_ms: catalogHit?.duration_ms || 0,
      isrc: (catalogHit?.isrc || fallbackContext.isrc || '').toUpperCase(),
      popularity: 0,
      type: catalogHit?.type || 'Single',
      albumName: catalogHit?.albumName || '',
      artists: catalogHit?.artists || [],
    };
  }

  /**
   * Fetch artist metadata + follower count + profile image from Spotify (using spotifyArtistId
   * or discovering it from uploaded releases' spotifyTrackId), automatically falling back on 403/missing
   * to Spotify oEmbed, Deezer ISRC/contributor -> artist lookup, Deezer title-verified search,
   * iTunes genre/artwork lookup, and real uploaded track cover art.
   */
  async fetchArtistWithFallback({
    spotifyArtistId = '',
    deezerArtistId = '',
    name = '',
    releases = [],
  }) {
    let spId = extractSpotifyArtistId(spotifyArtistId) || '';
    const targetNorm = normalizeCompact(name);
    const orderedReleases = Array.isArray(releases) ? releases : [];

    // 1. Discover spotifyArtistId from uploaded tracks if missing and Spotify API is available
    if (!spId && !this.permissionError && !this.rateLimitState) {
      for (const rel of orderedReleases) {
        if (!rel?.spotifyTrackId) continue;
        try {
          const track = await this.request(`/tracks/${encodeURIComponent(rel.spotifyTrackId)}`);
          const match =
            (track?.artists || []).find(a => normalizeCompact(a.name) === targetNorm) ||
            ((track?.artists || []).length === 1 ? track.artists[0] : null);
          if (match?.id) {
            spId = match.id;
            break;
          }
        } catch (err) {
          if (err instanceof SpotifyRateLimitError) throw err;
          if (err instanceof SpotifyPermissionError) break;
        }
      }
    }

    // 2. Fetch full artist profile from Spotify Web API if we have an ID
    let spArtist = null;
    if (spId && !this.permissionError && !this.rateLimitState) {
      try {
        spArtist = await this.request(`/artists/${encodeURIComponent(spId)}`);
      } catch (err) {
        if (err instanceof SpotifyRateLimitError) throw err;
        if (!(err instanceof SpotifyPermissionError)) {
          if (err.status !== 404 && err.status !== 400) throw err;
        }
      }
    }

    if (spArtist?.id) {
      const spImg = spArtist.images?.[0]?.url || '';
      const releaseFallbackCover = orderedReleases.map(r => r.coverImage).find(isValidReleaseCoverUrl) || '';
      return {
        source: 'spotify',
        isPortraitImage: Boolean(spImg),
        spotifyArtistId: spArtist.id,
        spotifyUrl: spArtist.external_urls?.spotify || `https://open.spotify.com/artist/${spArtist.id}`,
        name: spArtist.name || name,
        image: spImg || releaseFallbackCover,
        followers: spArtist.followers?.total ?? null,
        hasLiveFollowers: typeof spArtist.followers?.total === 'number',
        genres: spArtist.genres || [],
        popularity: spArtist.popularity ?? 0,
        images: spArtist.images || [],
        external_urls: spArtist.external_urls || {},
        uri: spArtist.uri || `spotify:artist:${spArtist.id}`,
      };
    }

    // 3. Public catalog fallback (when Spotify Web API returns 403 or ID is missing)
    let oembedImg = '';
    const spUrl = spId ? `https://open.spotify.com/artist/${spId}` : '';
    if (spId && this.enablePublicFallback) {
      const oe = await this._publicJson(
        `https://open.spotify.com/oembed?url=${encodeURIComponent(spUrl)}`
      ).catch(() => null);
      if (isValidArtistImageUrl(oe?.thumbnail_url)) {
        oembedImg = oe.thumbnail_url;
      }
    }

    let dzFull = null;
    let discoveredCover = '';
    if (this.enablePublicFallback) {
      const cleanDzId = String(deezerArtistId || '').trim();
      if (cleanDzId) {
        const res = await this._publicJson(`https://api.deezer.com/artist/${encodeURIComponent(cleanDzId)}`).catch(() => null);
        if (res?.id && !res.error) dzFull = res;
      }

      if (!dzFull) {
        let isrcTries = 0;
        for (const rel of orderedReleases) {
          if (!rel?.isrc || isrcTries >= 4) continue;
          isrcTries++;
          const dz = await this._publicJson(`https://api.deezer.com/track/isrc:${encodeURIComponent(rel.isrc)}`).catch(() => null);
          if (!dz || dz.error) continue;
          if (!discoveredCover) {
            discoveredCover = [dz.album?.cover_xl, dz.album?.cover_big].find(isValidReleaseCoverUrl) || '';
          }
          const candidates = [
            ...(Array.isArray(dz.contributors) ? dz.contributors : []),
            ...(dz.artist ? [dz.artist] : []),
          ];
          const hit = candidates.find(c => {
            const cn = normalizeCompact(c?.name);
            if (!cn || !targetNorm) return false;
            return cn === targetNorm || (targetNorm.length >= 3 && (cn.includes(targetNorm) || targetNorm.includes(cn)));
          });
          if (hit?.id) {
            const full = await this._publicJson(`https://api.deezer.com/artist/${hit.id}`).catch(() => null);
            if (full?.id && !full.error) {
              dzFull = full;
              break;
            }
          }
        }
      }

      // Cross-verified Deezer artist search fallback using release titles
      if (!dzFull && orderedReleases.length > 0 && targetNorm.length >= 2) {
        const sr = await this._publicJson(
          `https://api.deezer.com/search/artist?q=${encodeURIComponent(name)}&limit=5`
        ).catch(() => null);
        const relTitles = new Set(orderedReleases.map(r => normalizeCompact(r.title)).filter(Boolean));
        for (const cand of sr?.data || []) {
          if (normalizeCompact(cand.name) !== targetNorm) continue;
          const top = await this._publicJson(`https://api.deezer.com/artist/${cand.id}/top?limit=25`).catch(() => null);
          const matchesRelease = (top?.data || []).some(t => relTitles.has(normalizeCompact(t.title)));
          if (matchesRelease) {
            dzFull = cand;
            break;
          }
        }
      }
    }

    // Check iTunes UPC for genre + artwork fallback if still missing cover/genres
    const itunesGenres = [];
    if (this.enablePublicFallback) {
      let upcTries = 0;
      for (const rel of orderedReleases) {
        if (!rel?.upc || upcTries >= 2) continue;
        upcTries++;
        const it = await this._publicJson(
          `https://itunes.apple.com/lookup?upc=${encodeURIComponent(rel.upc)}&entity=song`
        ).catch(() => null);
        const trackItem = (it?.results || []).find(r => r.primaryGenreName || r.artworkUrl100);
        if (trackItem?.primaryGenreName && !itunesGenres.includes(trackItem.primaryGenreName)) {
          itunesGenres.push(trackItem.primaryGenreName);
        }
        if (!discoveredCover && trackItem?.artworkUrl100) {
          const art = trackItem.artworkUrl100.replace(/\/\d+x\d+bb\./, '/600x600bb.');
          if (isValidReleaseCoverUrl(art)) discoveredCover = art;
        }
        if (itunesGenres.length > 0 && discoveredCover) break;
      }
    }

    const dzPortrait = dzFull
      ? ([dzFull.picture_xl, dzFull.picture_big, dzFull.picture_medium].find(isValidArtistImageUrl) || '')
      : '';
    const releaseFallbackCover =
      orderedReleases.map(r => r.coverImage).find(isValidReleaseCoverUrl) || discoveredCover || '';

    const image = oembedImg || dzPortrait || releaseFallbackCover;
    const isPortraitImage = Boolean(oembedImg || dzPortrait);
    const source = oembedImg
      ? 'oembed'
      : (dzPortrait ? 'deezer' : (releaseFallbackCover ? 'release_fallback' : (dzFull ? 'deezer' : '')));

    const dzFans = typeof dzFull?.nb_fan === 'number' ? dzFull.nb_fan : null;

    return {
      source,
      isPortraitImage,
      spotifyArtistId: spId || '',
      spotifyUrl: spUrl,
      deezerArtistId: dzFull?.id ? String(dzFull.id) : '',
      deezerUrl: dzFull?.link || '',
      name: dzFull?.name || name,
      image,
      followers: dzFans,
      hasLiveFollowers: typeof dzFans === 'number',
      genres: itunesGenres,
      popularity: null,
      images: image ? [{ url: image, height: 1000, width: 1000 }] : [],
    };
  }
}

export function extractSpotifyTrackId(input) {
  if (!input) return null;
  const s = String(input).trim();
  if (/^[0-9A-Za-z]{22}$/.test(s)) return s;
  if (s.startsWith('spotify:track:')) return s.split(':')[2] || null;
  const match = s.match(/open\.spotify\.com\/(?:intl-[a-z]+\/)?track\/([0-9A-Za-z]{22})/);
  return match ? match[1] : null;
}

export function extractSpotifyArtistId(input) {
  if (!input) return null;
  const s = String(input).trim();
  if (/^[0-9A-Za-z]{22}$/.test(s)) return s;
  if (s.startsWith('spotify:artist:')) return s.split(':')[2] || null;
  const match = s.match(/open\.spotify\.com\/(?:intl-[a-z]+\/)?artist\/([0-9A-Za-z]{22})/);
  return match ? match[1] : null;
}
