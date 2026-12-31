// src/app/artists/[slug]/page.jsx
import connectToDatabase from '@/lib/db';
import Artist from '@/models/Artist';
import ArtistProfile from '@/components/artists/ArtistProfile';
import { getPublicArtistBySlug } from '@/lib/public-queries';
import { truncateMetaDescription } from '@/lib/seo-copy';
import { FullPageError } from '@/components/ui/ErrorDisplay';

export const revalidate = 3600;

// Define viewport separately from metadata
export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export async function generateStaticParams() {
  try {
    await connectToDatabase();
    const artists = await Artist.find({ slug: { $exists: true, $ne: '' } })
      .select('slug')
      .lean();
    return artists
      .filter((artist) => artist.slug)
      .map((artist) => ({ slug: artist.slug }));
  } catch (error) {
    console.error('Error generating artist paths:', error);
    return [];
  }
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const data = await getPublicArtistBySlug(slug);

  if (!data?.artist) {
    return {
      title: 'Artist Not Found | Soul Distribution',
      robots: { index: false, follow: false },
    };
  }

  const { artist, releases = [] } = data;
  const genres = Array.isArray(artist.genres) && artist.genres.length > 0
    ? artist.genres
    : Array.isArray(artist.spotifyData?.genres) ? artist.spotifyData.genres : [];
  const genreText = genres.length > 0 ? genres.slice(0, 3).join(', ') : 'Independent Music';
  const trackTitles = releases.map((r) => r.title).filter(Boolean).slice(0, 3).join(', ');

  const baseUrl = 'https://souldistribution.in';
  const canonicalUrl = `${baseUrl}/artists/${slug}`;
  const ogImageUrl = `${baseUrl}/api/og/artist?slug=${slug}`;

  const rawDescription = artist.bio?.trim()
    ? artist.bio.trim()
    : trackTitles
      ? `Listen to ${artist.name} (${genreText}) on Soul Distribution. Stream ${trackTitles} and explore official releases across Spotify, Apple Music, and YouTube.`
      : `${artist.name} (${genreText}) — official artist profile and music catalog distributed worldwide through Soul Distribution.`;
  const description = truncateMetaDescription(rawDescription, 155);

  const title = genres.length > 0
    ? `${artist.name} (${genres[0]}) | Soul Distribution`
    : `${artist.name} — Music & Releases | Soul Distribution`;

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title,
      description,
      type: 'profile',
      url: canonicalUrl,
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: `${artist.name} profile image`,
        },
      ],
      profile: {
        firstName: artist.name.split(' ')[0],
        lastName: artist.name.split(' ').slice(1).join(' '),
        username: artist.slug,
      },
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogImageUrl],
    },
  };
}

async function getArtistData(slug) {
  return getPublicArtistBySlug(slug);
}

export default async function ArtistPage({ params }) {
  const { slug } = await params;

  try {
    const data = await getArtistData(slug);

    if (!data) {
      return <FullPageError errorType="artist_not_found" />;
    }

    const baseUrl = 'https://souldistribution.in';
    const canonicalUrl = `${baseUrl}/artists/${slug}`;
    const artistImage = data.artist.image || data.artist.spotifyData?.images?.[0]?.url || `${baseUrl}/images/placeholder-artist.jpg`;
    const spotifySameAs = data.artist.spotifyUrl
      ? (data.artist.spotifyUrl.startsWith('http') ? data.artist.spotifyUrl : `https://open.spotify.com/artist/${data.artist.spotifyUrl}`)
      : (data.artist.spotifyArtistId ? `https://open.spotify.com/artist/${data.artist.spotifyArtistId}` : null);

    const jsonLd = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'MusicGroup',
          name: data.artist.name,
          description: data.artist.bio || `${data.artist.name} on Soul Distribution`,
          image: artistImage,
          url: canonicalUrl,
          sameAs: [
            ...(spotifySameAs ? [spotifySameAs] : []),
            ...(data.artist.youtubeUrl ? [data.artist.youtubeUrl.startsWith('http') ? data.artist.youtubeUrl : `https://youtube.com/channel/${data.artist.youtubeUrl}`] : []),
            ...(data.artist.instagramUrl ? [data.artist.instagramUrl.startsWith('http') ? data.artist.instagramUrl : `https://instagram.com/${data.artist.instagramUrl}`] : []),
          ],
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: baseUrl },
            { '@type': 'ListItem', position: 2, name: 'Artists', item: `${baseUrl}/artists` },
            { '@type': 'ListItem', position: 3, name: data.artist.name, item: canonicalUrl },
          ],
        },
      ],
    };

    return (
      <>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <ArtistProfile artist={data.artist} releases={data.releases} />
      </>
    );
  } catch (error) {
    console.error('Error loading artist:', error);
    return <FullPageError errorType="server" />;
  }
}