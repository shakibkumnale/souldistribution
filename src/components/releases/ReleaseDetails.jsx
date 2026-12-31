'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { Music, Play, Disc3, Calendar, Share2, Check, Globe, Clock } from 'lucide-react';
import MediaPlayer from '@/components/releases/MediaPlayer';
import { formatDate } from '@/lib/utils';

export default function ReleaseDetails({ release, moreReleases = [] }) {
  const [copied, setCopied] = useState(false);

  const mainArtist = release.artists && release.artists.length > 0 ? release.artists[0] : null;
  const hasMultipleArtists = release.artists && release.artists.length > 1;

  const getArtistIdAsString = (artist) => {
    if (!artist) return '';
    if (typeof artist === 'string') return artist;
    if (artist.$oid) return artist.$oid;
    if (artist._id) return typeof artist._id === 'string' ? artist._id : JSON.stringify(artist._id);
    return '';
  };

  const handleShare = async () => {
    const shareData = {
      title: `${release.title} by ${mainArtist?.name || 'Artist'}`,
      text: `Check out "${release.title}" by ${mainArtist?.name || 'Artist'} on Soul Distribution`,
      url: window.location.href,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(window.location.href);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch (error) {
      console.error('Error sharing:', error);
    }
  };

  return (
    <div className="py-8 px-4 md:px-8 max-w-7xl mx-auto">
      <div className="flex flex-col gap-8 md:flex-row">
        {/* Album Cover and Details */}
        <div className="w-full md:w-1/3">
          <div className="sticky top-24 cb-pane p-5 space-y-5">
            <div className="relative aspect-square overflow-hidden rounded-[18px] shadow-md bg-[var(--cb-well)]">
              <Image
                src={release.coverImage || '/images/placeholder-cover.jpg'}
                alt={release.title}
                fill
                className="object-cover"
                priority
                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
              />
            </div>

            <div className="space-y-3">
              <div>
                <h1 className="text-2xl font-bold tracking-tight">{release.title}</h1>
                {mainArtist ? (
                  <div className="mt-1">
                    <Link
                      href={typeof mainArtist === 'object' && mainArtist.slug ? `/artists/${mainArtist.slug}` : '#'}
                      prefetch={false}
                      className="cb-muted font-medium hover:text-[var(--cb-text)] transition-colors"
                    >
                      {typeof mainArtist === 'object' && mainArtist.name ? mainArtist.name : 'Artist'}
                    </Link>

                    {hasMultipleArtists ? (
                      <div className="text-sm cb-faint mt-1">
                        featuring{' '}
                        {release.artists.slice(1).map((artist, index) => (
                          <span key={getArtistIdAsString(artist) || `artist-${index}`}>
                            {typeof artist === 'object' && artist.name ? artist.name : `Artist ${index + 2}`}
                            {index < release.artists.slice(1).length - 1 ? ', ' : ''}
                          </span>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ) : null}
                <div className="flex items-center gap-1.5 text-sm cb-faint mt-2">
                  <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{formatDate(release.releaseDate)}</span>
                </div>
              </div>

              {release.description ? (
                <p className="text-sm cb-muted leading-relaxed">{release.description}</p>
              ) : null}

              {release.type ? (
                <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--cb-well)] px-3 py-1 text-xs font-semibold">
                  <Disc3 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{release.type}</span>
                </div>
              ) : null}

              {/* Compact Release Metadata Grid */}
              <div className="grid grid-cols-2 gap-2.5 pt-1 text-xs">
                <div className="rounded-[14px] bg-[var(--cb-well)] p-3">
                  <span className="cb-faint block">Release Date</span>
                  <b className="mt-0.5 block font-semibold">{formatDate(release.releaseDate)}</b>
                </div>
                <div className="rounded-[14px] bg-[var(--cb-well)] p-3">
                  <span className="cb-faint block">Format</span>
                  <b className="mt-0.5 block font-semibold">{release.type || 'Single'}</b>
                </div>
                {release.isrc ? (
                  <div className="col-span-2 rounded-[14px] bg-[var(--cb-well)] p-3">
                    <span className="cb-faint block">ISRC</span>
                    <b className="mt-0.5 block font-mono font-semibold">{release.isrc}</b>
                  </div>
                ) : null}
                {Number(release.popularity) > 0 ? (
                  <div className="col-span-2 rounded-[14px] bg-[var(--cb-well)] p-3">
                    <div className="flex justify-between">
                      <span className="cb-faint">Spotify Popularity</span>
                      <b className="tabular-nums">{release.popularity} / 100</b>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--cb-glass-2)]">
                      <div
                        className="h-full rounded-full bg-[var(--cb-up)]"
                        style={{ width: `${Math.min(100, Number(release.popularity))}%` }}
                      />
                    </div>
                  </div>
                ) : null}
              </div>

              <div className="flex flex-wrap gap-2.5 pt-2">
                {release.spotifyUrl ? (
                  <Link
                    href={release.spotifyUrl.startsWith('http') ? release.spotifyUrl : `https://open.spotify.com/track/${release.spotifyUrl}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="cb-btn bg-[var(--cb-up-soft)] text-[var(--cb-up)]"
                  >
                    <Music className="w-4 h-4" aria-hidden="true" />
                    Spotify
                  </Link>
                ) : null}

                {release.appleMusicUrl ? (
                  <Link
                    href={release.appleMusicUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="cb-btn"
                  >
                    <Music className="w-4 h-4" aria-hidden="true" />
                    Apple Music
                  </Link>
                ) : null}

                {release.youtubeUrl ? (
                  <Link
                    href={`https://www.youtube.com/watch?v=${release.youtubeUrl}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="cb-btn bg-[var(--cb-down-soft)] text-[var(--cb-down)]"
                  >
                    <Play className="w-4 h-4" aria-hidden="true" />
                    YouTube Music
                  </Link>
                ) : null}

                <button
                  type="button"
                  onClick={handleShare}
                  className="cb-btn cb-btn-ink"
                  aria-label="Share this release"
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4" aria-hidden="true" />
                      Link Copied
                    </>
                  ) : (
                    <>
                      <Share2 className="w-4 h-4" aria-hidden="true" />
                      Share
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Media Player and More Releases */}
        <div className="w-full md:w-2/3 space-y-6">
          <MediaPlayer
            spotifyUri={release.spotifyTrackId}
            youtubeUrl={release.youtubeUrl}
            title={release.title}
          />

          {/* Release Lifecycle Timeline */}
          <div className="cb-pane p-5 sm:p-6">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-bold">
              <Clock className="h-4 w-4 text-[var(--cb-primary)]" aria-hidden="true" />
              <span>Release Highlights</span>
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
              <div className="rounded-[14px] bg-[var(--cb-well)] p-3.5">
                <span className="cb-faint block uppercase tracking-wider text-[10px]">Published</span>
                <b className="mt-1 block text-sm font-semibold">{formatDate(release.releaseDate)}</b>
                <span className="cb-muted mt-0.5 block">Official release date</span>
              </div>
              <div className="rounded-[14px] bg-[var(--cb-well)] p-3.5">
                <span className="cb-faint block uppercase tracking-wider text-[10px]">Distribution</span>
                <b className="mt-1 flex items-center gap-1 text-sm font-semibold">
                  <Globe className="h-3.5 w-3.5 text-[var(--cb-up)]" aria-hidden="true" />
                  <span>150+ DSPs</span>
                </b>
                <span className="cb-muted mt-0.5 block">Delivered globally</span>
              </div>
              <div className="rounded-[14px] bg-[var(--cb-well)] p-3.5">
                <span className="cb-faint block uppercase tracking-wider text-[10px]">Label</span>
                <b className="mt-1 block text-sm font-semibold">Soul Distribution</b>
                <span className="cb-muted mt-0.5 block">Verified catalog drop</span>
              </div>
            </div>
          </div>

          {moreReleases.length > 0 ? (
            <div className="cb-pane p-5 sm:p-6 space-y-4">
              <h2 className="text-xl font-bold">
                More from {typeof mainArtist === 'object' && mainArtist.name ? mainArtist.name : 'This Artist'}
              </h2>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                {moreReleases.map((rel, index) => {
                  const relArtist =
                    rel.artists && rel.artists.length > 0
                      ? typeof rel.artists[0] === 'object'
                        ? rel.artists[0]
                        : { name: 'Artist' }
                      : null;

                  return (
                    <Link
                      key={rel._id ? (typeof rel._id === 'string' ? rel._id : JSON.stringify(rel._id)) : `release-${rel.title}-${index}`}
                      href={`/releases/${rel.slug}`}
                      prefetch={false}
                      className="group block rounded-[16px] bg-[var(--cb-glass-2)] p-2 shadow-[inset_0_0_0_1px_var(--cb-line)] transition-transform duration-300 hover:-translate-y-1"
                    >
                      <div className="relative overflow-hidden rounded-[12px] bg-[var(--cb-well)] aspect-square">
                        <Image
                          src={rel.coverImage || '/images/placeholder-cover.jpg'}
                          alt={rel.title}
                          fill
                          sizes="(max-width: 640px) 50vw, 25vw"
                          className="object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      </div>
                      <h3 className="mt-2 font-semibold text-sm truncate">{rel.title}</h3>
                      {relArtist ? (
                        <p className="text-xs cb-faint truncate">
                          {typeof relArtist === 'object' && relArtist.name ? relArtist.name : 'Artist'}
                        </p>
                      ) : null}
                    </Link>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
