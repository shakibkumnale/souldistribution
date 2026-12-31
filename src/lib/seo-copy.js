import crypto from 'node:crypto';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function stableIndex(seed, modulo) {
  const h = crypto.createHash('sha256').update(String(seed || 'sd')).digest();
  return h.readUInt32BE(0) % Math.max(1, modulo);
}

function formatReadableDate(input) {
  if (!input) return '';
  const d = new Date(input);
  if (Number.isNaN(d.getTime())) return '';
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
}

function formatDuration(ms) {
  const total = Math.round((Number(ms) || 0) / 1000);
  if (total <= 0) return '';
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function joinNames(names = []) {
  const clean = names.map((n) => String(n || '').trim()).filter(Boolean);
  if (clean.length === 0) return '';
  if (clean.length === 1) return clean[0];
  if (clean.length === 2) return `${clean[0]} and ${clean[1]}`;
  return `${clean.slice(0, -1).join(', ')}, and ${clean[clean.length - 1]}`;
}

/**
 * Generates varied, factual, SEO-ready artist bios grounded strictly in known metadata.
 * Avoids identical boilerplate sentences across auto-created artist profiles.
 */
export function buildSeoArtistBio({
  name,
  genres = [],
  sampleTitle = '',
  seed = '',
} = {}) {
  const cleanName = String(name || 'Artist').trim();
  const genreList = (Array.isArray(genres) ? genres : []).filter(Boolean).slice(0, 2);
  const genreText = genreList.join(' and ');
  const pick = stableIndex(`${seed || cleanName}|artist`, 6);
  const releaseBit = sampleTitle ? ` including "${sampleTitle}"` : '';

  const variants = genreText
    ? [
        `Explore ${cleanName}'s ${genreText} catalog${releaseBit} across Spotify, Apple Music, YouTube Music, and 150+ digital stores via Soul Distribution.`,
        `${cleanName} brings ${genreText} releases${releaseBit} to global streaming listeners. Browse official tracks, credits, and profile links on Soul Distribution.`,
        `Listen to ${genreText} artist ${cleanName}${releaseBit}. Stream verified releases worldwide and follow the full discography on Soul Distribution.`,
        `Official Soul Distribution artist hub for ${cleanName}, featuring ${genreText} music${releaseBit} delivered to major streaming services worldwide.`,
        `Discover ${cleanName}'s sound in ${genreText}${releaseBit}. Find latest releases, platform links, and streaming catalog updates right here.`,
        `Follow ${cleanName} for ${genreText} releases${releaseBit}, available across leading global audio platforms through Soul Distribution.`,
      ]
    : [
        `Stream official music from ${cleanName}${releaseBit} on Spotify, Apple Music, YouTube Music, and 150+ global platforms via Soul Distribution.`,
        `Official artist profile for ${cleanName}${releaseBit}. Browse the complete discography, credits, and listening links in one place.`,
        `Discover tracks by ${cleanName}${releaseBit}, delivered to listeners worldwide across major streaming and download stores.`,
        `Explore ${cleanName}'s verified catalog${releaseBit} on Soul Distribution, with direct links to stream across top digital music platforms.`,
        `Listen to independent releases from ${cleanName}${releaseBit}. Stay up to date with new drops, collaborations, and official streaming links.`,
        `Catch up on ${cleanName}'s latest music${releaseBit}, available globally across major streaming services and official artist channels.`,
      ];

  return variants[pick];
}

/**
 * Generates varied, factual, SEO-ready release descriptions grounded strictly in known metadata.
 * Includes real release date, format, duration, genre, collaborators, and ISRC/UPC when present.
 */
export function buildSeoReleaseDescription({
  title,
  artistNames = [],
  type = 'Single',
  releaseDate = null,
  genres = [],
  duration_ms = 0,
  isrc = '',
  upc = '',
  streams = 0,
  seed = '',
} = {}) {
  const cleanTitle = String(title || 'Untitled Release').trim();
  const fmt = String(type || 'Single');
  const fmtLower = fmt.toLowerCase();
  const byText = joinNames(artistNames);
  const dateStr = formatReadableDate(releaseDate);
  const durStr = formatDuration(duration_ms);
  const genreList = (Array.isArray(genres) ? genres : []).filter(Boolean).slice(0, 2);
  const genreStr = genreList.join(' / ');
  const isrcClean = String(isrc || '').trim().toUpperCase();
  const upcClean = String(upc || '').trim();
  const streamNum = Number(streams) || 0;
  const pick = stableIndex(`${seed || cleanTitle}|${isrcClean}|${dateStr}`, 10);

  const metaBits = [];
  if (durStr) metaBits.push(`Runtime ${durStr}`);
  if (isrcClean) metaBits.push(`ISRC ${isrcClean}`);
  if (upcClean) metaBits.push(`UPC ${upcClean}`);
  const metaTail = metaBits.length ? ` (${metaBits.join(' · ')})` : '';

  const milestone =
    streamNum >= 10000
      ? ` The release has crossed ${Math.floor(streamNum / 1000)}K+ tracked streams across partner platforms.`
      : streamNum >= 1000
        ? ` Tracked listener activity has passed ${streamNum.toLocaleString('en-US')} streams.`
        : '';

  const artistClause = byText ? `by ${byText}` : 'from the Soul Distribution catalog';
  const genreLead = genreStr ? `${genreStr} ` : '';
  const dateClause = dateStr ? ` on ${dateStr}` : '';

  const templates = [
    `Released${dateClause}, "${cleanTitle}" is a ${genreLead}${fmtLower} ${artistClause}${metaTail}. Stream it on Spotify, Apple Music, YouTube Music, and 150+ stores worldwide.${milestone}`,
    `Listen to "${cleanTitle}" — a ${genreLead}${fmtLower} ${artistClause}, officially dropped${dateClause}${metaTail}. Available across global digital streaming services.${milestone}`,
    `${byText || 'Soul Distribution'} delivers "${cleanTitle}", a ${genreLead}${fmtLower} unveiled${dateClause}${metaTail}. Explore credits and streaming links on all major platforms.${milestone}`,
    `"${cleanTitle}" brings together ${byText || 'independent artistry'} on a ${genreLead}${fmtLower} issued${dateClause}${metaTail}. Play it now across Spotify, YouTube Music, Apple Music, and JioSaavn.${milestone}`,
    `Out${dateClause}, the ${genreLead}${fmtLower} "${cleanTitle}" ${artistClause} hits major streaming platforms worldwide${metaTail}. Check artist credits, track info, and direct play links.${milestone}`,
    `Explore "${cleanTitle}", a ${genreLead}${fmtLower} ${artistClause} launched${dateClause}${metaTail}. Distributed globally to 150+ music services for seamless listening everywhere.${milestone}`,
    `Official release page for "${cleanTitle}" ${artistClause} — ${genreLead}${fmtLower} published${dateClause}${metaTail}. Stream full audio links and related catalog drops on Soul Distribution.${milestone}`,
    `Dropped${dateClause}, "${cleanTitle}" marks a ${genreLead}${fmtLower} release ${artistClause}${metaTail}. Find verified store links and discography details in one place.${milestone}`,
    `Stream "${cleanTitle}" ${artistClause}, a ${genreLead}${fmtLower} released${dateClause}${metaTail}. Listen across Spotify, Amazon Music, Apple Music, and YouTube Music worldwide.${milestone}`,
    `Discover "${cleanTitle}" — ${byText ? `${byText}'s ` : 'a '}${genreLead}${fmtLower} arriving${dateClause}${metaTail}. Access official catalog details and global streaming links here.${milestone}`,
  ];

  return templates[pick];
}

/**
 * Cleanly caps HTML meta descriptions at <=maxLen characters on a word boundary
 * while preserving the full bio/description on the visible page.
 */
export function truncateMetaDescription(text, maxLen = 155) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  const slice = clean.slice(0, maxLen - 1);
  const lastSpace = slice.lastIndexOf(' ');
  const cut = lastSpace > maxLen * 0.65 ? slice.slice(0, lastSpace) : slice;
  return `${cut.replace(/[,;:\-–—\s]+$/, '')}…`;
}
