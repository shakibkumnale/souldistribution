import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/admin-auth';
import { fetchArtistFromSpotify, fetchArtistTopTracks, fetchArtistAlbums } from '@/lib/api';
import { connectToDatabase } from '@/lib/db';
import Release from '@/models/Release';
import { SpotifyClient } from '@/lib/spotify-service';

// Fetch artist data from Spotify with oEmbed/Deezer/uploaded-release fallback when Spotify returns 403
export async function GET(request) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;
  try {
    const { searchParams } = new URL(request.url);
    const artistId = searchParams.get('artistId') || '';
    const dbArtistId = searchParams.get('dbArtistId') || '';
    const name = searchParams.get('name') || '';

    if (!artistId && !dbArtistId) {
      return NextResponse.json(
        { error: 'Artist ID is required' },
        { status: 400 }
      );
    }

    if (searchParams.get('includeTopTracks') === 'true' || searchParams.get('includeAlbums') === 'true') {
      const artistData = await fetchArtistFromSpotify(artistId);
      const responseData = { artist: artistData };
      if (searchParams.get('includeTopTracks') === 'true') {
        const topTracks = await fetchArtistTopTracks(artistId);
        responseData.topTracks = topTracks.tracks;
      }
      if (searchParams.get('includeAlbums') === 'true') {
        const albums = await fetchArtistAlbums(artistId);
        responseData.albums = albums.items;
      }
      return NextResponse.json(responseData);
    }

    let releases = [];
    if (dbArtistId) {
      await connectToDatabase();
      releases = await Release.find({ artists: dbArtistId }).sort({ popularity: -1, releaseDate: -1 }).lean();
    }

    const client = new SpotifyClient();
    const meta = await client.fetchArtistWithFallback({
      spotifyArtistId: artistId,
      name,
      releases,
    });

    if (!meta.image && !meta.name && client.permissionError) {
      return NextResponse.json(
        { error: 'Spotify API error 403: Active premium subscription required; no fallback metadata found.' },
        { status: 403 }
      );
    }

    return NextResponse.json({
      source: meta.source || (client.permissionError ? 'fallback' : 'spotify'),
      permissionError: client.permissionError || null,
      artist: {
        id: meta.spotifyArtistId || artistId,
        name: meta.name || name,
        external_urls: { spotify: meta.spotifyUrl || (artistId ? `https://open.spotify.com/artist/${artistId}` : '') },
        images: meta.image ? [{ url: meta.image }] : (meta.images || []),
        followers: { total: typeof meta.followers === 'number' ? meta.followers : 0 },
        genres: meta.genres || [],
        popularity: meta.popularity ?? 0,
      },
    });
  } catch (error) {
    console.error('Error fetching from Spotify API:', error);
    return NextResponse.json(
      { error: 'Failed to fetch data from Spotify', message: error.message },
      { status: 500 }
    );
  }
} 