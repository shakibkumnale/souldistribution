import Link from 'next/link';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import CostBreakdownWidget from '@/components/compare/CostBreakdownWidget';
import {
  AffiliationDisclosure,
  ComparisonHero,
  PendingPoliciesNotice,
  RelatedResourcesGrid,
} from '@/components/compare/ComparisonShell';
import { ComparisonFaqList, ComparisonMatrix } from '@/components/compare/ComparisonMatrix';
import {
  COMPETITORS,
  PRICING_VERIFIED_DATE,
  SITE_URL,
  buildBreadcrumbJsonLd,
  getRelatedResources,
} from '@/lib/distribution-data';

export const dynamic = 'force-static';

export const metadata = {
  title: 'TuneCore India vs Soul Distribution: INR Pricing (2026)',
  description:
    'Compare TuneCore India (₹1,599+GST/yr, 20% social fee) vs Soul Distribution (₹1,199/yr Premium, ₹99 Basic) on INR pricing, royalties, and features.',
  alternates: {
    canonical: `${SITE_URL}/compare/tunecore-india-vs-soul-distribution`,
  },
  openGraph: {
    title: 'TuneCore India vs Soul Distribution: INR Pricing (2026)',
    description:
      'Head-to-head comparison of INR subscription fees, GST, social monetization cuts, Direct Advance, YouTube OAC, and support.',
    url: `${SITE_URL}/compare/tunecore-india-vs-soul-distribution`,
    type: 'article',
    images: [{ url: '/api/og/default', width: 1200, height: 630, alt: 'TuneCore India vs Soul Distribution' }],
  },
};

const FAQ_ITEMS = [
  {
    question: 'Is Soul Distribution cheaper than TuneCore India in 2026?',
    answer:
      'On published base annual pricing for 100% DSP royalties, Soul Distribution Premium is ₹1,199/yr versus TuneCore India Rising/Core at ₹1,599 + GST/yr (₹400+ less per year before any applicable Soul GST). Soul also offers Basic at ₹99/yr (0% royalties) and Pro at ₹599/yr (50% royalties).',
  },
  {
    question: 'What does TuneCore India offer that Soul Distribution does not?',
    answer:
      'TuneCore India offers Direct Advance financing (via RoyFi) for qualifying artists, mature enterprise daily trend dashboards, and YouTube OAC included directly on plans rather than purchased as a separate ₹499 package.',
  },
  {
    question: 'How do social monetization (Instagram / TikTok / YouTube) fees compare?',
    answer:
      'TuneCore India publicly lists a 20% fee on TikTok, Instagram, Facebook, and YouTube monetization. Soul Distribution charges no extra social/UGC or Content ID cut — artists receive the same royalty share as their active plan (0% Basic / 50% Pro / 100% Premium).',
  },
];

export default function TuneCoreVsSoulPage() {
  const tc = COMPETITORS['tunecore-india'];
  const soul = COMPETITORS.soul;
  const related = getRelatedResources('/compare/tunecore-india-vs-soul-distribution', 4);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'ItemList',
        name: 'TuneCore India vs Soul Distribution (2026)',
        numberOfItems: 2,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: soul.name, url: soul.officialUrl },
          { '@type': 'ListItem', position: 2, name: tc.name, url: tc.officialUrl },
        ],
      },
      buildBreadcrumbJsonLd([
        { name: 'Home', url: '/' },
        { name: 'Compare', url: '/compare' },
        { name: 'TuneCore India vs Soul Distribution', url: '/compare/tunecore-india-vs-soul-distribution' },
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
          badge="Head-to-Head · INR Plans"
          title="TuneCore India vs Soul Distribution: Which Should You Pick?"
          subtitle="Both platforms offer native INR pricing and Indian DSP reach. Here is the honest breakdown of base fees, GST, social monetization cuts, Direct Advance, YouTube OAC, and support."
          breadcrumbs={[
            { name: 'Home', url: '/' },
            { name: 'Compare', url: '/compare' },
            { name: 'TuneCore India vs Soul', url: '/compare/tunecore-india-vs-soul-distribution' },
          ]}
          updatedLabel={PRICING_VERIFIED_DATE}
          primaryCta={{ href: '/services#plans', label: 'Explore Soul Plans' }}
          secondaryCta={{ href: '/compare/best-music-distributors-india', label: 'Compare All 6' }}
        />

        <AffiliationDisclosure />

        <CostBreakdownWidget mode="tunecore" />

        <ComparisonMatrix
          competitorIds={['soul', 'tunecore-india']}
          caption="Side-by-Side Comparison: Soul Distribution vs TuneCore India"
          layoutId="tc-matrix-filter"
        />

        {/* Balanced Verdict */}
        <section className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <article className="cb-pane space-y-4 p-6 sm:p-7">
            <span className="inline-flex rounded-full bg-[var(--cb-well)] px-3 py-1 text-xs font-semibold">
              Choose TuneCore India if…
            </span>
            <h2 className="text-xl font-bold tracking-tight">You want enterprise scale &amp; advances</h2>
            <ul className="space-y-2.5 text-sm cb-muted">
              {tc.strengths.map((s) => (
                <li key={s} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 flex-none text-[var(--cb-up)]" aria-hidden="true" />
                  <span>{s}</span>
                </li>
              ))}
            </ul>
            <p className="text-xs cb-faint">
              Watch-out: ₹1,599–₹4,499 + GST/yr, 20% fee on TikTok/IG/FB/YouTube, and ~42-day grace period before takedown if unpaid.
            </p>
          </article>

          <article className="cb-ocean space-y-4 p-6 sm:p-7">
            <span className="inline-flex rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
              Choose Soul Distribution if…
            </span>
            <h2 className="text-xl font-bold tracking-tight">You want lower flat INR pricing &amp; direct support</h2>
            <ul className="space-y-2.5 text-sm text-white/85">
              {soul.strengths.map((s) => (
                <li key={s} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 flex-none text-[#6fd3b0]" aria-hidden="true" />
                  <span>{s}</span>
                </li>
              ))}
            </ul>
            <div className="pt-2">
              <Link
                href="/services#plans"
                prefetch={false}
                className="inline-flex h-10 items-center gap-2 rounded-full bg-white px-5 text-xs font-semibold text-[#121212] hover:opacity-90"
              >
                <span>Compare Soul Plans</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </article>
        </section>

        <PendingPoliciesNotice
          title="Soul Policies Pending Confirmation"
          policyIds={['socialUgcSplit', 'gstAndTds', 'payoutThreshold', 'lapsedPlanPolicy']}
        />

        <ComparisonFaqList items={FAQ_ITEMS} />

        <RelatedResourcesGrid items={related} />
      </div>
    </div>
  );
}
