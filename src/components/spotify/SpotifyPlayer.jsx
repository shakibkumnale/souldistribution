'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Music, Play } from 'lucide-react';

const SpotifyPlayer = ({
  spotifyUri = '',
  height = 80,
  theme,
  title = '',
  subtitle = '',
  coverImage = '',
  eager = false,
}) => {
  const [loaded, setLoaded] = useState(Boolean(eager));

  if (!spotifyUri || !spotifyUri.includes(':')) {
    return null;
  }

  const parts = spotifyUri.split(':');
  const type = parts[1];
  const id = parts[2];
  if (!id || id === 'undefined' || id === 'null') {
    return null;
  }

  let embedUrl = '';
  switch (type) {
    case 'track':
      embedUrl = `https://open.spotify.com/embed/track/${id}`;
      break;
    case 'artist':
      embedUrl = `https://open.spotify.com/embed/artist/${id}`;
      break;
    case 'album':
      embedUrl = `https://open.spotify.com/embed/album/${id}`;
      break;
    case 'playlist':
      embedUrl = `https://open.spotify.com/embed/playlist/${id}`;
      break;
    default:
      return null;
  }

  const displayTitle =
    title || `${type.charAt(0).toUpperCase() + type.slice(1)} on Spotify`;
  const displaySubtitle = subtitle || `Spotify ${type}`;
  const isCompact = Number(height) <= 120;

  return (
    <div
      className="w-full rounded-[16px] overflow-hidden bg-[var(--cb-glass-2)] shadow-[inset_0_0_0_1px_var(--cb-line)] transition-opacity duration-300"
      style={{ height: `${height}px` }}
    >
      {loaded ? (
        <iframe
          src={`${embedUrl}?utm_source=generator${theme ? `&theme=${theme}` : ''}`}
          title={displayTitle}
          width="100%"
          height={height}
          allowFullScreen
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
          loading="lazy"
          className="bg-transparent w-full h-full border-0"
        />
      ) : (
        <button
          type="button"
          onClick={() => setLoaded(true)}
          className={`w-full h-full flex ${
            isCompact ? 'flex-row items-center px-3 gap-3 text-left' : 'flex-col justify-between p-4 text-left'
          } hover:bg-[var(--cb-glass-3)] transition-colors cursor-pointer group`}
        >
          {coverImage ? (
            <div
              className={`relative flex-shrink-0 rounded-[10px] overflow-hidden bg-[var(--cb-well)] ${
                isCompact ? 'w-14 h-14' : 'w-full flex-1 mb-3 min-h-[120px]'
              }`}
            >
              <Image
                src={coverImage}
                alt=""
                fill
                sizes={isCompact ? '56px' : '(max-width: 1024px) 350px, 400px'}
                className="object-cover"
              />
            </div>
          ) : (
            <div
              className={`flex-shrink-0 rounded-[10px] cb-ocean flex items-center justify-center ${
                isCompact ? 'w-12 h-12' : 'w-full flex-1 mb-3 min-h-[100px]'
              }`}
            >
              <Music className={isCompact ? 'w-5 h-5' : 'w-11 h-11'} aria-hidden="true" />
            </div>
          )}

          <div className="min-w-0 flex-1 flex items-center justify-between gap-2 w-full">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold truncate">{displayTitle}</p>
              <p className="text-xs cb-faint truncate">{displaySubtitle}</p>
              <span className="sr-only">Play on Spotify</span>
            </div>
            <span className="flex-shrink-0 inline-flex items-center justify-center w-9 h-9 rounded-full bg-[var(--cb-pill)] text-[var(--cb-on-pill)] transition-transform duration-200 group-hover:scale-105">
              <Play className="w-4 h-4 fill-current ml-0.5" aria-hidden="true" />
            </span>
          </div>
        </button>
      )}
    </div>
  );
};

export default SpotifyPlayer;
