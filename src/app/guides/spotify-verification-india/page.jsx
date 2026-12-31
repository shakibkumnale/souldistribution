import Link from 'next/link';
import { ArrowRight, BadgeCheck, CheckCircle2, ShieldCheck } from 'lucide-react';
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
  title: 'Spotify Verification India (2026): Registered vs Verified',
  description:
    'Understand Spotify’s 2026 update separating "Registered Artist" (Spotify for Artists access) from the "Verified by Spotify" authenticity badge in India.',
  alternates: { canonical: `${SITE_URL}/guides/spotify-verification-india` },
  openGraph: {
    title: 'Spotify Verification India (2026): Registered vs Verified',
    description:
      'How Indian artists claim Spotify for Artists, earn Registered Artist status, and qualify for the Verified by Spotify badge.',
    url: `${SITE_URL}/guides/spotify-verification-india`,
    type: 'article',
    images: [{ url: '/api/og/default', width: 1200, height: 630, alt: 'Spotify Verification India 2026' }],
  },
};

const FAQ_ITEMS = [
  {
    question: 'Did Spotify change its blue verified checkmark in 2026?',
    answer:
      'Yes. In 2026, Spotify transitioned the older "Verified Artist" label associated with claiming Spotify for Artists into "Registered Artist" status, while rolling out a separate "Verified by Spotify" authenticity badge tied to sustained listener activity and off-platform presence.',
  },
  {
    question: 'Can a distributor guarantee the "Verified by Spotify" badge?',
    answer:
      'No distributor can sell or guarantee Spotify’s authenticity badge. Distributors help get your catalog live and connect your Spotify for Artists claim for Registered Artist access; authenticity badges are decided solely by Spotify.',
  },
  {
    question: 'How do Indian indie artists pitch to Spotify editorial playlists?',
    answer:
      'Inside Spotify for Artists, submit your upcoming unreleased track at least 7 days (ideally 2–4 weeks) before release date. Fill out accurate language, genre, mood, city/culture tags, and a concise pitch story.',
  },
];

export default function SpotifyVerificationGuidePage() {
  const related = getRelatedResources('/guides/spotify-verification-india', 4);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        headline: 'Spotify Verification in India (2026): Registered Artist vs Verified by Spotify',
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
        { name: 'Spotify Verification India', url: '/guides/spotify-verification-india' },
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
          badge="2026 Platform Update"
          title="Spotify Verification in India: Registered Artist vs Verified by Spotify"
          subtitle="Spotify’s artist badge system changed in 2026. Here is how claiming Spotify for Artists works today, what distributors can (and cannot) do, and how to position your profile for editorial playlists."
          breadcrumbs={[
            { name: 'Home', url: '/' },
            { name: 'Guides', url: '/guides' },
            { name: 'Spotify Verification India', url: '/guides/spotify-verification-india' },
          ]}
          updatedLabel={PRICING_VERIFIED_DATE}
          primaryCta={{ href: '/guides/upload-song-to-spotify-india', label: 'Upload to Spotify Guide' }}
          secondaryCta={{ href: '/guides/youtube-official-artist-channel-india', label: 'YouTube OAC Guide' }}
        />

        {/* Side-by-side 2026 Status Comparison */}
        <section className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <article className="cb-tile cb-sky space-y-3 p-6 sm:p-8">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-6 w-6" aria-hidden="true" />
              <span className="rounded-full bg-white/60 px-2.5 py-0.5 text-[11px] font-bold">
                Claimable via Dashboard
              </span>
            </div>
            <h2 className="text-2xl font-bold tracking-tight">Registered Artist</h2>
            <p className="text-sm leading-relaxed cb-muted">
              Replaces the former automatic blue checkmark from claiming Spotify for Artists. Once you have at least one release delivered by your distributor, claiming your profile grants bio editing, Canvas uploads, Analytics, and editorial playlist pitching.
            </p>
          </article>

          <article className="cb-ocean space-y-3 p-6 sm:p-8">
            <div className="flex items-center gap-2">
              <BadgeCheck className="h-6 w-6" aria-hidden="true" />
              <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-bold">
                Spotify-Evaluated
              </span>
            </div>
            <h2 className="text-2xl font-bold tracking-tight">Verified by Spotify</h2>
            <p className="text-sm leading-relaxed text-white/85">
              A separate authenticity badge awarded by Spotify—not automatic after claiming your profile. Eligibility emphasizes sustained real listener activity, catalog consistency, and recognizable off-platform artist presence.
            </p>
          </article>
        </section>

        <section className="cb-pane space-y-5 p-6 sm:p-8">
          <h2 className="text-2xl font-semibold tracking-tight">How to Strengthen Your Spotify Profile in India</h2>
          <ul className="grid grid-cols-1 gap-3 text-sm cb-muted sm:grid-cols-2">
            {[
              'Keep your artist name consistent across Spotify, Instagram, YouTube OAC, and press bios.',
              'Claim Spotify for Artists immediately after your first distributed release is ingested.',
              'Upload high-resolution header artwork, a concise factual bio, and official social links.',
              'Pitch upcoming songs 2–4 weeks ahead using accurate Indian language and regional tags.',
              'Avoid paid botted playlist services—artificial streams risk takedowns and disqualifications.',
              'Pair Spotify claiming with a YouTube Official Artist Channel (OAC) for unified search trust.',
            ].map((tip) => (
              <li key={tip} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 flex-none text-[var(--cb-up)]" aria-hidden="true" />
                <span>{tip}</span>
              </li>
            ))}
          </ul>
          <div className="pt-2">
            <Link href="/services#plans" prefetch={false} className="cb-btn cb-btn-ink cb-btn-sm">
              <span>Distribute With Soul</span>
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
