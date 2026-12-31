import Link from 'next/link';
import { ArrowRight, CheckCircle2, Disc3, Image as ImageIcon, Calendar } from 'lucide-react';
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
  title: 'How to Upload a Song to Spotify in India (2026 Guide)',
  description:
    'Step-by-step checklist to upload your song to Spotify, Apple Music & JioSaavn from India: WAV specs, 3000px artwork, ISRC codes & editorial pitching.',
  alternates: { canonical: `${SITE_URL}/guides/upload-song-to-spotify-india` },
  openGraph: {
    title: 'How to Upload a Song to Spotify in India (2026 Guide)',
    description:
      'Exact audio master specs, artwork requirements, metadata rules, and editorial pitching lead times for Indian indie artists.',
    url: `${SITE_URL}/guides/upload-song-to-spotify-india`,
    type: 'article',
    images: [{ url: '/api/og/default', width: 1200, height: 630, alt: 'Upload Song to Spotify India Guide' }],
  },
};

const STEPS = [
  {
    name: 'Prepare a lossless WAV or FLAC master',
    text: 'Export stereo 16-bit or 24-bit WAV/FLAC at 44.1 kHz (avoid MP3 conversions, clipping, or copyrighted uncleared samples).',
  },
  {
    name: 'Design store-compliant 3000×3000px artwork',
    text: 'Use RGB JPEG or PNG at least 3000×3000 pixels. Include only artist name and release title—no URLs, prices, streaming logos, or blurry phone crops.',
  },
  {
    name: 'Choose a distributor and release date',
    text: 'Pick a distributor supporting Indian stores and INR billing. Set your release date 2–4 weeks out so you can pitch Spotify editorial playlists ahead of launch.',
  },
  {
    name: 'Submit complete metadata & credits',
    text: 'Match exact artist capitalization, label/copyright lines, explicit flag, language (Hindi, Punjabi, Marathi, English, etc.), and songwriter legal names.',
  },
  {
    name: 'QC approval & ISRC / UPC generation',
    text: 'After submission, Soul Distribution typically completes QC in ~24 hours, assigns ISRC & UPC codes, and delivers to Spotify, Apple Music, YouTube Music & JioSaavn.',
  },
  {
    name: 'Claim Spotify for Artists & pitch before release',
    text: 'Once ingested, claim your profile inside Spotify for Artists (Registered Artist status), submit your editorial pitch at least 7 days prior, and link Instagram Audio.',
  },
];

const FAQ_ITEMS = [
  {
    question: 'Can I upload directly to Spotify without a distributor in India?',
    answer:
      'No. Spotify requires independent artists to deliver music through a licensed digital distributor such as Soul Distribution, TuneCore India, DistroKid, RouteNote, Madverse, or CD Baby.',
  },
  {
    question: 'How long before release should I upload my song?',
    answer:
      'While tracks can go live in 2–5 business days via Soul Distribution, submitting 14–28 days before release gives you enough lead time for Spotify editorial playlist pitching and pre-save campaigns.',
  },
  {
    question: 'Do I lose streams if I later switch distributors?',
    answer:
      'No—as long as you keep the exact same ISRC codes, track titles, and audio duration when migrating releases. Read our ISRC & UPC guide for the full checklist.',
  },
];

export default function UploadToSpotifyGuidePage() {
  const related = getRelatedResources('/guides/upload-song-to-spotify-india', 4);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'HowTo',
        name: 'How to Upload a Song to Spotify in India',
        description: metadata.description,
        step: STEPS.map((s, idx) => ({
          '@type': 'HowToStep',
          position: idx + 1,
          name: s.name,
          text: s.text,
        })),
      },
      buildBreadcrumbJsonLd([
        { name: 'Home', url: '/' },
        { name: 'Guides', url: '/guides' },
        { name: 'Upload a Song to Spotify India', url: '/guides/upload-song-to-spotify-india' },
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
          badge="Step-by-Step Guide"
          title="How to Upload a Song to Spotify in India (2026)"
          subtitle="Everything you need to release clean, store-compliant singles, EPs, and albums on Spotify, Apple Music, YouTube Music, and JioSaavn—without delays or rejections."
          breadcrumbs={[
            { name: 'Home', url: '/' },
            { name: 'Guides', url: '/guides' },
            { name: 'Upload to Spotify India', url: '/guides/upload-song-to-spotify-india' },
          ]}
          updatedLabel={PRICING_VERIFIED_DATE}
          primaryCta={{ href: '/services#plans', label: 'Start Distributing' }}
          secondaryCta={{ href: '/compare/free-vs-paid-music-distribution-india', label: 'Free vs Paid Guide' }}
        />

        {/* Quick Spec Cards */}
        <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="cb-tile cb-sky space-y-2 p-6">
            <Disc3 className="h-7 w-7" aria-hidden="true" />
            <h2 className="text-lg font-bold">Audio Master Specs</h2>
            <p className="text-sm cb-muted">
              16-bit or 24-bit stereo <strong>WAV or FLAC</strong>, 44.1 kHz sample rate. Avoid MP3 upsamples or excessive limiter distortion.
            </p>
          </div>
          <div className="cb-tile cb-mint space-y-2 p-6">
            <ImageIcon className="h-7 w-7" aria-hidden="true" />
            <h2 className="text-lg font-bold">Cover Artwork Specs</h2>
            <p className="text-sm cb-muted">
              Square <strong>3000×3000px</strong> RGB JPEG/PNG. Keep text minimal (artist + title only); zero watermarks, URLs, or store logos.
            </p>
          </div>
          <div className="cb-tile cb-lemon space-y-2 p-6">
            <Calendar className="h-7 w-7" aria-hidden="true" />
            <h2 className="text-lg font-bold">Ideal Release Window</h2>
            <p className="text-sm cb-muted">
              Approve in ~24h and live in 2–5 business days, or schedule <strong>2–4 weeks ahead</strong> for Spotify editorial pitching.
            </p>
          </div>
        </section>

        {/* 6 Steps */}
        <section className="cb-pane space-y-6 p-6 sm:p-8 lg:p-10">
          <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            6 Steps From Studio Master to Live Stream
          </h2>
          <ol className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {STEPS.map((step, idx) => (
              <li
                key={step.name}
                className="flex gap-4 rounded-[18px] bg-[var(--cb-glass-2)] p-5 shadow-[inset_0_0_0_1px_var(--cb-line)]"
              >
                <span className="inline-flex h-8 w-8 flex-none items-center justify-center rounded-full bg-[var(--cb-pill)] text-xs font-bold text-[var(--cb-on-pill)] tabular-nums">
                  {idx + 1}
                </span>
                <div className="space-y-1">
                  <h3 className="text-base font-semibold">{step.name}</h3>
                  <p className="text-sm leading-relaxed cb-muted">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* Common Rejection Triggers */}
        <section className="cb-pane grid grid-cols-1 gap-6 p-6 sm:p-8 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-7">
            <h2 className="text-2xl font-semibold tracking-tight">Avoid Common Store Rejections</h2>
            <ul className="space-y-2.5 text-sm cb-muted">
              {[
                'Generic type-beat audio loops without exclusive license clearance (triggers Content ID conflicts).',
                'Mismatch between artist name capitalization in metadata and existing Spotify artist profile.',
                'Including "feat." inside track title in non-standard formats instead of structured collaborator credits.',
                'Instagram handles, QR codes, or "Out Now" badges pasted on cover art.',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 flex-none text-[var(--cb-up)]" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="cb-ocean flex flex-col justify-between gap-4 p-6 lg:col-span-5">
            <div className="space-y-2">
              <h3 className="text-xl font-bold">Next Step After Uploading</h3>
              <p className="text-sm text-white/85">
                Claim your Spotify for Artists profile and understand Spotify’s 2026 badge system, or protect your catalog with ISRC &amp; UPC codes.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <Link
                href="/guides/spotify-verification-india"
                prefetch={false}
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-5 text-xs font-semibold text-[#121212] hover:opacity-90"
              >
                <span>Spotify Verification Guide</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <Link
                href="/guides/isrc-upc-explained"
                prefetch={false}
                className="inline-flex h-10 items-center rounded-full border border-white/30 px-4 text-xs font-semibold text-white hover:bg-white/10"
              >
                ISRC &amp; UPC Guide
              </Link>
            </div>
          </div>
        </section>

        <ComparisonFaqList items={FAQ_ITEMS} />

        <RelatedResourcesGrid items={related} />
      </div>
    </div>
  );
}
