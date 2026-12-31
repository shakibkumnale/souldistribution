'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Youtube, Play } from 'lucide-react';

function extractYouTubeId(videoId) {
  try {
    if (!videoId) return null;
    if (videoId.includes('youtube.com') || videoId.includes('youtu.be')) {
      const url = new URL(videoId);
      if (url.hostname.includes('youtube.com') && url.pathname.includes('watch')) {
        return url.searchParams.get('v');
      }
      if (url.hostname.includes('youtu.be')) {
        return url.pathname.split('/')[1];
      }
      if (url.pathname.includes('embed')) {
        return url.pathname.split('/')[2];
      }
    }
    return videoId;
  } catch {
    return null;
  }
}

export default function YouTubeEmbed({
  videoId,
  title = 'YouTube Video',
  aspectRatio = '16/9',
  className = '',
}) {
  const [loaded, setLoaded] = useState(false);
  const embedId = extractYouTubeId(videoId);

  if (!embedId) {
    return (
      <div className={`flex flex-col items-center justify-center p-8 rounded-[18px] bg-[var(--cb-well)] ${className}`}>
        <Youtube className="w-10 h-10 text-red-500 mb-3" aria-hidden="true" />
        <p className="cb-muted">Failed to load YouTube video</p>
      </div>
    );
  }

  return (
    <div
      className={`relative rounded-[18px] overflow-hidden bg-[#121212] shadow-[inset_0_0_0_1px_var(--cb-line)] ${className}`}
      style={{ aspectRatio }}
    >
      {loaded ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${embedId}?autoplay=1&rel=0`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="absolute inset-0 w-full h-full border-0"
        />
      ) : (
        <button
          type="button"
          onClick={() => setLoaded(true)}
          aria-label={`Play video: ${title}`}
          className="relative w-full h-full block group cursor-pointer text-left"
        >
          <Image
            src={`https://i.ytimg.com/vi/${embedId}/hqdefault.jpg`}
            alt={title}
            fill
            sizes="(max-width: 768px) 100vw, 50vw"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-black/35 group-hover:bg-black/25 transition-opacity flex flex-col items-center justify-center gap-3 p-4">
            <span className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-white text-[#121212] shadow-lg transition-transform duration-200 group-hover:scale-105">
              <Play className="w-6 h-6 fill-current ml-0.5" aria-hidden="true" />
            </span>
            <span className="px-3 py-1 rounded-full bg-black/75 text-white text-xs sm:text-sm font-medium line-clamp-1 max-w-[90%]">
              {title}
            </span>
          </div>
        </button>
      )}
    </div>
  );
}
