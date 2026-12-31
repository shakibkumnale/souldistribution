import SpotifyPlayer from '@/components/spotify/SpotifyPlayer';

export default function MusicDiscoverySection({
  topReleases = [],
  popularArtists = [],
  latestReleases = [],
}) {
  const validTop = topReleases
    .filter((r) => r.spotifyTrackId)
    .sort((a, b) => (b.popularity || 0) - (a.popularity || 0))
    .slice(0, 6);

  const validArtists = popularArtists.filter((a) => a.spotifyArtistId).slice(0, 3);

  const validLatest = latestReleases
    .filter((r) => r.spotifyTrackId)
    .sort((a, b) => new Date(b.releaseDate) - new Date(a.releaseDate))
    .slice(0, 6);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      {/* Top Hits */}
      <div className="cb-pane p-5 sm:p-6">
        <div className="mb-5">
          <span className="text-xs font-semibold cb-faint tracking-wider uppercase block">
            Trending Now
          </span>
          <h2 className="text-xl font-semibold mt-1">Top Hits</h2>
        </div>
        <div className="overflow-y-auto scrollbar-hide pr-1 space-y-3" style={{ maxHeight: '560px' }}>
          {validTop.map((release, index) => (
            <SpotifyPlayer
              key={`top-release-${typeof release._id === 'string' ? release._id : `${release.spotifyTrackId}-${index}`}`}
              spotifyUri={`spotify:track:${release.spotifyTrackId}`}
              title={release.title}
              subtitle={release.artists?.map((a) => a.name).filter(Boolean).join(', ') || 'Soul Distribution'}
              coverImage={release.coverImage}
              height={88}
            />
          ))}
        </div>
      </div>

      {/* Popular Artists */}
      <div className="cb-pane p-5 sm:p-6">
        <div className="mb-5">
          <span className="text-xs font-semibold cb-faint tracking-wider uppercase block">
            Featured Artists
          </span>
          <h2 className="text-xl font-semibold mt-1">Top Artists</h2>
        </div>
        <div className="space-y-3">
          {validArtists.map((artist, index) => (
            <SpotifyPlayer
              key={`featured-artist-${typeof artist._id === 'string' ? artist._id : `${artist.spotifyArtistId}-${index}`}`}
              spotifyUri={`spotify:artist:${artist.spotifyArtistId}`}
              title={artist.name}
              subtitle={artist.spotifyData?.genres?.[0] || 'Spotify Artist'}
              coverImage={artist.image && !artist.image.includes('placeholder') ? artist.image : ''}
              height={172}
            />
          ))}
        </div>
      </div>

      {/* Fresh Releases */}
      <div className="cb-pane p-5 sm:p-6">
        <div className="mb-5">
          <span className="text-xs font-semibold cb-faint tracking-wider uppercase block">
            New Music
          </span>
          <h2 className="text-xl font-semibold mt-1">Fresh Releases</h2>
        </div>
        <div className="overflow-y-auto scrollbar-hide pr-1 space-y-3" style={{ maxHeight: '560px' }}>
          {validLatest.map((release, index) => (
            <SpotifyPlayer
              key={`latest-release-${typeof release._id === 'string' ? release._id : `${release.spotifyTrackId}-${index}`}`}
              spotifyUri={`spotify:track:${release.spotifyTrackId}`}
              title={release.title}
              subtitle={release.artists?.map((a) => a.name).filter(Boolean).join(', ') || 'New Release'}
              coverImage={release.coverImage}
              height={88}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
