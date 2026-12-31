import Link from 'next/link';
import { ArrowRight, CheckCircle2, Youtube } from 'lucide-react';
import CopyTemplateBox from '@/components/compare/CopyTemplateBox';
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
  title: 'YouTube Official Artist Channel (OAC) Guide India (2026)',
  description:
    'Learn how Indian artists get a YouTube Official Artist Channel (OAC): eligibility rules, Topic channel merge, request template & ₹499 OAC plan.',
  alternates: { canonical: `${SITE_URL}/guides/youtube-official-artist-channel-india` },
  openGraph: {
    title: 'YouTube Official Artist Channel (OAC) Guide India (2026)',
    description:
      'Step-by-step OAC eligibility checklist, Topic channel merge explanation, and ready-to-copy OAC request template.',
    url: `${SITE_URL}/guides/youtube-official-artist-channel-india`,
    type: 'article',
    images: [{ url: '/api/og/default', width: 1200, height: 630, alt: 'YouTube Official Artist Channel India Guide' }],
  },
};

const REQUEST_TEMPLATE = `Subject: YouTube Official Artist Channel (OAC) Request — [Your Artist Name]

Hi Soul Distribution Team,

I would like to request a YouTube Official Artist Channel (OAC) merge for my artist profile.

- Official Artist Name: [Exact name matching DSP releases]
- Personal/Owned YouTube Channel URL: [https://www.youtube.com/@yourhandle]
- Auto-Generated Topic Channel URL: [https://www.youtube.com/channel/...]
- Official Release Title & ISRC: [Song Title] / [ISRC Code]
- Confirmation: My owned channel has no active copyright or Community Guidelines strikes and represents only my artist brand.

Thanks,
[Your Name / Phone or WhatsApp]`;

const ELIGIBILITY = [
  'Own and operate a dedicated YouTube channel representing one artist or band (not a compilation or label channel).',
  'Have at least one official release delivered to YouTube Music via a distributor (generating a Topic channel).',
  'Ensure your personal channel name matches the official artist name on your distributed releases.',
  'Maintain good channel standing with zero active copyright strikes or Community Guidelines violations.',
];

const FAQ_ITEMS = [
  {
    question: 'What happens to my subscribers and views after an OAC merge?',
    answer:
      'YouTube merges your Owned & Operated channel with your auto-generated Topic channel and VEVO channel (if any). Subscribers consolidate into one channel, your existing videos stay intact, and you gain the Official Music note badge plus YouTube Analytics for Artists.',
  },
  {
    question: 'How much does YouTube OAC setup cost on Soul Distribution?',
    answer:
      'Soul Distribution offers a dedicated ₹499 one-time YouTube OAC Plan on /services that includes 1 distributed release plus OAC verification submission support. Final approval timeline depends on YouTube review.',
  },
  {
    question: 'Can a record label or podcast channel get an OAC?',
    answer:
      'No. YouTube reserves Official Artist Channels exclusively for individual artists or bands—multi-artist label hubs and curator channels are not eligible.',
  },
];

export default function YouTubeOacGuidePage() {
  const related = getRelatedResources('/guides/youtube-official-artist-channel-india', 4);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'HowTo',
        name: 'How to Get a YouTube Official Artist Channel (OAC) in India',
        description: metadata.description,
        step: [
          { '@type': 'HowToStep', position: 1, name: 'Release a song to YouTube Music', text: 'Distribute at least one official single or album so YouTube generates a Topic channel.' },
          { '@type': 'HowToStep', position: 2, name: 'Verify channel eligibility', text: 'Ensure your owned channel represents a single artist, matches your release name, and has no active strikes.' },
          { '@type': 'HowToStep', position: 3, name: 'Submit OAC merge request', text: 'Provide your owned channel URL, Topic channel URL, and ISRC through your distributor.' },
          { '@type': 'HowToStep', position: 4, name: 'Wait for YouTube review & merge', text: 'Once approved, YouTube combines your Topic releases, adds the music note badge, and unlocks Analytics for Artists.' },
        ],
      },
      buildBreadcrumbJsonLd([
        { name: 'Home', url: '/' },
        { name: 'Guides', url: '/guides' },
        { name: 'YouTube Official Artist Channel India', url: '/guides/youtube-official-artist-channel-india' },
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
          badge="YouTube OAC Playbook"
          title="How to Get a YouTube Official Artist Channel (OAC) in India"
          subtitle="Merge your personal channel and auto-generated Topic channel into one verified Official Artist Channel with the music note badge and Analytics for Artists."
          breadcrumbs={[
            { name: 'Home', url: '/' },
            { name: 'Guides', url: '/guides' },
            { name: 'YouTube OAC Guide', url: '/guides/youtube-official-artist-channel-india' },
          ]}
          updatedLabel={PRICING_VERIFIED_DATE}
          primaryCta={{ href: '/services#youtube-oac', label: 'YouTube OAC Plan (₹499)' }}
          secondaryCta={{ href: '/guides/spotify-verification-india', label: 'Spotify Verification Guide' }}
        />

        <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="cb-pane space-y-4 p-6 sm:p-8 lg:col-span-7">
            <h2 className="text-2xl font-semibold tracking-tight">OAC Eligibility Checklist</h2>
            <ul className="space-y-3 text-sm cb-muted">
              {ELIGIBILITY.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 flex-none text-[var(--cb-up)]" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="cb-ocean flex flex-col justify-between gap-4 p-6 sm:p-8 lg:col-span-5">
            <div className="space-y-3">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-white/15">
                <Youtube className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 className="text-2xl font-bold tracking-tight">Soul YouTube OAC Plan — ₹499</h2>
              <p className="text-sm text-white/85">
                One-time setup package listed on our Services page: includes 1 distributed release, OAC submission support, and YouTube Analytics access once approved by YouTube.
              </p>
            </div>
            <Link
              href="/services#youtube-oac"
              prefetch={false}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-white px-6 text-sm font-semibold text-[#121212] hover:opacity-90"
            >
              <span>View ₹499 OAC Package</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-semibold tracking-tight">Copy-Paste OAC Request Template</h2>
          <p className="text-sm cb-muted">
            Fill in the bracketed fields and send this via WhatsApp or our Contact page after your track is live on YouTube Music.
          </p>
          <CopyTemplateBox title="OAC Merge Request Email / Message" text={REQUEST_TEMPLATE} />
        </section>

        <ComparisonFaqList items={FAQ_ITEMS} />

        <RelatedResourcesGrid items={related} />
      </div>
    </div>
  );
}
