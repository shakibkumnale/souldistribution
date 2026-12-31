import crypto from 'node:crypto';
import { parse as parseCsv } from 'papaparse';

/**
 * Pluggable report format detection, validation, and canonical column normalization.
 * Keeps format-specific column aliases isolated from core import/analytics logic.
 */

export const MAX_CSV_UPLOAD_BYTES = 25 * 1024 * 1024; // 25 MB
export const MAX_JSON_UPLOAD_BYTES = 50 * 1024 * 1024; // 50 MB

export function computeBufferChecksum(textOrBuffer) {
  return crypto.createHash('sha256').update(textOrBuffer).digest('hex');
}

export function validateUploadFile(file, { allowedExtensions = ['.csv'], maxBytes = MAX_CSV_UPLOAD_BYTES } = {}) {
  if (!file) {
    return { ok: false, error: 'No file provided.' };
  }
  const name = String(file.name || '').toLowerCase();
  const hasAllowedExt = allowedExtensions.some((ext) => name.endsWith(ext));
  if (!hasAllowedExt) {
    return {
      ok: false,
      error: `Invalid file type. Allowed: ${allowedExtensions.join(', ')}`,
    };
  }
  if (typeof file.size === 'number' && file.size > maxBytes) {
    const maxMb = Math.round(maxBytes / (1024 * 1024));
    return {
      ok: false,
      error: `File exceeds the ${maxMb} MB safety limit.`,
    };
  }
  if (typeof file.size === 'number' && file.size === 0) {
    return { ok: false, error: 'Uploaded file is empty.' };
  }
  return { ok: true };
}

const ROYALTY_HEADER_ALIASES = {
  'Payment Date': ['payment date', 'payout date', 'date paid'],
  'Start of reporting period': ['start of reporting period', 'period start', 'reporting period start', 'start date'],
  'End of reporting period': ['end of reporting period', 'period end', 'reporting period end', 'end date'],
  Store: ['store', 'platform', 'dsp', 'service'],
  'Store service': ['store service', 'service type', 'sale type', 'stream type'],
  'Country of sale or stream': ['country of sale or stream', 'country', 'territory'],
  Album: ['album', 'release', 'release title'],
  UPC: ['upc', 'barcode'],
  Track: ['track', 'track title', 'title', 'song'],
  ISRC: ['isrc', 'isrc code'],
  'Primary artist(s)': ['primary artist(s)', 'primary artist', 'artist', 'artist(s)'],
  'Featured artist(s)': ['featured artist(s)', 'featured artist', 'featuring'],
  'Quantity of sales or streams': ['quantity of sales or streams', 'quantity', 'units', 'streams'],
  'Gross earnings (USD)': ['gross earnings (usd)', 'gross earnings', 'gross revenue', 'gross (usd)'],
  'Net earnings (USD)': ['net earnings (usd)', 'net earnings', 'net revenue', 'net (usd)', 'earnings'],
  'Share %': ['share %', 'royalty share', 'share percentage', 'split %'],
};

const TRENDS_HEADER_ALIASES = {
  Id: ['id', 'track id', 'landr id'],
  Name: ['name', 'title', 'track'],
  '# Streams': ['# streams', 'streams', 'total streams'],
  '# Downloads': ['# downloads', 'downloads', 'total downloads'],
  '# Views': ['# views', 'views', 'total views'],
};

const ADAPTERS = [
  {
    id: 'landr_royalties_v1',
    kind: 'royalties',
    currency: 'USD',
    matches: (headerSet) =>
      headerSet.has('isrc') &&
      (headerSet.has('payment date') || headerSet.has('payout date') || headerSet.has('start of reporting period')),
    aliases: ROYALTY_HEADER_ALIASES,
    requiredCanonical: ['ISRC', 'Payment Date'],
  },
  {
    id: 'landr_royalties_alt',
    kind: 'royalties',
    currency: 'USD',
    matches: (headerSet) =>
      headerSet.has('isrc') &&
      (headerSet.has('net earnings') || headerSet.has('net earnings (usd)') || headerSet.has('earnings')) &&
      (headerSet.has('store') || headerSet.has('platform') || headerSet.has('dsp')),
    aliases: ROYALTY_HEADER_ALIASES,
    requiredCanonical: ['ISRC'],
  },
  {
    id: 'landr_trends_v1',
    kind: 'trends',
    currency: null,
    matches: (headerSet) =>
      (headerSet.has('id') || headerSet.has('track id')) &&
      (headerSet.has('name') || headerSet.has('title')) &&
      (headerSet.has('# streams') || headerSet.has('streams')),
    aliases: TRENDS_HEADER_ALIASES,
    requiredCanonical: ['Id', 'Name', '# Streams'],
  },
];

export function normalizeStoreName(raw) {
  const s = String(raw || '').trim();
  if (!s) return 'Unknown';
  const low = s.toLowerCase();
  if (low.includes('spotify')) return 'Spotify';
  if (low.includes('apple') || low.includes('itunes')) return low.includes('itunes') ? 'iTunes' : 'Apple Music';
  if (low.includes('youtube')) return low.includes('music') ? 'YouTube Music' : 'YouTube';
  if (low.includes('amazon')) return 'Amazon Music';
  if (low.includes('instagram') || low.includes('facebook') || low.includes('meta')) return s;
  if (low.includes('jiosaavn') || low.includes('saavn')) return 'JioSaavn';
  if (low.includes('gaana')) return 'Gaana';
  if (low.includes('wynk')) return 'Wynk';
  if (low.includes('tiktok')) return 'TikTok';
  if (low.includes('deezer')) return 'Deezer';
  return s;
}

/**
 * Inspect CSV header row, detect adapter format, and return normalized header mapping
 * plus period bounds metadata extracted cleanly from the file.
 */
export function inspectCsvReport(csvText) {
  const preview = parseCsv(String(csvText || '').slice(0, 65536), {
    header: true,
    preview: 5,
    skipEmptyLines: true,
  });

  const rawHeaders = (preview.meta?.fields || []).map((h) => String(h || '').trim());
  const normalizedSet = new Set(rawHeaders.map((h) => h.toLowerCase()));

  const adapter = ADAPTERS.find((a) => a.matches(normalizedSet)) || null;
  if (!adapter) {
    return {
      ok: false,
      format: 'unknown',
      kind: 'unknown',
      rawHeaders,
      warnings: [`Unrecognized CSV headers: ${rawHeaders.slice(0, 10).join(', ')}`],
      canonicalCsvText: csvText,
      headerRemapped: false,
    };
  }

  // Build reverse alias map (lowercased header -> canonical LANDR column name)
  const reverseAlias = new Map();
  for (const [canonical, variants] of Object.entries(adapter.aliases)) {
    for (const v of variants) {
      reverseAlias.set(v.toLowerCase(), canonical);
    }
  }

  let headerRemapped = false;
  const headerMap = rawHeaders.map((h) => {
    const mapped = reverseAlias.get(h.toLowerCase()) || h;
    if (mapped !== h) headerRemapped = true;
    return mapped;
  });

  const canonicalSet = new Set(headerMap);
  const missingRequired = adapter.requiredCanonical.filter((col) => !canonicalSet.has(col));
  const warnings = [];
  if (missingRequired.length > 0) {
    warnings.push(`Missing recommended column(s): ${missingRequired.join(', ')}`);
  }

  // Rewrite only the first header line if aliases needed canonicalization so downstream importer stays uniform
  let canonicalCsvText = csvText;
  if (headerRemapped) {
    const lines = String(csvText).split(/\r?\n/);
    if (lines.length > 0) {
      lines[0] = headerMap.map((h) => (h.includes(',') || h.includes('"') ? `"${h.replace(/"/g, '""')}"` : h)).join(',');
      canonicalCsvText = lines.join('\n');
      warnings.push(`Normalized non-standard column headers using adapter "${adapter.id}".`);
    }
  }

  return {
    ok: missingRequired.length === 0,
    format: adapter.id,
    kind: adapter.kind,
    currency: adapter.currency,
    rawHeaders,
    mappedHeaders: headerMap,
    headerRemapped,
    warnings,
    canonicalCsvText,
  };
}

export function extractPeriodBoundsFromCsv(csvText, startCol = 'Start of reporting period', endCol = 'End of reporting period') {
  const parsed = parseCsv(String(csvText || ''), {
    header: true,
    skipEmptyLines: true,
  });
  let minStart = null;
  let maxEnd = null;
  const rowCount = parsed.data?.length || 0;

  for (const row of parsed.data || []) {
    const sRaw = row[startCol] || row['Payment Date'];
    const eRaw = row[endCol] || row['Payment Date'];
    if (sRaw) {
      const sd = new Date(sRaw);
      if (!Number.isNaN(sd.getTime()) && (!minStart || sd < minStart)) minStart = sd;
    }
    if (eRaw) {
      const ed = new Date(eRaw);
      if (!Number.isNaN(ed.getTime()) && (!maxEnd || ed > maxEnd)) maxEnd = ed;
    }
  }
  return { rowCount, reportingPeriodStart: minStart, reportingPeriodEnd: maxEnd };
}
