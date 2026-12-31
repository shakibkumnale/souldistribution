import Link from 'next/link';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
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
  title: 'Madverse vs Soul Distribution: INR Pricing (2026)',
  description:
    'Compare Madverse Music (~₹1,499–₹3,999/yr, AI tools, ~₹2,000 min payout) vs Soul Distribution (₹99–₹1,199/yr) for independent Indian artists.',
  alternates: { canonical: `${SITE_URL}/compare/madverse-vs-soul-distribution` },
  openGraph: {
    title: 'Madverse vs Soul Distribution: INR Pricing (2026)',
    description:
      'Compare Indian indie distribution pricing, promotional renewal rates, creative extras, and lapsed-track rules.',
    url: `${SITE_URL}/compare/madverse-vs-soul-distribution`,
    type: 'article',
    images: [{ url: '/api/og/default', width: 1200, height: 630, alt: 'Madverse vs Soul Distribution' }],
  },
};

const FAQ_ITEMS = [
  {
    question: 'How does Madverse’s ₹99 promo compare to Soul Distribution Basic (₹99/yr)?',
    answer:
      'Madverse’s ~₹99 offer is typically a first-month promotional price before renewing at higher monthly (₹299/mo) or annual (~₹1,499/yr) rates. Soul Distribution Basic is ₹99 for the full year (0% royalties), while Soul Premium is ₹1,199/yr for 100% DSP royalties.',
  },
  {
    question: 'Where does Madverse Music stand out?',
    answer:
      'Madverse Music offers a strong Indian hip-hop/indie creator ecosystem alongside extras like AI cover art, smartlinks, and sync pitching tools.',
  },
];

export default function MadverseVsSoulPage() {
  const mv = COMPETITORS.madverse;
  const soul = COMPETITORS.soul;
  const related = getRelatedResources('/compare/madverse-vs-soul-distribution', 4);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'ItemList',
        name: 'Madverse Music vs Soul Distribution (2026)',
        numberOfItems: 2,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: soul.name, url: soul.officialUrl },
          { '@type': 'ListItem', position: 2, name: mv.name, url: mv.officialUrl },
        ],
      },
      buildBreadcrumbJsonLd([
        { name: 'Home', url: '/' },
        { name: 'Compare', url: '/compare' },
        { name: 'Madverse vs Soul Distribution', url: '/compare/madverse-vs-soul-distribution' },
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
          badge="Head-to-Head · Indian Indie"
          title="Madverse Music vs Soul Distribution: 2026 Comparison"
          subtitle="Two Indian independent music distributors side by side — promo renewals vs flat annual INR plans, creative tools, payouts, and YouTube OAC."
          breadcrumbs={[
            { name: 'Home', url: '/' },
            { name: 'Compare', url: '/compare' },
            { name: 'Madverse vs Soul', url: '/compare/madverse-vs-soul-distribution' },
          ]}
          updatedLabel={PRICING_VERIFIED_DATE}
          primaryCta={{ href: '/services#plans', label: 'View Soul Plans' }}
          secondaryCta={{ href: '/compare/best-music-distributors-india', label: 'Compare All 6' }}
        />

        <AffiliationDisclosure />

        <ComparisonMatrix
          competitorIds={['soul', 'madverse']}
          caption="Side-by-Side: Soul Distribution vs Madverse Music"
          layoutId="mv-matrix-filter"
        />

        <section className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <article className="cb-pane space-y-4 p-6 sm:p-7">
            <span className="inline-flex rounded-full bg-[var(--cb-well)] px-3 py-1 text-xs font-semibold">
              Choose Madverse Music if…
            </span>
            <h2 className="text-xl font-bold tracking-tight">You want bundled creative add-ons &amp; sync tools</h2>
            <ul className="space-y-2.5 text-sm cb-muted">
              {mv.strengths.map((s) => (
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
            <h2 className="text-xl font-bold tracking-tight">You want straightforward annual INR pricing</h2>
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
          policyIds={['socialUgcSplit', 'payoutThreshold', 'payoutMethods', 'lapsedPlanPolicy']}
        />

        <ComparisonFaqList items={FAQ_ITEMS} />

        <RelatedResourcesGrid items={related} />
      </div>
    </div>
  );
}
