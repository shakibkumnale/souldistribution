// src/app/artists/page.jsx
import { Suspense } from 'react';
import ArtistsGrid from '@/components/artists/ArtistsGrid';
import { getPublicArtists } from '@/lib/public-queries';

// ISR backed by tag-based on-demand invalidation (`artists`, `catalog`)
export const revalidate = 3600;

// Add metadata for the artists page
export const metadata = {
  title: 'Independent Artists | Soul Distribution',
  description: 'Discover independent artists from around the world on Soul Distribution. Our roster features talented musicians across all genres distributing their music globally.',
  keywords: ['independent artists', 'music artists', 'musician roster', 'new talent', 'unsigned artists'],
  alternates: {
    canonical: 'https://souldistribution.in/artists',
  },
  openGraph: {
    title: 'Discover Independent Artists | Soul Distribution',
    description: 'Browse our roster of talented independent artists distributing their music worldwide. From emerging talent to established musicians across all genres.',
    url: 'https://souldistribution.in/artists',
    type: 'website',
    images: [
      {
        url: '/api/og/default',
        width: 1200,
        height: 630,
        alt: 'Soul Distribution Artists',
      }
    ],
  },
};

async function getArtists() {
  try {
    return await getPublicArtists();
  } catch (error) {
    console.error('Error fetching artists:', error);
    return [];
  }
}

export default async function ArtistsPage() {
  const artists = await getArtists();
  
  // Create CollectionPage structured data
  const collectionPageJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Independent Artists | Soul Distribution',
    description: 'Discover independent artists from around the world on Soul Distribution.',
    url: 'https://souldistribution.in/artists',
    numberOfItems: artists.length,
    itemListElement: artists.slice(0, 10).map((artist, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      item: {
        '@type': 'MusicGroup',
        name: artist.name,
        url: `https://souldistribution.in/artists/${artist.slug}`,
        image: artist.image || (artist.spotifyData?.images?.[0]?.url || ''),
        genre: artist.genres?.join(', ') || 'Music'
      }
    }))
  };
  
  return (
    <div className="py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionPageJsonLd) }}
      />

      <div className="cb-ocean p-6 sm:p-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="inline-flex rounded-full bg-white/15 px-3 py-1 text-xs font-semibold mb-2">
            Roster · {artists.length} Artists
          </span>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight">Our Artists</h1>
        </div>
        <p className="cb-muted text-sm max-w-md">
          Independent artists, rappers, and producers distributing their catalog globally through Soul Distribution.
        </p>
      </div>

      <Suspense fallback={<div className="cb-pane p-8 text-center cb-muted">Loading artists...</div>}>
        <ArtistsGrid artists={artists} enableFiltering={true} enableSorting={true} />
      </Suspense>
    </div>
  );
}

