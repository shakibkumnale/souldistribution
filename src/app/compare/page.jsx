import Link from 'next/link';
import { ArrowRight, Calculator, Scale } from 'lucide-react';
import {
  AffiliationDisclosure,
  ComparisonHero,
  PendingPoliciesNotice,
} from '@/components/compare/ComparisonShell';
import {
  PRICING_VERIFIED_DATE,
  RESOURCE_LINKS,
  SITE_URL,
  buildBreadcrumbJsonLd,
} from '@/lib/distribution-data';

export const dynamic = 'force-static';

export const metadata = {
  title: 'Compare Music Distributors in India (2026) | Soul',
  description:
    'Transparent 2026 comparisons of Soul Distribution against TuneCore India, DistroKid, RouteNote, Madverse Music, and CD Baby for Indian indie artists.',
  alternates: { canonical: `${SITE_URL}/compare` },
  openGraph: {
    title: 'Compare Music Distributors in India (2026) | Soul Distribution',
    description:
      'Side-by-side INR pricing, royalty splits, social monetization fees, and payout trade-offs for independent artists in India.',
    url: `${SITE_URL}/compare`,
    type: 'website',
    images: [{ url: '/api/og/default', width: 1200, height: 630, alt: 'Music Distributor Comparisons India' }],
  },
};

export default function CompareIndexPage() {
  const comparisons = RESOURCE_LINKS.filter((item) => item.category === 'Compare');
  const guides = RESOURCE_LINKS.filter((item) => item.category === 'Guide');

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      buildBreadcrumbJsonLd([
        { name: 'Home', url: '/' },
        { name: 'Compare', url: '/compare' },
      ]),
      {
        '@type': 'CollectionPage',
        name: 'Music Distributor Comparisons for India (2026)',
        url: `${SITE_URL}/compare`,
        description: metadata.description,
      },
    ],
  };

  return (
    <div className="px-4 py-6 sm:px-6 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="mx-auto max-w-7xl space-y-8">
        <ComparisonHero
          badge="Comparison Hub"
          title="Compare Music Distributors in India"
          subtitle="Honest INR pricing breakdowns, hidden add-on math, and balanced trade-offs across the major distributors used by independent Indian artists."
          breadcrumbs={[
            { name: 'Home', url: '/' },
            { name: 'Compare', url: '/compare' },
          ]}
          updatedLabel={PRICING_VERIFIED_DATE}
          primaryCta={{
            href: '/compare/best-music-distributors-india',
            label: '6-Way Comparison Matrix',
          }}
          secondaryCta={{
            href: '/calculator',
            label: 'Royalty Calculator',
          }}
        />

        <AffiliationDisclosure />

        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Scale className="h-5 w-5 text-[var(--cb-primary)]" aria-hidden="true" />
            <h2 className="text-2xl font-semibold tracking-tight">All Comparisons</h2>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {comparisons.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                prefetch={false}
                className="cb-pane group flex flex-col justify-between gap-5 p-6 transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-[var(--cb-shadow-lift)]"
              >
                <div className="space-y-2.5">
                  <span className="inline-flex rounded-full bg-[var(--cb-well)] px-2.5 py-0.5 text-[11px] font-semibold cb-muted">
                    2026 Comparison
                  </span>
                  <h3 className="text-xl font-semibold tracking-tight group-hover:underline">
                    {item.title}
                  </h3>
                  <p className="text-sm leading-relaxed cb-muted">{item.description}</p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold">
                  <span>View comparison</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </span>
              </Link>
            ))}

            <Link
              href="/calculator"
              prefetch={false}
              className="cb-tile cb-mint group flex flex-col justify-between gap-5 p-6 transition-transform duration-200 hover:-translate-y-0.5"
            >
              <div className="space-y-2.5">
                <span className="inline-flex items-center gap-1 rounded-full bg-white/60 px-2.5 py-0.5 text-[11px] font-semibold">
                  <Calculator className="h-3 w-3" aria-hidden="true" />
                  <span>Interactive Tool</span>
                </span>
                <h3 className="text-xl font-semibold tracking-tight">
                  Streaming Royalty Calculator (INR / USD)
                </h3>
                <p className="text-sm leading-relaxed cb-muted">
                  Estimate Spotify, Apple Music, YouTube Music &amp; JioSaavn earnings and compare royalty tiers.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold">
                <span>Open calculator</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </span>
            </Link>
          </div>
        </section>

        <section className="cb-pane space-y-5 p-6 sm:p-8">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <h2 className="text-2xl font-semibold tracking-tight">Step-by-Step Artist Guides</h2>
            <Link href="/guides" prefetch={false} className="cb-btn cb-btn-sm">
              <span>All Guides</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {guides.map((g) => (
              <Link
                key={g.href}
                href={g.href}
                prefetch={false}
                className="rounded-[18px] bg-[var(--cb-glass-2)] p-4 shadow-[inset_0_0_0_1px_var(--cb-line)] transition-colors hover:bg-[var(--cb-glass-3)]"
              >
                <h3 className="text-sm font-semibold">{g.shortTitle}</h3>
                <p className="mt-1 text-xs leading-relaxed cb-muted">{g.description}</p>
              </Link>
            ))}
          </div>
        </section>

        <PendingPoliciesNotice />
      </div>
    </div>
  );
}
