import { Suspense } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import {
  ArrowRight,
  BarChart,
  Globe,
  Headphones,
  Music,
  PieChart,
  PlayCircle,
  Users,
} from 'lucide-react';
import HeroBanner from '@/components/home/HeroBanner';
import InfiniteLogos from '@/components/home/InfiniteLogos';
import ErrorBoundary from '@/components/corbel/ErrorBoundary';
import { CorbelSectionReveal } from '@/components/corbel/CorbelPrimitives';
import { getHomePageData } from '@/lib/public-queries';
import { RESOURCE_LINKS } from '@/lib/distribution-data';

export const revalidate = 3600;

const ReleaseJourneyTimeline = dynamic(() =>
  import('@/components/home/LandingSections').then((m) => m.ReleaseJourneyTimeline)
);
const ArtistRosterSpotlight = dynamic(() =>
  import('@/components/home/LandingSections').then((m) => m.ArtistRosterSpotlight)
);
const DistributionFaqSection = dynamic(() =>
  import('@/components/home/LandingSections').then((m) => m.DistributionFaqSection)
);
const RevenueCalculator = dynamic(() => import('@/components/home/RevenueCalculator'));
const DistributionTabs = dynamic(() => import('@/components/home/DistributionTabs'));
const ServicePlans = dynamic(() => import('@/components/services/ServicePlans'));
const FeaturedArtists = dynamic(() => import('@/components/home/FeaturedArtists'));
const LatestReleases = dynamic(() => import('@/components/home/LatestReleases'));
const TrendingPlaylistsSlider = dynamic(() => import('@/components/home/TrendingPlaylistsSlider'));
const MusicDiscoverySection = dynamic(() => import('@/components/home/MusicDiscoverySection'));
const YouTubeEmbed = dynamic(() => import('@/components/youtube/YouTubeEmbed'));

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export const metadata = {
  title: 'Soul Distribution — Music Distribution for Indie Artists',
  description:
    'Distribute music to 150+ platforms including Spotify, Apple Music & YouTube. Keep up to 100% royalties with fast approvals in India.',
  keywords: [
    'music distribution',
    'independent artists',
    'spotify distribution',
    'youtube monetization',
    'keep 100% royalties',
    'digital music distribution',
    'rap music distribution',
    'hip hop distribution',
    'underground artist',
    'underground music',
    'independent rapper',
    'music distributor India',
    'distribute music online',
    'best music distributor',
    'music streaming platforms',
    'royalties',
  ],
  alternates: {
    canonical: 'https://souldistribution.in',
  },
  openGraph: {
    title: 'Soul Distribution - Music Distribution for Independent Artists & Rappers',
    description:
      'Distribute to 150+ platforms worldwide and keep up to 100% of your royalties. Built for independent artists, rappers & underground musicians.',
    images: [
      {
        url: '/api/og/default',
        width: 1200,
        height: 630,
        alt: 'Soul Distribution - Music Distribution for Independent Artists',
      },
    ],
  },
};

const featuredVideos = [
  { id: 'kXTJMtV8Mnc', title: 'Featured Artist - Music Video' },
  { id: '8JHjwwZSp6Q', title: 'Behind The Scenes' },
];

const majorDSPs = [
  { name: 'Spotify', logo: '/images/DSPsLogos/spotify.webp', highlight: true },
  { name: 'Amazon', logo: '/images/DSPsLogos/amazon.png', highlight: true },
  { name: 'Deezer', logo: '/images/DSPsLogos/deezer.jpg', highlight: true },
  { name: 'Instagram', logo: '/images/DSPsLogos/instagram.png', highlight: true },
  { name: 'TikTok', logo: '/images/DSPsLogos/tiktok.png', highlight: true },
  { name: 'YouTube Music', logo: '/images/DSPsLogos/Youtube_Music.png', highlight: true },
];

async function getData() {
  try {
    return await getHomePageData();
  } catch (error) {
    console.error('Error fetching home page data:', error);
    return {
      popularArtists: [],
      latestReleases: [],
      topReleases: [],
      discoveryLatestReleases: [],
      metrics: { totalReleases: 0, totalArtists: 0, totalStreams: 0 },
    };
  }
}

export default async function HomePage() {
  const {
    popularArtists,
    latestReleases,
    topReleases,
    discoveryLatestReleases,
    metrics,
  } = await getData();

  const siteGraphJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': 'https://souldistribution.in/#website',
        url: 'https://souldistribution.in',
        name: 'Soul Distribution',
        description:
          'Music distribution platform for independent artists, rappers, and underground musicians.',
        publisher: { '@id': 'https://souldistribution.in/#organization' },
        inLanguage: 'en',
      },
      {
        '@type': 'Organization',
        '@id': 'https://souldistribution.in/#organization',
        name: 'Soul Distribution',
        url: 'https://souldistribution.in',
        logo: 'https://souldistribution.in/images/soul-logo.png',
        description:
          'Soul Distribution helps independent artists, rappers, and underground musicians distribute music worldwide to all major streaming platforms including Spotify, Apple Music, Amazon Music, and 150+ DSPs. Keep up to 100% of your royalties.',
        sameAs: [
          'https://www.instagram.com/souldistribution',
          'https://www.youtube.com/souldistribution',
          'https://twitter.com/souldistribution',
        ],
        contactPoint: {
          '@type': 'ContactPoint',
          telephone: '+91-8291121080',
          contactType: 'customer service',
          availableLanguage: 'English',
        },
        areaServed: 'Worldwide',
      },
    ],
  };

  return (
    <div className="w-full">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(siteGraphJsonLd) }}
      />

      {/* 1. Editorial Music Distribution Landing Hero */}
      <HeroBanner
        metrics={metrics}
        spotlightRelease={latestReleases?.[0] || null}
      />

      {/* 2. Major DSPs Marquee Strip */}
      <section className="px-4 py-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl cb-pane px-6 py-5">
          <p className="cb-faint mb-3 text-center text-xs font-semibold uppercase tracking-wider">
            Distributing Worldwide Across 150+ Digital Streaming Platforms
          </p>
          <InfiniteLogos dsps={majorDSPs} />
        </div>
      </section>

      {/* 3. How It Works — 4-Step Release Timeline */}
      <section
        className="px-4 py-8 sm:px-6 lg:px-8"
        style={{ contentVisibility: 'auto', containIntrinsicSize: '1px 420px' }}
      >
        <CorbelSectionReveal className="mx-auto max-w-7xl">
          <ErrorBoundary level="section" name="ReleaseTimeline" title="Timeline unavailable">
            <ReleaseJourneyTimeline />
          </ErrorBoundary>
        </CorbelSectionReveal>
      </section>

      {/* 4. Advanced Royalty Estimation Calculator */}
      <section
        id="calculator"
        className="px-4 py-8 sm:px-6 lg:px-8"
        style={{ contentVisibility: 'auto', containIntrinsicSize: '1px 520px' }}
      >
        <CorbelSectionReveal className="mx-auto max-w-7xl">
          <ErrorBoundary level="section" name="RevenueCalculator" title="Estimator unavailable">
            <RevenueCalculator />
          </ErrorBoundary>
        </CorbelSectionReveal>
      </section>

      {/* 5. Featured Artist Spotlight & Roster Quick Index */}
      <section
        className="px-4 py-8 sm:px-6 lg:px-8"
        style={{ contentVisibility: 'auto', containIntrinsicSize: '1px 460px' }}
      >
        <CorbelSectionReveal className="mx-auto max-w-7xl">
          <ErrorBoundary level="section" name="ArtistSpotlight" title="Spotlight unavailable">
            <ArtistRosterSpotlight artists={popularArtists} />
          </ErrorBoundary>
        </CorbelSectionReveal>
      </section>

      {/* 6. Distribution Platforms & Features Tabs */}
      <section
        className="px-4 py-8 sm:px-6 lg:px-8"
        style={{ contentVisibility: 'auto', containIntrinsicSize: '1px 520px' }}
      >
        <div className="mx-auto max-w-7xl cb-pane p-6 sm:p-8 lg:p-10">
          <div className="mb-8 text-center sm:mb-10">
            <h2 className="mb-3 text-3xl font-semibold tracking-tight sm:text-4xl">
              Everything Independent Artists Need
            </h2>
            <p className="cb-muted mx-auto max-w-2xl text-base sm:text-lg">
              Release globally in days, keep full creative control, and unlock verified profiles across every major store.
            </p>
          </div>

          <DistributionTabs
            platformsContent={
              <>
                <div className="mb-6 text-center">
                  <span className="mb-3 inline-flex items-center rounded-full bg-[var(--cb-well)] px-3.5 py-1 text-xs font-semibold">
                    150+ Global Platforms
                  </span>
                  <h3 className="mb-2 text-xl font-semibold sm:text-2xl">
                    Deliver Once, Stream Everywhere
                  </h3>
                  <p className="cb-muted mx-auto max-w-2xl text-sm sm:text-base">
                    Reach listeners across Spotify, Apple Music, YouTube Music, Amazon, JioSaavn, Instagram Reels, TikTok, and 140+ more partners.
                  </p>
                </div>

                <InfiniteLogos dsps={majorDSPs} />

                <div className="mt-6 text-center">
                  <Link href="/services" prefetch={false} className="cb-btn cb-btn-ink">
                    <span>Explore All Distribution Features</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </>
            }
            featuresContent={
              <>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-5">
                  <div className="cb-tile cb-sky p-6">
                    <Globe className="mb-3 h-9 w-9" aria-hidden="true" />
                    <h3 className="mb-1 text-lg font-bold">Worldwide Reach</h3>
                    <p className="cb-muted text-sm">
                      Distribute singles, EPs, and albums across 150+ streaming platforms in 195 countries.
                    </p>
                  </div>

                  <div className="cb-tile cb-mint p-6">
                    <PieChart className="mb-3 h-9 w-9" aria-hidden="true" />
                    <h3 className="mb-1 text-lg font-bold">Up to 100% Royalties</h3>
                    <p className="cb-muted text-sm">
                      Transparent annual pricing with no hidden take-downs or surprise delivery fees.
                    </p>
                  </div>

                  <div className="cb-tile cb-lemon p-6">
                    <BarChart className="mb-3 h-9 w-9" aria-hidden="true" />
                    <h3 className="mb-1 text-lg font-bold">Private Artist Statements</h3>
                    <p className="cb-muted text-sm">
                      Signed artists receive dedicated direct statement links for confidential monthly payouts.
                    </p>
                  </div>
                </div>

                <div className="mt-7 text-center">
                  <Link href="/services" prefetch={false} className="cb-btn cb-btn-ink">
                    <span>Compare Plans</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </>
            }
          />
        </div>
      </section>

      {/* 7. Distribution Pricing Plans */}
      <section
        className="px-4 py-8 sm:px-6 lg:px-8"
        style={{ contentVisibility: 'auto', containIntrinsicSize: '1px 700px' }}
      >
        <CorbelSectionReveal className="mx-auto max-w-7xl cb-pane p-6 sm:p-8 lg:p-10">
          <ServicePlans />
        </CorbelSectionReveal>
      </section>

      {/* 8. Featured Artists Carousel */}
      <section
        className="px-4 py-6 sm:px-6 lg:px-8"
        style={{ contentVisibility: 'auto', containIntrinsicSize: '1px 520px' }}
      >
        <CorbelSectionReveal className="mx-auto max-w-7xl cb-pane p-5 sm:p-8">
          <Suspense
            fallback={
              <div className="flex h-64 items-center justify-center">
                <div className="h-10 w-10 animate-spin rounded-full border-2 border-[var(--cb-line-2)] border-t-[var(--cb-pill)]" />
              </div>
            }
          >
            <ErrorBoundary level="widget" name="FeaturedArtists" title="Featured artists unavailable">
              <FeaturedArtists artists={popularArtists} />
            </ErrorBoundary>
          </Suspense>
        </CorbelSectionReveal>
      </section>

      {/* 9. Latest Releases Showcase */}
      <section
        className="px-4 py-6 sm:px-6 lg:px-8"
        style={{ contentVisibility: 'auto', containIntrinsicSize: '1px 520px' }}
      >
        <CorbelSectionReveal className="mx-auto max-w-7xl cb-pane p-5 sm:p-8">
          <Suspense
            fallback={
              <div className="flex h-64 items-center justify-center">
                <div className="h-10 w-10 animate-spin rounded-full border-2 border-[var(--cb-line-2)] border-t-[var(--cb-pill)]" />
              </div>
            }
          >
            <ErrorBoundary level="widget" name="LatestReleases" title="Latest releases unavailable">
              <LatestReleases releases={latestReleases} />
            </ErrorBoundary>
          </Suspense>
        </CorbelSectionReveal>
      </section>

      {/* 10. Music Discovery & Playlists */}
      <section
        className="px-4 py-6 sm:px-6 lg:px-8"
        style={{ contentVisibility: 'auto', containIntrinsicSize: '1px 680px' }}
      >
        <CorbelSectionReveal className="mx-auto max-w-7xl">
          <Suspense fallback={null}>
            <ErrorBoundary level="widget" name="MusicDiscovery" title="Music discovery unavailable">
              <MusicDiscoverySection
                topReleases={topReleases}
                popularArtists={popularArtists}
                latestReleases={discoveryLatestReleases}
              />
            </ErrorBoundary>
          </Suspense>
        </CorbelSectionReveal>
      </section>

      <section
        className="px-4 py-6 sm:px-6 lg:px-8"
        style={{ contentVisibility: 'auto', containIntrinsicSize: '1px 480px' }}
      >
        <CorbelSectionReveal className="mx-auto max-w-7xl cb-pane p-5 sm:p-8">
          <Suspense fallback={null}>
            <ErrorBoundary level="widget" name="TrendingPlaylists" title="Playlists unavailable">
              <TrendingPlaylistsSlider />
            </ErrorBoundary>
          </Suspense>
        </CorbelSectionReveal>
      </section>

      {/* 11. Featured Videos (Click-to-load embeds) */}
      <section
        className="px-4 py-6 sm:px-6 lg:px-8"
        style={{ contentVisibility: 'auto', containIntrinsicSize: '1px 460px' }}
      >
        <CorbelSectionReveal className="mx-auto max-w-7xl cb-pane p-5 sm:p-8">
          <div className="mb-6">
            <span className="cb-faint block text-xs font-semibold uppercase tracking-wider">
              Visual Showcase
            </span>
            <h2 className="mt-0.5 text-2xl font-semibold tracking-tight sm:text-3xl">
              Featured Videos
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-2">
            {featuredVideos.map((video) => (
              <ErrorBoundary key={video.id} level="widget" name={`YouTube-${video.id}`} title="Video unavailable">
                <Suspense fallback={null}>
                  <YouTubeEmbed videoId={video.id} title={video.title} />
                </Suspense>
              </ErrorBoundary>
            ))}
          </div>
        </CorbelSectionReveal>
      </section>

      {/* 12. Guides, Comparisons & Tools Hub Strip */}
      <section
        className="px-4 py-8 sm:px-6 lg:px-8"
        style={{ contentVisibility: 'auto', containIntrinsicSize: '1px 360px' }}
      >
        <CorbelSectionReveal className="mx-auto max-w-7xl cb-pane space-y-6 p-6 sm:p-8 lg:p-10">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <span className="cb-faint block text-xs font-semibold uppercase tracking-wider">
                Resources &amp; Comparisons
              </span>
              <h2 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
                Compare Distributors &amp; Artist Playbooks
              </h2>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href="/compare" prefetch={false} className="cb-btn cb-btn-sm">
                All Comparisons
              </Link>
              <Link href="/guides" prefetch={false} className="cb-btn cb-btn-sm cb-btn-ink">
                All Guides
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {RESOURCE_LINKS.filter((item) =>
              [
                '/compare/best-music-distributors-india',
                '/compare/free-vs-paid-music-distribution-india',
                '/calculator',
                '/guides/upload-song-to-spotify-india',
                '/guides/youtube-official-artist-channel-india',
                '/guides/spotify-verification-india',
              ].includes(item.href)
            ).map((item) => (
              <Link
                key={item.href}
                href={item.href}
                prefetch={false}
                className="group flex flex-col justify-between gap-3 rounded-[18px] bg-[var(--cb-glass-2)] p-5 shadow-[inset_0_0_0_1px_var(--cb-line)] transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-[var(--cb-shadow-lift)]"
              >
                <div className="space-y-1.5">
                  <span className="inline-flex rounded-full bg-[var(--cb-well)] px-2.5 py-0.5 text-[11px] font-semibold cb-muted">
                    {item.category}
                  </span>
                  <h3 className="text-base font-semibold tracking-tight group-hover:underline">
                    {item.shortTitle}
                  </h3>
                  <p className="text-xs leading-relaxed cb-muted">{item.description}</p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold">
                  <span>Explore</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </span>
              </Link>
            ))}
          </div>
        </CorbelSectionReveal>
      </section>

      {/* 13. Artist FAQ Accordion */}
      <section
        className="px-4 py-8 sm:px-6 lg:px-8"
        style={{ contentVisibility: 'auto', containIntrinsicSize: '1px 480px' }}
      >
        <CorbelSectionReveal className="mx-auto max-w-7xl cb-pane p-6 sm:p-8 lg:p-10">
          <ErrorBoundary level="section" name="FaqSection" title="FAQ unavailable">
            <DistributionFaqSection />
          </ErrorBoundary>
        </CorbelSectionReveal>
      </section>

      {/* 13. Distribution Platform Final CTA (No public revenue link) */}
      <section
        className="px-4 py-6 sm:px-6 lg:px-8"
        style={{ contentVisibility: 'auto', containIntrinsicSize: '1px 360px' }}
      >
        <CorbelSectionReveal className="mx-auto max-w-7xl cb-ocean p-7 text-center sm:p-12">
          <div className="mx-auto mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15">
            <Music className="h-7 w-7" aria-hidden="true" />
          </div>
          <h2 className="mb-3 text-3xl font-semibold tracking-tight sm:text-4xl">
            Ready to Share Your Music with the World?
          </h2>
          <p className="cb-muted mx-auto mb-7 max-w-2xl text-base sm:text-lg">
            Join independent artists, rappers, and producers distributing through Soul Distribution with fast turnaround and direct artist support.
          </p>
          <div className="flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              href="/services"
              prefetch={false}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-white px-7 text-sm font-semibold text-[#121212] transition-opacity hover:opacity-90"
            >
              <PlayCircle className="h-4 w-4" aria-hidden="true" />
              <span>Get Started</span>
            </Link>
            <Link
              href="/contact"
              prefetch={false}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-white/25 px-7 text-sm font-semibold text-white transition-colors hover:bg-white/10"
            >
              <span>Contact Us</span>
            </Link>
          </div>
        </CorbelSectionReveal>
      </section>
    </div>
  );
}
