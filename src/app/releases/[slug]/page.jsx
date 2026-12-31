// src/app/releases/[slug]/page.jsx
import connectToDatabase from '@/lib/db';
import Release from '@/models/Release';
import ReleaseDetails from '@/components/releases/ReleaseDetails';
import { getPublicReleaseBySlug } from '@/lib/public-queries';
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
    const releases = await Release.find({ slug: { $exists: true, $ne: '' } }).select('slug').lean();
    
    return releases
      .filter((release) => release.slug)
      .map((release) => ({
        slug: release.slug,
      }));
  } catch (error) {
    console.error('Error generating paths:', error);
    return [];
  }
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const data = await getPublicReleaseBySlug(slug);
  const release = data?.release;

  if (!release) {
    return {
      title: 'Release Not Found | Soul Distribution',
      robots: { index: false, follow: false },
    };
  }

  const artistName = release.artists && release.artists.length > 0 
    ? release.artists[0].name 
    : 'Unknown Artist';

  const parsedDate = release.releaseDate ? new Date(release.releaseDate) : null;
  const releaseDate = parsedDate && !Number.isNaN(parsedDate.getTime()) ? parsedDate.toISOString() : '';
  const monthYear = parsedDate && !Number.isNaN(parsedDate.getTime())
    ? parsedDate.toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' })
    : '';
  const isrcSuffix = release.isrc ? String(release.isrc).slice(-4) : '';
  const disambiguator = data?.hasDuplicateTitle
    ? ` (${[monthYear, isrcSuffix].filter(Boolean).join(' · ') || slug})`
    : '';
  const pageTitle = `${release.title}${disambiguator} by ${artistName} | Soul Distribution`;
  const socialTitle = `${release.title}${disambiguator} by ${artistName}`;
  const rawDescription = release.description || `Listen to ${release.title} by ${artistName}. Stream now on all major platforms.`;
  const description = truncateMetaDescription(rawDescription, 155);
  const baseUrl = 'https://souldistribution.in';
  const canonicalUrl = `${baseUrl}/releases/${slug}`;
  
  // Dynamic OG Image URL
  const ogImageUrl = `${baseUrl}/api/og?slug=${slug}`;

  return {
    title: pageTitle,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: socialTitle,
      description,
      type: 'music.song',
      url: canonicalUrl,
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: `${release.title} cover art`,
        },
      ],
      music: {
        duration: release.duration_ms,
        album: release.title,
        musician: artistName,
        releaseDate: releaseDate,
      },
    },
    twitter: {
      card: 'summary_large_image',
      title: socialTitle,
      description,
      images: [ogImageUrl],
    },
    other: {
      'music:musician': artistName,
      'music:album': release.title,
      'music:release_date': releaseDate,
      'music:duration': release.duration_ms,
    },
  };
}

export default async function ReleasePage({ params }) {
  const { slug } = await params;

  try {
    const data = await getPublicReleaseBySlug(slug);
    
    if (!data) {
      return <FullPageError errorType="release_not_found" />;
    }

    const { release, moreReleases } = data;
    const baseUrl = 'https://souldistribution.in';
    const canonicalUrl = `${baseUrl}/releases/${slug}`;
    const mainArtist = release.artists?.[0] || null;
    const isAlbum = release.type === 'Album' || release.type === 'EP';
    const releaseDateIso = release.releaseDate ? new Date(release.releaseDate).toISOString().slice(0, 10) : undefined;
    const durationIso =
      release.duration_ms && release.duration_ms > 0
        ? `PT${Math.floor(release.duration_ms / 60000)}M${Math.round((release.duration_ms % 60000) / 1000)}S`
        : undefined;

    const jsonLd = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': isAlbum ? 'MusicAlbum' : 'MusicRecording',
          name: release.title,
          url: canonicalUrl,
          image: release.coverImage || undefined,
          ...(releaseDateIso ? { datePublished: releaseDateIso } : {}),
          ...(durationIso ? { duration: durationIso } : {}),
          ...(release.isrc ? { isrcCode: release.isrc } : {}),
          ...(mainArtist
            ? {
                byArtist: {
                  '@type': 'MusicGroup',
                  name: mainArtist.name,
                  ...(mainArtist.slug ? { url: `${baseUrl}/artists/${mainArtist.slug}` } : {}),
                },
              }
            : {}),
          ...(release.spotifyUrl ? { sameAs: [release.spotifyUrl] } : {}),
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: baseUrl },
            { '@type': 'ListItem', position: 2, name: 'Releases', item: `${baseUrl}/releases` },
            { '@type': 'ListItem', position: 3, name: release.title, item: canonicalUrl },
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
        <ReleaseDetails release={release} moreReleases={moreReleases} />
      </>
    );
  } catch (error) {
    console.error('Error loading release:', error);
    return <FullPageError errorType="server" />;
  }
}