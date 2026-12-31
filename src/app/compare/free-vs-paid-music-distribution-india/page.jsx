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
  PRICING_VERIFIED_DATE,
  SITE_URL,
  buildBreadcrumbJsonLd,
  getRelatedResources,
} from '@/lib/distribution-data';

export const dynamic = 'force-static';

export const metadata = {
  title: 'Free vs Paid Music Distribution in India (2026 Math)',
  description:
    'Compare $0 free distribution (85% kept on RouteNote) against ₹99, ₹599 & ₹1,199/yr INR plans. Calculate your exact stream break-even point in INR.',
  alternates: { canonical: `${SITE_URL}/compare/free-vs-paid-music-distribution-india` },
  openGraph: {
    title: 'Free vs Paid Music Distribution in India (2026 Math)',
    description:
      'See when keeping 100% royalties on a flat ₹1,199/yr plan beats a free 85% revenue-share distributor.',
    url: `${SITE_URL}/compare/free-vs-paid-music-distribution-india`,
    type: 'article',
    images: [{ url: '/api/og/default', width: 1200, height: 630, alt: 'Free vs Paid Music Distribution India' }],
  },
};

const FAQ_ITEMS = [
  {
    question: 'When should I stay on a free distributor instead of paying ₹1,199/yr?',
    answer:
      'If you are testing your very first release, expect under ~5,000 streams per month on an Indian audience blend, and do not mind a 2–4 week moderation queue or a $50 minimum withdrawal threshold, a $0 free tier like RouteNote Free is lower financial risk.',
  },
  {
    question: 'What is the hidden trade-off of Soul Distribution’s ₹99/yr Basic Plan?',
    answer:
      'The Basic Plan (₹99/yr) gives fast store delivery across 150+ platforms at very low cost, but keeps 0% streaming royalties for the artist. It works for visibility and testing, while artists generating consistent streams should move to Pro (50%) or Premium (100%).',
  },
  {
    question: 'How fast is break-even between RouteNote Free (85%) and Soul Premium (₹1,199/yr)?',
    answer:
      'Mathematically, ₹1,199 ÷ 0.15 = ₹7,993/year in gross streaming royalties (~5,665 streams/month at an illustrative ₹0.118/stream India blend, or fewer streams with US/UK/EU listeners). Above that level, 100% kept minus ₹1,199 outperforms 85% kept.',
  },
];

export default function FreeVsPaidPage() {
  const related = getRelatedResources('/compare/free-vs-paid-music-distribution-india', 4);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      buildBreadcrumbJsonLd([
        { name: 'Home', url: '/' },
        { name: 'Compare', url: '/compare' },
        { name: 'Free vs Paid Music Distribution', url: '/compare/free-vs-paid-music-distribution-india' },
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
          badge="Break-Even Guide"
          title="Free vs Paid Music Distribution in India (2026)"
          subtitle="Should you give up 15% forever on a $0 free tier, pay ₹99/yr just to get live, or lock in 100% royalties at ₹1,199/yr? Move the slider below to run your real break-even math."
          breadcrumbs={[
            { name: 'Home', url: '/' },
            { name: 'Compare', url: '/compare' },
            { name: 'Free vs Paid India', url: '/compare/free-vs-paid-music-distribution-india' },
          ]}
          updatedLabel={PRICING_VERIFIED_DATE}
          primaryCta={{ href: '/calculator', label: 'Full Royalty Calculator' }}
          secondaryCta={{ href: '/services#plans', label: 'View Soul Plans' }}
        />

        <AffiliationDisclosure />

        <CostBreakdownWidget mode="free-vs-paid" />

        <ComparisonMatrix
          competitorIds={['soul', 'routenote', 'cdbaby']}
          caption="Free / Pay-Once vs Annual INR: Soul vs RouteNote vs CD Baby"
          layoutId="fvp-matrix-filter"
        />

        <section className="grid grid-cols-1 gap-5 md:grid-cols-3">
          <article className="cb-pane space-y-3 p-6">
            <span className="rounded-full bg-[var(--cb-well)] px-2.5 py-0.5 text-[11px] font-bold">
              0–5K Streams/mo
            </span>
            <h2 className="text-lg font-bold">Just Testing Your First Drop</h2>
            <p className="text-sm leading-relaxed cb-muted">
              RouteNote Free ($0, 85% kept) minimizes cash outlay if you can wait 2–4 weeks for approval. Soul Basic (₹99/yr) offers faster delivery if your goal is quick release links rather than royalties.
            </p>
          </article>

          <article className="cb-ocean space-y-3 p-6">
            <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-bold">
              6K+ Streams/mo
            </span>
            <h2 className="text-lg font-bold">Growing Indie Catalog</h2>
            <p className="text-sm leading-relaxed text-white/85">
              Once gross revenue clears ~₹7,993/year, flat ₹1,199/yr at 100% DSP royalties beats giving away 15% on RouteNote Free or 9% forever on CD Baby as your catalog scales.
            </p>
            <Link
              href="/services#plans"
              prefetch={false}
              className="inline-flex items-center gap-1 text-xs font-bold underline underline-offset-4"
            >
              <span>Compare Soul Plans</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </article>

          <article className="cb-pane space-y-3 p-6">
            <span className="rounded-full bg-[var(--cb-well)] px-2.5 py-0.5 text-[11px] font-bold">
              1 Release Forever
            </span>
            <h2 className="text-lg font-bold">Never Want Annual Renewals</h2>
            <p className="text-sm leading-relaxed cb-muted">
              CD Baby ($9.99 single / $14.99 album, 91% kept) stays live permanently with zero yearly fees—ideal for an occasional standalone release where you prefer pay-once peace of mind.
            </p>
          </article>
        </section>

        <section className="cb-pane space-y-3 p-6 sm:p-7">
          <h2 className="text-xl font-semibold tracking-tight">Quick Checklist Before Choosing</h2>
          <ul className="grid grid-cols-1 gap-2.5 text-sm cb-muted sm:grid-cols-2">
            {[
              'Check whether moderation speed matters (2–5 days vs 2–4 weeks).',
              'Verify minimum payout threshold ($50 USD on RouteNote vs local options).',
              'Factor in social/UGC commission cuts (Reels, Shorts, TikTok).',
              'Confirm what happens to live tracks if you ever skip an annual renewal.',
            ].map((point) => (
              <li key={point} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 flex-none text-[var(--cb-up)]" aria-hidden="true" />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </section>

        <PendingPoliciesNotice
          title="Soul Policies Pending Confirmation"
          policyIds={['socialUgcSplit', 'payoutThreshold', 'lapsedPlanPolicy', 'gstAndTds']}
        />

        <ComparisonFaqList items={FAQ_ITEMS} />

        <RelatedResourcesGrid items={related} />
      </div>
    </div>
  );
}
