// src/app/releases/page.jsx
import { Suspense } from 'react';
import ReleasesGrid from '@/components/releases/ReleasesGrid';
import { getPublicReleases } from '@/lib/public-queries';

// ISR backed by tag-based on-demand invalidation (`releases`, `catalog`)
export const revalidate = 3600;

// Add metadata for the releases page
export const metadata = {
  title: 'Music Releases | Soul Distribution',
  description: 'Stream the latest singles, EPs, and albums from independent artists on Soul Distribution across Spotify, Apple Music, and YouTube Music.',
  keywords: ['music releases', 'new music', 'independent artists', 'streaming music', 'latest songs'],
  alternates: {
    canonical: 'https://souldistribution.in/releases',
  },
  openGraph: {
    title: 'Latest Music Releases | Soul Distribution',
    description: 'Discover the latest music from independent artists. Stream new releases distributed across Spotify, Apple Music, YouTube Music and more.',
    url: 'https://souldistribution.in/releases',
    type: 'website',
    images: [
      {
        url: '/api/og/default',
        width: 1200,
        height: 630,
        alt: 'Latest Music Releases',
      }
    ],
  },
};

async function getReleases() {
  try {
    return await getPublicReleases();
  } catch (error) {
    console.error('Error fetching releases:', error);
    return [];
  }
}

export default async function ReleasesPage() {
  const releases = await getReleases();
  
  // Create CollectionPage structured data
  const collectionPageJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Music Releases | Soul Distribution',
    description: 'Discover the latest music releases from independent artists on Soul Distribution.',
    url: 'https://souldistribution.in/releases',
    numberOfItems: releases.length,
    itemListElement: releases.slice(0, 10).map((release, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      item: {
        '@type': 'MusicRecording',
        name: release.title,
        byArtist: {
          '@type': 'MusicGroup',
          name: release.artistName || 'Various Artists'
        },
        url: `https://souldistribution.in/releases/${release.slug}`,
        datePublished: release.releaseDate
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
            Catalog · {releases.length} Releases
          </span>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight">Our Releases</h1>
        </div>
        <p className="cb-muted text-sm max-w-md">
          Stream singles, EPs, and albums distributed across 150+ platforms worldwide.
        </p>
      </div>

      <h2 className="sr-only">Releases Catalog</h2>
      <Suspense fallback={<div className="cb-pane p-8 text-center cb-muted">Loading releases...</div>}>
        <ReleasesGrid releases={releases} columns={5} enableFiltering={true} enableSorting={true} />
      </Suspense>
    </div>
  );
}

