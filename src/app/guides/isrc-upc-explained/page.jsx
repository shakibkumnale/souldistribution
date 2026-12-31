import Link from 'next/link';
import { ArrowRight, Barcode, CheckCircle2, Hash } from 'lucide-react';
import {
  ComparisonHero,
  RelatedResourcesGrid,
} from '@/components/compare/ComparisonShell';
import { ComparisonFaqList } from '@/components/compare/ComparisonMatrix';
import {
  PRICING_VERIFIED_DATE,
  SITE_URL,
  buildBreadcrumbJsonLd,
  getRelatedResources,
} from '@/lib/distribution-data';

export const dynamic = 'force-static';

export const metadata = {
  title: 'ISRC & UPC Codes Explained for Indie Artists in India',
  description:
    'Learn what ISRC and UPC codes do, how Soul Distribution assigns them, and how to preserve streams and playlists when switching music distributors.',
  alternates: { canonical: `${SITE_URL}/guides/isrc-upc-explained` },
  openGraph: {
    title: 'ISRC & UPC Codes Explained for Indie Artists in India',
    description:
      'Protect streaming history, track royalties accurately, and migrate releases cleanly with ISRC and UPC codes.',
    url: `${SITE_URL}/guides/isrc-upc-explained`,
    type: 'article',
    images: [{ url: '/api/og/default', width: 1200, height: 630, alt: 'ISRC and UPC Codes Explained' }],
  },
};

const FAQ_ITEMS = [
  {
    question: 'Do I need to buy my own ISRC or UPC codes in India?',
    answer:
      'No for most independent releases. Approved submissions through Soul Distribution and major distributors are assigned valid ISRC and UPC codes automatically for delivery and royalty tracking.',
  },
  {
    question: 'What happens if I re-upload the same song with a new ISRC?',
    answer:
      'Streaming platforms may treat it as a brand-new recording, breaking existing play counts, saves, and playlist placements. Always reuse your original ISRC when migrating a previously released master.',
  },
];

export default function IsrcUpcGuidePage() {
  const related = getRelatedResources('/guides/isrc-upc-explained', 4);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        headline: 'ISRC & UPC Codes Explained for Independent Artists in India',
        description: metadata.description,
        dateModified: '2026-12-31',
        publisher: {
          '@type': 'Organization',
          name: 'Soul Distribution',
          url: SITE_URL,
        },
      },
      buildBreadcrumbJsonLd([
        { name: 'Home', url: '/' },
        { name: 'Guides', url: '/guides' },
        { name: 'ISRC & UPC Explained', url: '/guides/isrc-upc-explained' },
      ]),
      {
        '@type': 'FAQPage',
        mainEntity: FAQ_ITEMS.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: { '@type': 'Answer', text: item.answer },
        })),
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
          badge="Metadata Fundamentals"
          title="ISRC & UPC Codes Explained for Independent Artists"
          subtitle="Two 12-character identifiers power every streaming royalty payout and keep your play counts intact whenever you switch distributors."
          breadcrumbs={[
            { name: 'Home', url: '/' },
            { name: 'Guides', url: '/guides' },
            { name: 'ISRC & UPC Explained', url: '/guides/isrc-upc-explained' },
          ]}
          updatedLabel={PRICING_VERIFIED_DATE}
          primaryCta={{ href: '/guides/upload-song-to-spotify-india', label: 'Upload Guide' }}
          secondaryCta={{ href: '/services#plans', label: 'See Plans' }}
        />

        <section className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <article className="cb-tile cb-sky space-y-3 p-6 sm:p-8">
            <Hash className="h-7 w-7" aria-hidden="true" />
            <h2 className="text-2xl font-bold tracking-tight">ISRC (Track-Level ID)</h2>
            <p className="text-sm leading-relaxed cb-muted">
              <strong>International Standard Recording Code</strong> — uniquely identifies an individual audio recording (every track on an EP/album gets its own ISRC, and a remix/sped-up version gets a distinct ISRC).
            </p>
            <p className="rounded-[12px] bg-white/55 px-3 py-2 font-mono text-xs font-semibold">
              Example format: CC-XXX-26-00001
            </p>
          </article>

          <article className="cb-tile cb-mint space-y-3 p-6 sm:p-8">
            <Barcode className="h-7 w-7" aria-hidden="true" />
            <h2 className="text-2xl font-bold tracking-tight">UPC (Release-Level ID)</h2>
            <p className="text-sm leading-relaxed cb-muted">
              <strong>Universal Product Code</strong> — identifies the overall release package (a Single, EP, or Album). Even a 1-track single has one UPC plus one ISRC.
            </p>
            <p className="rounded-[12px] bg-white/55 px-3 py-2 font-mono text-xs font-semibold">
              12–13 digit numeric barcode
            </p>
          </article>
        </section>

        <section className="cb-pane space-y-4 p-6 sm:p-8">
          <h2 className="text-2xl font-semibold tracking-tight">
            Switching Distributors Without Losing Streams
          </h2>
          <ol className="space-y-3 text-sm cb-muted">
            {[
              'Export your original audio master, 3000×3000px artwork, track titles, UPC, and exact ISRC codes from your previous distributor.',
              'Re-deliver the release through the new distributor using those identical ISRC codes (and same track duration/artist name).',
              'Wait until the new delivery goes live and links to the same Spotify track ID, then request takedown from the old distributor.',
              'Double-check Soul Distribution catalog entries anytime to keep metadata accurate across releases.',
            ].map((step) => (
              <li key={step} className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 flex-none text-[var(--cb-up)]" aria-hidden="true" />
                <span>{step}</span>
              </li>
            ))}
          </ol>
          <div className="pt-2">
            <Link href="/compare/best-music-distributors-india" prefetch={false} className="cb-btn cb-btn-ink cb-btn-sm">
              <span>Compare Distributors</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </section>

        <ComparisonFaqList items={FAQ_ITEMS} />

        <RelatedResourcesGrid items={related} />
      </div>
    </div>
  );
}
