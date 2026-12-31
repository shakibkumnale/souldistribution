'use client';

import { useState, useEffect, useMemo } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  Calendar,
  CheckCircle,
  Disc3,
  ExternalLink,
  Grid,
  Instagram,
  List,
  ListMusic,
  Music,
  Users,
  Youtube,
} from 'lucide-react';
import { CorbelSegmented, formatCompactNumber, formatInt } from '@/components/corbel/CorbelPrimitives';
import { CorbelSparkKpiStrip } from '@/components/corbel/CorbelAnalyticsComponents';
import { formatDate } from '@/lib/utils';
import ReleasesGrid from '../releases/ReleasesGrid';
import PublicReleasesTable from '../releases/PublicReleasesTable';
import SpotifyPlaylistGrid from '../spotify/SpotifyPlaylistGrid';
import YouTubeEmbed from '../youtube/YouTubeEmbed';

export default function ArtistProfile({ artist, releases = [] }) {
  const [activeTab, setActiveTab] = useState('releases');
  const [viewMode, setViewMode] = useState('grid');
  const [musicSubTab, setMusicSubTab] = useState('profile');

  const releasesArray = useMemo(
    () => (Array.isArray(releases) ? [...releases].sort((a, b) => new Date(b.releaseDate || 0) - new Date(a.releaseDate || 0)) : []),
    [releases]
  );

  const formattedPlaylists =
    artist.spotifyPlaylists?.map((playlist) => ({
      id: playlist.playlistId,
      title: playlist.title,
      description: playlist.description,
      coverImage: playlist.coverImage || '/images/placeholder-cover.jpg',
      spotifyUrl: `https://open.spotify.com/playlist/${playlist.playlistId}`,
    })) || [];

  const genres = Array.isArray(artist.genres) && artist.genres.length > 0
    ? artist.genres
    : Array.isArray(artist.spotifyData?.genres)
      ? artist.spotifyData.genres
      : [];

  const followers = Number(artist.spotifyData?.followers) || 0;
  const popularity = Number(artist.spotifyData?.popularity) || 0;
  const latestYear = releasesArray[0]?.releaseDate
    ? new Date(releasesArray[0].releaseDate).getFullYear()
    : '—';
  const earliestYear = releasesArray[releasesArray.length - 1]?.releaseDate
    ? new Date(releasesArray[releasesArray.length - 1].releaseDate).getFullYear()
    : '—';

  const tabs = [
    { id: 'releases', label: `Releases (${releasesArray.length})` },
    { id: 'timeline', label: 'Timeline', show: releasesArray.length > 0 },
    { id: 'music', label: 'Music', show: Boolean(artist.spotifyArtistId || formattedPlaylists.length > 0) },
    { id: 'videos', label: 'Videos', show: Boolean(artist.youtubeVideos?.length > 0) },
  ].filter((tab) => tab.show !== false);

  const musicSubTabs = [
    { id: 'profile', label: 'Artist Profile', show: Boolean(artist.spotifyArtistId) },
    { id: 'playlists', label: 'Playlists', show: formattedPlaylists.length > 0 },
  ].filter((tab) => tab.show);

  useEffect(() => {
    if (
      activeTab === 'music' &&
      musicSubTabs.length > 0 &&
      !musicSubTabs.find((tab) => tab.id === musicSubTab)
    ) {
      setMusicSubTab(musicSubTabs[0].id);
    }
  }, [activeTab, musicSubTabs, musicSubTab]);

  return (
    <div className="container mx-auto max-w-7xl space-y-6 px-4 py-6 md:px-6 lg:px-8">
      {/* Artist Hero Header */}
      <div className="cb-pane p-6 md:p-8">
        <div className="flex flex-col items-start gap-6 md:flex-row">
          <div className="relative mx-auto aspect-square w-full max-w-[240px] flex-shrink-0 overflow-hidden rounded-[22px] bg-[var(--cb-well)] shadow-md md:mx-0">
            <Image
              src={artist.image || '/images/placeholder-cover.jpg'}
              alt={artist.name}
              fill
              sizes="(max-width: 768px) 240px, 240px"
              className="object-cover"
              priority
            />
          </div>

          <div className="flex-grow space-y-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-3xl font-bold tracking-tight md:text-4xl">{artist.name}</h1>
              {artist.isVerified ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--cb-up-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--cb-up)]">
                  <CheckCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Verified</span>
                </span>
              ) : null}
              {genres.slice(0, 3).map((g) => (
                <span
                  key={g}
                  className="rounded-full bg-[var(--cb-well)] px-2.5 py-0.5 text-xs font-medium cb-muted capitalize"
                >
                  {g}
                </span>
              ))}
            </div>

            {artist.bio ? (
              <p className="cb-muted whitespace-pre-line text-base leading-relaxed sm:text-lg">
                {artist.bio}
              </p>
            ) : (
              <p className="cb-muted text-base leading-relaxed">
                Official artist catalog distributed worldwide by Soul Distribution across 150+ streaming platforms.
              </p>
            )}

            <div className="flex flex-wrap gap-2.5 pt-2">
              {artist.spotifyUrl ? (
                <Link
                  href={
                    artist.spotifyUrl.startsWith('http')
                      ? artist.spotifyUrl
                      : `https://open.spotify.com/artist/${artist.spotifyUrl}`
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="cb-btn bg-[var(--cb-up-soft)] text-[var(--cb-up)]"
                >
                  <Music className="h-4 w-4" aria-hidden="true" />
                  <span>Spotify</span>
                </Link>
              ) : null}

              {artist.youtubeUrl ? (
                <Link
                  href={artist.youtubeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="cb-btn bg-[var(--cb-down-soft)] text-[var(--cb-down)]"
                >
                  <Youtube className="h-4 w-4" aria-hidden="true" />
                  <span>YouTube</span>
                </Link>
              ) : null}

              {artist.instagramUrl ? (
                <Link
                  href={artist.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="cb-btn"
                >
                  <Instagram className="h-4 w-4" aria-hidden="true" />
                  <span>Instagram</span>
                </Link>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      {/* Corbel Artist Stats Strip */}
      <CorbelSparkKpiStrip
        colsClass="lg:grid-cols-4"
        items={[
          {
            label: 'Total Releases',
            value: releasesArray.length,
            format: formatInt,
            subLabel: 'distributed via Soul',
            progress: Math.min(100, Math.round((releasesArray.length / 20) * 100)),
            highlight: true,
          },
          {
            label: 'Spotify Followers',
            value: followers,
            format: formatCompactNumber,
            subLabel: followers > 0 ? 'live profile metric' : 'syncing soon',
            progress: Math.min(100, followers > 0 ? 75 : 15),
          },
          {
            label: 'Popularity Index',
            value: `${popularity} / 100`,
            subLabel: 'Spotify catalog score',
            progress: popularity,
          },
          {
            label: 'Active Window',
            value:
              earliestYear !== '—' && latestYear !== '—' && earliestYear !== latestYear
                ? `${earliestYear}–${latestYear}`
                : String(latestYear),
            subLabel: `${genres[0] || 'Independent'} catalog`,
            progress: 100,
          },
        ]}
      />

      {/* Tab Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <CorbelSegmented
          tabs
          layoutId="artist-profile-tabs"
          items={tabs}
          value={activeTab}
          onChange={setActiveTab}
          label="Artist profile sections"
        />

        {activeTab === 'releases' && releasesArray.length > 0 ? (
          <div className="flex rounded-full bg-[var(--cb-well)] p-1">
            <button
              type="button"
              className={`flex min-h-[36px] min-w-[40px] items-center justify-center rounded-full px-3 transition-colors ${
                viewMode === 'grid'
                  ? 'bg-[var(--cb-pill)] text-[var(--cb-on-pill)]'
                  : 'cb-muted hover:text-[var(--cb-text)]'
              }`}
              onClick={() => setViewMode('grid')}
              title="Grid view"
              aria-label="Grid view"
              aria-pressed={viewMode === 'grid'}
            >
              <Grid className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              className={`flex min-h-[36px] min-w-[40px] items-center justify-center rounded-full px-3 transition-colors ${
                viewMode === 'table'
                  ? 'bg-[var(--cb-pill)] text-[var(--cb-on-pill)]'
                  : 'cb-muted hover:text-[var(--cb-text)]'
              }`}
              onClick={() => setViewMode('table')}
              title="Table view"
              aria-label="Table view"
              aria-pressed={viewMode === 'table'}
            >
              <List className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ) : null}
      </div>

      {/* Main Content */}
      <div className="cb-pane p-5 sm:p-6">
        {activeTab === 'releases' ? (
          releasesArray.length > 0 ? (
            <>
              <h2 className="sr-only">Releases</h2>
              {viewMode === 'grid' ? (
                <ReleasesGrid releases={releasesArray} />
              ) : (
                <PublicReleasesTable releases={releasesArray} />
              )}
            </>
          ) : (
            <div className="py-12 text-center cb-muted">
              <h2 className="sr-only">Releases</h2>
              <Music className="mx-auto mb-3 h-12 w-12 opacity-50" aria-hidden="true" />
              <p className="text-lg font-medium">No releases yet.</p>
              <p className="cb-faint mt-1 text-sm">Check back soon for new music from this artist.</p>
            </div>
          )
        ) : null}

        {/* Chronological Discography Timeline */}
        {activeTab === 'timeline' ? (
          <div className="space-y-4">
            <h2 className="flex items-center gap-2 text-xl font-bold">
              <Calendar className="h-5 w-5 text-[var(--cb-primary)]" aria-hidden="true" />
              <span>Release Timeline</span>
            </h2>
            <ol className="relative ml-3 space-y-5 border-l border-[var(--cb-line-2)] pl-6">
              {releasesArray.map((rel, idx) => (
                <li key={rel._id || rel.slug || idx} className="relative">
                  <span
                    className="absolute -left-[31px] top-4 h-3 w-3 rounded-full border-2 border-[var(--cb-surface)] bg-[var(--cb-primary)]"
                    aria-hidden="true"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-4 rounded-[18px] bg-[var(--cb-well)] p-4">
                    <div className="flex min-w-0 items-center gap-3.5">
                      <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-[var(--cb-line)] bg-[var(--cb-surface)]">
                        <Image
                          src={rel.coverImage || '/images/placeholder-cover.jpg'}
                          alt={rel.title}
                          fill
                          sizes="56px"
                          className="object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="cb-faint text-xs font-medium">{formatDate(rel.releaseDate)}</p>
                        <h3 className="truncate text-base font-bold">{rel.title}</h3>
                        <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-[var(--cb-glass-2)] px-2.5 py-0.5 text-[11px] font-semibold cb-muted">
                          <Disc3 className="h-3 w-3" aria-hidden="true" />
                          <span>{rel.type || 'Single'}</span>
                        </span>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {rel.spotifyTrackId ? (
                        <a
                          href={`https://open.spotify.com/track/${rel.spotifyTrackId}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="cb-btn cb-btn-sm h-9"
                        >
                          <span>Spotify</span>
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      ) : null}
                      <Link
                        href={`/releases/${rel.slug}`}
                        prefetch={false}
                        className="cb-btn cb-btn-ink cb-btn-sm h-9"
                      >
                        Details
                      </Link>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        ) : null}

        {activeTab === 'music' ? (
          <div className="space-y-6">
            {musicSubTabs.length > 1 ? (
              <CorbelSegmented
                small
                layoutId="artist-music-subtabs"
                items={musicSubTabs.map((t) => ({ id: t.id, label: t.label }))}
                value={musicSubTab}
                onChange={setMusicSubTab}
                label="Music subsections"
              />
            ) : null}

            {musicSubTab === 'profile' && artist.spotifyArtistId ? (
              <div className="space-y-4">
                <h2 className="flex items-center gap-2 text-xl font-bold">
                  <Music className="h-5 w-5 text-[var(--cb-up)]" aria-hidden="true" />
                  <span>Artist Profile</span>
                </h2>
                <div className="h-[380px] w-full overflow-hidden rounded-[16px]">
                  <iframe
                    src={`https://open.spotify.com/embed/artist/${artist.spotifyArtistId}?utm_source=generator`}
                    title={`${artist.name} on Spotify`}
                    width="100%"
                    height="380"
                    frameBorder="0"
                    allowFullScreen
                    allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                    loading="lazy"
                    className="bg-transparent"
                  />
                </div>
              </div>
            ) : null}

            {musicSubTab === 'playlists' && formattedPlaylists.length > 0 ? (
              <div className="space-y-4">
                <h2 className="flex items-center gap-2 text-xl font-bold">
                  <ListMusic className="h-5 w-5 text-[var(--cb-up)]" aria-hidden="true" />
                  <span>Playlists</span>
                </h2>
                <SpotifyPlaylistGrid playlists={formattedPlaylists} />
              </div>
            ) : null}
          </div>
        ) : null}

        {activeTab === 'videos' ? (
          <div className="space-y-4">
            <h2 className="flex items-center gap-2 text-xl font-bold">
              <Youtube className="h-5 w-5 text-red-500" aria-hidden="true" />
              <span>Videos</span>
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-2">
              {artist.youtubeVideos?.map((video, index) => (
                <YouTubeEmbed key={index} videoId={video.videoId} title={video.title} />
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
