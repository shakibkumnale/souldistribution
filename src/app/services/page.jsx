import Link from 'next/link';
import { ArrowRight, Calendar } from 'lucide-react';
import PlansSection from '@/components/services/PlansSection';
import PlansComparison from '@/components/services/PlansComparison';
import FeatureList from '@/components/services/FeatureList';
import {
  ConfirmedPoliciesSummary,
  PendingPoliciesNotice,
  RelatedResourcesGrid,
} from '@/components/compare/ComparisonShell';
import {
  PRICING_VERIFIED_DATE,
  RESOURCE_LINKS,
  buildBreadcrumbJsonLd,
} from '@/lib/distribution-data';

export const dynamic = 'force-static';

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export const metadata = {
  title: 'Music Distribution Plans & Pricing | Soul Distribution',
  description:
    'Compare Basic (₹99/yr), Pro (₹599/yr), Premium (₹1,199/yr, 100% royalties) & YouTube OAC (₹499) plans for 150+ global streaming stores.',
  keywords: [
    'music distribution',
    'artist services',
    'spotify distribution',
    'youtube oac',
    'music marketing',
    'independent artists',
    'royalty distribution',
  ],
  alternates: {
    canonical: 'https://souldistribution.in/services',
  },
  openGraph: {
    title: 'Music Distribution Services | Soul Distribution',
    description:
      'Distribute your music to 150+ platforms with flexible plans offering up to 100% royalties. Get verified on YouTube with our Official Artist Channel service.',
    url: 'https://souldistribution.in/services',
    type: 'website',
    images: [
      {
        url: '/api/og/default',
        width: 1200,
        height: 630,
        alt: 'Soul Distribution Music Services',
      },
    ],
  },
};

const plans = [
  {
    id: 'basic',
    name: 'Basic Plan',
    price: '99',
    period: 'Year',
    description: 'Perfect for new artists beginning their journey',
    features: [
      'Unlimited Releases (1 Year)',
      '150+ Indian & International Stores',
      'Custom Release Date & Spotify Verification',
      'Content ID & Playlist Pitching',
      'Instagram Audio Page Linking',
      '24/7 Support | Approval in 24H | Live in 2 Days',
      'Lifetime Availability',
      '0% Royalties',
    ],
    popular: true,
    extraInfo: 'All this for just ₹99/year (Less than ₹10/month!)',
  },
  {
    id: 'pro',
    name: 'Pro Plan',
    price: '599',
    period: 'Year',
    description: 'For serious artists ready to grow their career',
    features: [
      'Unlimited Releases (1 Year)',
      '50% Royalties',
      '150+ Indian & International Stores',
      'Custom Release Date & Spotify Verification',
      'Content ID & Playlist Pitching',
      'Instagram Audio Page Linking',
      '24/7 Support | Approval in 24H | Live in 2 Days',
      'Lifetime Availability',
    ],
    popular: false,
    extraInfo: 'All this for just ₹599/year (Less than ₹50/month!)',
  },
  {
    id: 'premium',
    name: 'Premium Plan',
    price: '1199',
    period: 'Year',
    description: 'Complete solution for professional artists',
    features: [
      'Unlimited Releases (1 Year)',
      '100% Royalties',
      '150+ Indian & International Stores',
      'Custom Release Date & Spotify Verification',
      'Content ID & Playlist Pitching',
      'Instagram Audio Page Linking',
      '24/7 Support | Approval in 24H | Live in 2 Days',
      'Lifetime Availability',
    ],
    popular: false,
    extraInfo: 'All this for just ₹1199/year (Less than ₹100/month!)',
  },
];

const youtubeOAC = {
  id: 'youtube-oac',
  name: 'YouTube OAC Plan',
  price: '499',
  period: 'One-time',
  description: 'Get Verified on YouTube',
  features: [
    '1 Release',
    '100% Royalties (Limited Time)',
    'Verified Badge on YouTube',
    'Access to YouTube Analytics & Fan Insights',
    'Official "Music" Tag on Videos',
    'Custom Artist Profile & Banner on YouTube',
    'Lifetime Availability',
  ],
  popular: false,
};

const additionalFeatures = [
  'Original content requirements - ensure your music is 100% original',
  'No copyright strikes - we help you avoid potential issues',
  'Easy renewal process - keep your music live without interruption',
  'Simple payouts system with multiple withdrawal options',
  'Full transparency with detailed analytics and reports',
  'Easy migration if you decide to switch distributors',
];

const faqItems = [
  {
    question: 'What platforms will my music be available on?',
    answer:
      'Your music will be distributed to over 150 platforms including Spotify, Apple Music, YouTube Music, Instagram, TikTok, and all major Indian streaming services.',
  },
  {
    question: 'How long does it take for my music to go live?',
    answer:
      'We typically approve releases within 24 hours, and your music will be live on all platforms within 2-5 business days.',
  },
  {
    question: 'How do royalty payments work?',
    answer:
      'Royalty percentages vary by plan: Basic keeps 0%, Pro keeps 50%, and Premium keeps 100% of streaming and social/UGC/Content ID royalties (with no extra social cut). There is no minimum payout threshold, and monthly payouts are sent via UPI or bank transfer. GST and TDS apply as required.',
  },
  {
    question: 'What is a YouTube Official Artist Channel?',
    answer:
      'A YouTube Official Artist Channel (OAC) combines all your music content into one channel with a verified badge, custom branding, and enhanced analytics.',
  },
];

export default function ServicesPage() {
  const serviceOfferingsJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Music Distribution Services',
    description: 'Comprehensive music distribution services for independent artists',
    numberOfItems: plans.length + 1,
    itemListElement: [
      ...plans.map((plan, index) => ({
        '@type': 'Service',
        position: index + 1,
        name: plan.name,
        description: plan.description,
        offers: {
          '@type': 'Offer',
          price: plan.price,
          priceCurrency: 'INR',
          availability: 'https://schema.org/InStock',
          priceValidUntil: new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString(),
        },
        termsOfService: 'https://souldistribution.in/terms',
      })),
      {
        '@type': 'Service',
        position: plans.length + 1,
        name: youtubeOAC.name,
        description: youtubeOAC.description,
        offers: {
          '@type': 'Offer',
          price: youtubeOAC.price,
          priceCurrency: 'INR',
          availability: 'https://schema.org/InStock',
          priceValidUntil: new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString(),
        },
        termsOfService: 'https://souldistribution.in/terms',
      },
    ],
  };

  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqItems.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: { '@type': 'Answer', text: item.answer },
    })),
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    ...buildBreadcrumbJsonLd([
      { name: 'Home', url: '/' },
      { name: 'Services & Plans', url: '/services' },
    ]),
  };

  const servicesRelated = RESOURCE_LINKS.filter((item) =>
    [
      '/compare/tunecore-india-vs-soul-distribution',
      '/compare/distrokid-vs-soul-distribution',
      '/compare/free-vs-paid-music-distribution-india',
      '/guides/youtube-official-artist-channel-india',
    ].includes(item.href)
  );

  return (
    <div className="px-4 py-6 sm:px-6 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceOfferingsJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      <div className="mx-auto max-w-7xl space-y-8">
        {/* Hero */}
        <section className="cb-ocean p-8 sm:p-12 text-center">
          <div className="max-w-3xl mx-auto">
            <div className="flex flex-wrap justify-center gap-2 mb-4">
              <span className="inline-flex rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
                Plans &amp; Distribution
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white/85">
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Pricing verified: {PRICING_VERIFIED_DATE}</span>
              </span>
            </div>
            <h1 className="text-4xl md:text-5xl font-semibold tracking-tight mb-4">
              Distribute Your Music Worldwide
            </h1>
            <p className="text-lg sm:text-xl cb-muted mb-7">
              Affordable, transparent music distribution built for independent artists.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <a
                href="#plans"
                className="inline-flex h-11 items-center justify-center rounded-full bg-white px-7 text-sm font-semibold text-[#121212] hover:opacity-90"
              >
                View Plans
              </a>
              <Link
                href="/calculator"
                prefetch={false}
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-full border border-white/25 px-7 text-sm font-semibold text-white hover:bg-white/10"
              >
                <span>Royalty Calculator</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <a
                href="https://wa.me/8291121080"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 items-center justify-center rounded-full border border-white/25 px-7 text-sm font-semibold text-white hover:bg-white/10"
              >
                Contact Us
              </a>
            </div>
          </div>
        </section>

        {/* Key Benefits */}
        <section className="cb-pane p-6 sm:p-8 lg:p-10">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-semibold tracking-tight">Why Choose SoulDistribution?</h2>
            <p className="cb-muted mt-2 max-w-2xl mx-auto">
              We help independent artists share their music globally without steep fees or complicated contracts.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="cb-tile cb-sky p-6">
              <h3 className="text-lg font-bold mb-2">Global Reach</h3>
              <p className="text-sm cb-muted">
                Distribute your music to over 150 streaming platforms worldwide, including all major Indian services.
              </p>
            </div>
            <div className="cb-tile cb-mint p-6">
              <h3 className="text-lg font-bold mb-2">Flexible Royalties</h3>
              <p className="text-sm cb-muted">
                Choose from plans offering 0%, 50%, or 100% royalties with zero hidden fees.
              </p>
            </div>
            <div className="cb-tile cb-lemon p-6">
              <h3 className="text-lg font-bold mb-2">Complete Support</h3>
              <p className="text-sm cb-muted">
                Get fast approvals, 24/7 artist support, and transparent revenue reporting.
              </p>
            </div>
          </div>
        </section>

        {/* Distribution Plans */}
        <section id="plans" className="cb-pane p-6 sm:p-8 lg:p-10">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-semibold tracking-tight">Choose Your Plan</h2>
            <p className="cb-muted mt-2 max-w-2xl mx-auto">
              Select the distribution plan that matches your release goals and royalty preference.
            </p>
          </div>
          <PlansSection plans={plans} youtubeOAC={youtubeOAC} />
        </section>

        {/* Compare Plans */}
        <section className="space-y-6">
          <div className="text-center">
            <h2 className="text-3xl font-semibold tracking-tight">Compare Plans</h2>
            <p className="cb-muted mt-2">Every feature side by side across all plans.</p>
          </div>
          <PlansComparison plans={[...plans, youtubeOAC]} />
        </section>

        {/* Additional Features */}
        <section id="refund" className="cb-pane p-6 sm:p-8 lg:p-10">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-semibold tracking-tight">Additional Features</h2>
            <p className="cb-muted mt-2">Included across Soul Distribution plans.</p>
          </div>
          <FeatureList features={additionalFeatures} />
        </section>

        {/* Confirmed Payout, Rights & Availability Policies */}
        <ConfirmedPoliciesSummary />
        <PendingPoliciesNotice />

        {/* Compare & Artist Guide Links */}
        <RelatedResourcesGrid
          title="Compare Distributors & Read Guides"
          items={servicesRelated}
        />

        {/* FAQ */}
        <section className="cb-pane p-6 sm:p-8 lg:p-10">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-semibold tracking-tight">Frequently Asked Questions</h2>
          </div>
          <div className="max-w-3xl mx-auto space-y-4">
            {faqItems.map((item, index) => (
              <div
                key={index}
                className="rounded-[18px] bg-[var(--cb-glass-2)] p-5 shadow-[inset_0_0_0_1px_var(--cb-line)]"
              >
                <h3 className="text-lg font-semibold mb-2">{item.question}</h3>
                <p className="text-sm cb-muted">{item.answer}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
