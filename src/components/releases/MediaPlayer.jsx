"use client";

import { useState } from 'react';
import { cn } from '@/lib/utils';
import { CorbelSegmented } from '@/components/corbel/CorbelPrimitives';

const MEDIA_TABS = [
  { id: 'spotify', label: 'Spotify' },
  { id: 'youtube', label: 'YouTube' },
];

export default function MediaPlayer({
  spotifyUri,
  youtubeUrl,
  title = 'Release Player',
  className,
}) {
  const [currentTab, setCurrentTab] = useState(spotifyUri ? 'spotify' : 'youtube');

  return (
    <div className={cn('cb-pane p-4 sm:p-5 overflow-hidden space-y-4', className)}>
      <div className="flex items-center justify-between gap-3">
        <CorbelSegmented
          small
          items={MEDIA_TABS}
          value={currentTab}
          onChange={setCurrentTab}
          label="Media source"
        />
      </div>

      <div className="aspect-video w-full rounded-[16px] overflow-hidden bg-[var(--cb-well)]">
        {currentTab === 'spotify' && spotifyUri ? (
          <iframe
            src={`https://open.spotify.com/embed/track/${spotifyUri}?utm_source=generator`}
            title={`${title} — Spotify Player`}
            width="100%"
            height="100%"
            allowFullScreen
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            loading="lazy"
            className="border-0 w-full h-full"
          />
        ) : currentTab === 'youtube' && youtubeUrl ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${youtubeUrl}?rel=0`}
            title={`${title} — YouTube Video`}
            width="100%"
            height="100%"
            allowFullScreen
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            loading="lazy"
            className="border-0 w-full h-full"
          />
        ) : (
          <div className="flex items-center justify-center w-full h-full cb-faint text-sm">
            No media available
          </div>
        )}
      </div>
    </div>
  );
}
