import Link from 'next/link';
import { ArrowRight, BookOpen } from 'lucide-react';
import { ComparisonHero } from '@/components/compare/ComparisonShell';
import {
  PRICING_VERIFIED_DATE,
  RESOURCE_LINKS,
  SITE_URL,
  buildBreadcrumbJsonLd,
} from '@/lib/distribution-data';

export const dynamic = 'force-static';

export const metadata = {
  title: 'Independent Artist Music Distribution Guides | Soul',
  description:
    'Step-by-step guides for Indian artists: upload songs to Spotify, get a YouTube OAC badge, understand 2026 Spotify verification, and use ISRC/UPC codes.',
  alternates: { canonical: `${SITE_URL}/guides` },
  openGraph: {
    title: 'Independent Artist Music Distribution Guides | Soul Distribution',
    description:
      'Practical release checklists, verification walkthroughs, and metadata guides built for independent musicians in India.',
    url: `${SITE_URL}/guides`,
    type: 'website',
    images: [{ url: '/api/og/default', width: 1200, height: 630, alt: 'Soul Distribution Artist Guides' }],
  },
};

export default function GuidesIndexPage() {
  const guides = RESOURCE_LINKS.filter((item) => item.category === 'Guide');
  const compares = RESOURCE_LINKS.filter((item) => item.category === 'Compare').slice(0, 3);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      buildBreadcrumbJsonLd([
        { name: 'Home', url: '/' },
        { name: 'Guides', url: '/guides' },
      ]),
      {
        '@type': 'CollectionPage',
        name: 'Soul Distribution Artist Guides',
        url: `${SITE_URL}/guides`,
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
          badge="Artist Playbooks"
          title="Guides for Independent Artists in India"
          subtitle="Release specs, editorial pitching timelines, YouTube Official Artist Channel setup, Spotify’s 2026 badge rules, and ISRC/UPC fundamentals."
          breadcrumbs={[
            { name: 'Home', url: '/' },
            { name: 'Guides', url: '/guides' },
          ]}
          updatedLabel={PRICING_VERIFIED_DATE}
          primaryCta={{ href: '/guides/upload-song-to-spotify-india', label: 'Start Release Guide' }}
          secondaryCta={{ href: '/compare', label: 'Compare Distributors' }}
        />

        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-[var(--cb-primary)]" aria-hidden="true" />
            <h2 className="text-2xl font-semibold tracking-tight">All Artist Guides</h2>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {guides.map((g) => (
              <Link
                key={g.href}
                href={g.href}
                prefetch={false}
                className="cb-pane group flex flex-col justify-between gap-4 p-6 transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-[var(--cb-shadow-lift)]"
              >
                <div className="space-y-2">
                  <span className="inline-flex rounded-full bg-[var(--cb-well)] px-2.5 py-0.5 text-[11px] font-semibold cb-muted">
                    Guide
                  </span>
                  <h3 className="text-xl font-semibold tracking-tight group-hover:underline">
                    {g.title}
                  </h3>
                  <p className="text-sm leading-relaxed cb-muted">{g.description}</p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold">
                  <span>Read guide</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </span>
              </Link>
            ))}
          </div>
        </section>

        <section className="cb-pane space-y-4 p-6 sm:p-8">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <h2 className="text-2xl font-semibold tracking-tight">Compare Before You Release</h2>
            <Link href="/compare" prefetch={false} className="cb-btn cb-btn-sm">
              <span>All Comparisons</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {compares.map((c) => (
              <Link
                key={c.href}
                href={c.href}
                prefetch={false}
                className="rounded-[18px] bg-[var(--cb-glass-2)] p-4 shadow-[inset_0_0_0_1px_var(--cb-line)] transition-colors hover:bg-[var(--cb-glass-3)]"
              >
                <h3 className="text-sm font-semibold">{c.shortTitle}</h3>
                <p className="mt-1 text-xs leading-relaxed cb-muted">{c.description}</p>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
