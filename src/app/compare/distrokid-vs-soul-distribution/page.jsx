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
  title: 'DistroKid vs Soul Distribution in India: True Cost (2026)',
  description:
    "See DistroKid's real INR cost ($24.99 base + Content ID + Leave a Legacy) versus Soul Distribution's flat ₹99–₹1,199/yr plans for Indian artists.",
  alternates: {
    canonical: `${SITE_URL}/compare/distrokid-vs-soul-distribution`,
  },
  openGraph: {
    title: 'DistroKid vs Soul Distribution in India: True Cost (2026)',
    description:
      'Break down USD subscription pricing, Content ID add-ons, Leave a Legacy fees, and card forex charges versus native INR annual plans.',
    url: `${SITE_URL}/compare/distrokid-vs-soul-distribution`,
    type: 'article',
    images: [{ url: '/api/og/default', width: 1200, height: 630, alt: 'DistroKid vs Soul Distribution India' }],
  },
};

const FAQ_ITEMS = [
  {
    question: 'How much does DistroKid actually cost in INR for an Indian artist?',
    answer:
      'At an illustrative ₹84/USD rate, DistroKid Musician ($24.99/yr) is roughly ₹2,099/yr before bank forex charges. Adding YouTube Content ID ($4.95/single/yr) for 4 singles adds ~$19.80 (~₹1,663/yr) plus a 20% commission, and Leave a Legacy adds $29 per single one-time.',
  },
  {
    question: 'Where does DistroKid beat Soul Distribution?',
    answer:
      'DistroKid excels at upload velocity, HyperFollow pre-save links, automated collaborator Splits, and scaling to 2–100 artist slots under Musician Plus and Ultimate plans for managers and labels.',
  },
  {
    question: 'Do I lose my songs if I stop paying an annual subscription?',
    answer:
      'On DistroKid, tracks are removed if your subscription lapses unless you buy Leave a Legacy ($29 single / $49 album). On Soul Distribution, released tracks stay live permanently with no ongoing annual renewal fee required to keep them online.',
  },
];

export default function DistroKidVsSoulPage() {
  const dk = COMPETITORS.distrokid;
  const soul = COMPETITORS.soul;
  const related = getRelatedResources('/compare/distrokid-vs-soul-distribution', 4);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'ItemList',
        name: 'DistroKid vs Soul Distribution (2026)',
        numberOfItems: 2,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: soul.name, url: soul.officialUrl },
          { '@type': 'ListItem', position: 2, name: dk.name, url: dk.officialUrl },
        ],
      },
      buildBreadcrumbJsonLd([
        { name: 'Home', url: '/' },
        { name: 'Compare', url: '/compare' },
        { name: 'DistroKid vs Soul Distribution', url: '/compare/distrokid-vs-soul-distribution' },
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
          badge="Head-to-Head · USD vs INR"
          title="DistroKid vs Soul Distribution: Real Cost for Indian Artists"
          subtitle="DistroKid’s headline USD price rarely equals your final INR bill. Toggle Content ID and Leave a Legacy below to compare real annual cost against flat INR plans."
          breadcrumbs={[
            { name: 'Home', url: '/' },
            { name: 'Compare', url: '/compare' },
            { name: 'DistroKid vs Soul', url: '/compare/distrokid-vs-soul-distribution' },
          ]}
          updatedLabel={PRICING_VERIFIED_DATE}
          primaryCta={{ href: '/services#plans', label: 'View Soul Plans' }}
          secondaryCta={{ href: '/compare/best-music-distributors-india', label: 'Compare All 6' }}
        />

        <AffiliationDisclosure />

        <CostBreakdownWidget mode="distrokid" />

        <ComparisonMatrix
          competitorIds={['soul', 'distrokid']}
          caption="Side-by-Side Comparison: Soul Distribution vs DistroKid"
          layoutId="dk-matrix-filter"
        />

        <section className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <article className="cb-pane space-y-4 p-6 sm:p-7">
            <span className="inline-flex rounded-full bg-[var(--cb-well)] px-3 py-1 text-xs font-semibold">
              Choose DistroKid if…
            </span>
            <h2 className="text-xl font-bold tracking-tight">You prioritize speed, Splits &amp; multi-artist scale</h2>
            <ul className="space-y-2.5 text-sm cb-muted">
              {dk.strengths.map((s) => (
                <li key={s} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 flex-none text-[var(--cb-up)]" aria-hidden="true" />
                  <span>{s}</span>
                </li>
              ))}
            </ul>
            <p className="text-xs cb-faint">
              Watch-out: USD billing + forex charges, extra per-single Content ID fee (+20% cut), and Leave a Legacy ($29 single / $49 album).
            </p>
          </article>

          <article className="cb-ocean space-y-4 p-6 sm:p-7">
            <span className="inline-flex rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
              Choose Soul Distribution if…
            </span>
            <h2 className="text-xl font-bold tracking-tight">You want predictable INR billing &amp; local support</h2>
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
                <span>See Flat INR Plans</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </article>
        </section>

        <PendingPoliciesNotice
          title="Soul Policies Pending Confirmation"
          policyIds={['socialUgcSplit', 'payoutMethods', 'gstAndTds', 'lapsedPlanPolicy']}
        />

        <ComparisonFaqList items={FAQ_ITEMS} />

        <RelatedResourcesGrid items={related} />
      </div>
    </div>
  );
}
