import { getSitemapCatalogEntries } from '@/lib/public-queries';

export const revalidate = 3600;

export default async function sitemap() {
  try {
    const { releases, artists } = await getSitemapCatalogEntries();
    
    // Base URL - replace with your actual domain
    const baseUrl = (process.env.NEXT_PUBLIC_BASE_URL || 'https://souldistribution.in').replace('://www.', '://').replace(/souldistribution\.com/g, 'souldistribution.in').replace(/\/+$/, '');
    
    // Generate release URLs (skip empty/invalid slugs)
    const releaseUrls = releases
      .filter((release) => typeof release.slug === 'string' && release.slug.trim().replace(/^\/+|\/+$/g, '').length > 0)
      .map((release) => ({
        url: `${baseUrl}/releases/${release.slug.trim().replace(/^\/+|\/+$/g, '')}`,
        lastModified: new Date(release.updatedAt || Date.now()),
        changeFrequency: 'weekly',
        priority: 0.8,
      }));

    // Generate artist URLs (skip empty/invalid slugs)
    const artistUrls = artists
      .filter((artist) => typeof artist.slug === 'string' && artist.slug.trim().replace(/^\/+|\/+$/g, '').length > 0)
      .map((artist) => ({
        url: `${baseUrl}/artists/${artist.slug.trim().replace(/^\/+|\/+$/g, '')}`,
        lastModified: new Date(artist.updatedAt || Date.now()),
        changeFrequency: 'monthly',
        priority: 0.7,
      }));
    
    // Static pages
    const staticPages = [
      {
        url: baseUrl,
        lastModified: new Date(),
        changeFrequency: 'daily',
        priority: 1.0,
      },
      {
        url: `${baseUrl}/releases`,
        lastModified: new Date(),
        changeFrequency: 'daily',
        priority: 0.9,
      },
      {
        url: `${baseUrl}/artists`,
        lastModified: new Date(),
        changeFrequency: 'weekly',
        priority: 0.9,
      },
      {
        url: `${baseUrl}/about`,
        lastModified: new Date(),
        changeFrequency: 'monthly',
        priority: 0.6,
      },
      {
        url: `${baseUrl}/contact`,
        lastModified: new Date(),
        changeFrequency: 'monthly',
        priority: 0.6,
      },
      {
        url: `${baseUrl}/services`,
        lastModified: new Date(),
        changeFrequency: 'monthly',
        priority: 0.7,
      },
      {
        url: `${baseUrl}/analytics`,
        lastModified: new Date(),
        changeFrequency: 'weekly',
        priority: 0.8,
      },
      {
        url: `${baseUrl}/terms`,
        lastModified: new Date(),
        changeFrequency: 'yearly',
        priority: 0.4,
      },
      {
        url: `${baseUrl}/privacy`,
        lastModified: new Date(),
        changeFrequency: 'yearly',
        priority: 0.4,
      },
    ];
    
    return [...staticPages, ...releaseUrls, ...artistUrls];
  } catch (error) {
    console.error('Error generating sitemap:', error);
    // Return just the static pages in case of database error
    const baseUrl = (process.env.NEXT_PUBLIC_BASE_URL || 'https://souldistribution.in').replace('://www.', '://').replace(/souldistribution\.com/g, 'souldistribution.in').replace(/\/+$/, '');
    return [
      {
        url: baseUrl,
        lastModified: new Date(),
        priority: 1.0,
      },
      {
        url: `${baseUrl}/releases`,
        lastModified: new Date(),
        priority: 0.9,
      },
      {
        url: `${baseUrl}/artists`,
        lastModified: new Date(),
        priority: 0.9,
      },
      {
        url: `${baseUrl}/about`,
        lastModified: new Date(),
        priority: 0.6,
      },
      {
        url: `${baseUrl}/contact`,
        lastModified: new Date(),
        priority: 0.6,
      },
    ];
  }
} 
