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
  title: 'RouteNote vs Soul Distribution: Free vs INR Plans (2026)',
  description:
    'Compare RouteNote Free (85%, 2–4 wk review, $50 payout) and Premium vs Soul Distribution (₹99–₹1,199/yr, ~24h approval) for Indian indie artists.',
  alternates: { canonical: `${SITE_URL}/compare/routenote-vs-soul-distribution` },
  openGraph: {
    title: 'RouteNote vs Soul Distribution: Free vs INR Plans (2026)',
    description:
      'Approval speed, Content ID inclusion, payout minimums, and annual cost comparison for independent artists in India.',
    url: `${SITE_URL}/compare/routenote-vs-soul-distribution`,
    type: 'article',
    images: [{ url: '/api/og/default', width: 1200, height: 630, alt: 'RouteNote vs Soul Distribution' }],
  },
};

const FAQ_ITEMS = [
  {
    question: 'Is RouteNote faster or slower than Soul Distribution?',
    answer:
      'RouteNote’s public moderation queue typically takes 2–4 weeks (21–25 working days), whereas Soul Distribution reviews submissions in roughly 24 hours with tracks going live in 2–5 business days.',
  },
  {
    question: 'Why might an artist still choose RouteNote over Soul Distribution?',
    answer:
      'RouteNote offers a genuine $0 upfront tier keeping 85% of royalties, built-in Content ID and PUSH.fm smartlinks on both tiers, and no renewal requirement to keep Free-tier songs live.',
  },
];

export default function RouteNoteVsSoulPage() {
  const rn = COMPETITORS.routenote;
  const soul = COMPETITORS.soul;
  const related = getRelatedResources('/compare/routenote-vs-soul-distribution', 4);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'ItemList',
        name: 'RouteNote vs Soul Distribution (2026)',
        numberOfItems: 2,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: soul.name, url: soul.officialUrl },
          { '@type': 'ListItem', position: 2, name: rn.name, url: rn.officialUrl },
        ],
      },
      buildBreadcrumbJsonLd([
        { name: 'Home', url: '/' },
        { name: 'Compare', url: '/compare' },
        { name: 'RouteNote vs Soul Distribution', url: '/compare/routenote-vs-soul-distribution' },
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
          badge="Head-to-Head · Free vs INR"
          title="RouteNote vs Soul Distribution: Which Fits Your Release?"
          subtitle="Compare RouteNote’s $0 rev-share tier and per-release Premium pricing against Soul Distribution’s flat INR plans, turnaround speed, and payout considerations."
          breadcrumbs={[
            { name: 'Home', url: '/' },
            { name: 'Compare', url: '/compare' },
            { name: 'RouteNote vs Soul', url: '/compare/routenote-vs-soul-distribution' },
          ]}
          updatedLabel={PRICING_VERIFIED_DATE}
          primaryCta={{ href: '/services#plans', label: 'View Soul Plans' }}
          secondaryCta={{ href: '/compare/free-vs-paid-music-distribution-india', label: 'Free vs Paid Math' }}
        />

        <AffiliationDisclosure />

        <CostBreakdownWidget mode="free-vs-paid" />

        <ComparisonMatrix
          competitorIds={['soul', 'routenote']}
          caption="Side-by-Side: Soul Distribution vs RouteNote"
          layoutId="rn-matrix-filter"
        />

        <section className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <article className="cb-pane space-y-4 p-6 sm:p-7">
            <span className="inline-flex rounded-full bg-[var(--cb-well)] px-3 py-1 text-xs font-semibold">
              Choose RouteNote if…
            </span>
            <h2 className="text-xl font-bold tracking-tight">You want $0 upfront &amp; PUSH.fm included</h2>
            <ul className="space-y-2.5 text-sm cb-muted">
              {rn.strengths.map((s) => (
                <li key={s} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 flex-none text-[var(--cb-up)]" aria-hidden="true" />
                  <span>{s}</span>
                </li>
              ))}
            </ul>
          </article>

          <article className="cb-ocean space-y-4 p-6 sm:p-7">
            <span className="inline-flex rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
              Choose Soul Distribution if…
            </span>
            <h2 className="text-xl font-bold tracking-tight">You want fast 2–5 day delivery &amp; 100% flat INR</h2>
            <ul className="space-y-2.5 text-sm text-white/85">
              {soul.strengths.map((s) => (
                <li key={s} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 flex-none text-[#6fd3b0]" aria-hidden="true" />
                  <span>{s}</span>
                </li>
              ))}
            </ul>
            <Link
              href="/services#plans"
              prefetch={false}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-white px-5 text-xs font-semibold text-[#121212] hover:opacity-90"
            >
              <span>Explore Soul Plans</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </article>
        </section>

        <PendingPoliciesNotice
          title="Soul Policies Pending Confirmation"
          policyIds={['socialUgcSplit', 'payoutThreshold', 'lapsedPlanPolicy']}
        />

        <ComparisonFaqList items={FAQ_ITEMS} />

        <RelatedResourcesGrid items={related} />
      </div>
    </div>
  );
}
