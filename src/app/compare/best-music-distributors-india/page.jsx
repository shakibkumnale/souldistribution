import Link from 'next/link';
import { ArrowRight, CheckCircle2, AlertTriangle, Compass } from 'lucide-react';
import RevenueCalculator from '@/components/home/RevenueCalculator';
import {
  AffiliationDisclosure,
  ComparisonHero,
  PendingPoliciesNotice,
  RelatedResourcesGrid,
} from '@/components/compare/ComparisonShell';
import { ComparisonFaqList, ComparisonMatrix } from '@/components/compare/ComparisonMatrix';
import {
  COMPETITORS,
  COMPETITOR_ORDER,
  PRICING_VERIFIED_DATE,
  SITE_URL,
  buildBreadcrumbJsonLd,
  getRelatedResources,
} from '@/lib/distribution-data';

export const dynamic = 'force-static';

export const metadata = {
  title: '6 Best Music Distributors in India (2026 Pricing & Splits)',
  description:
    'Compare Soul Distribution, TuneCore India, DistroKid, RouteNote, Madverse & CD Baby on INR pricing, 100% royalties, YouTube OAC, and Indian payouts.',
  alternates: {
    canonical: `${SITE_URL}/compare/best-music-distributors-india`,
  },
  openGraph: {
    title: '6 Best Music Distributors in India (2026 Pricing & Splits)',
    description:
      'Side-by-side matrix comparing flat INR plans, hidden USD/Content ID fees, YouTube OAC support, and payout rules across 6 distributors.',
    url: `${SITE_URL}/compare/best-music-distributors-india`,
    type: 'article',
    images: [{ url: '/api/og/default', width: 1200, height: 630, alt: '6 Best Music Distributors in India' }],
  },
};

const DECISION_GUIDE = [
  {
    tone: 'cb-ocean',
    title: 'Lowest Flat INR 100% Plan',
    pick: 'Soul Distribution (Premium)',
    reason: '₹1,199/yr base for 100% DSP royalties, ₹99/yr starter option, and ₹499 one-time YouTube OAC.',
    href: '/services',
    cta: 'View Soul Plans',
  },
  {
    tone: 'cb-tile cb-sky',
    title: 'Advances & Enterprise Reports',
    pick: 'TuneCore India',
    reason: 'Best fit if you need Direct Advance (RoyFi) funding and daily trend reporting in INR (+ GST).',
    href: '/compare/tunecore-india-vs-soul-distribution',
    cta: 'Read Full Comparison',
  },
  {
    tone: 'cb-tile cb-mint',
    title: 'Fast Multi-Artist Scale',
    pick: 'DistroKid',
    reason: 'Ideal for high-volume producers or labels managing 2–100 artist names with automated Splits and HyperFollow.',
    href: '/compare/distrokid-vs-soul-distribution',
    cta: 'Read Full Comparison',
  },
  {
    tone: 'cb-tile cb-lemon',
    title: '$0 Upfront / Pay-Once Forever',
    pick: 'RouteNote Free or CD Baby',
    reason: 'RouteNote Free ($0, 85% kept) suits zero-budget testing; CD Baby ($9.99 single, 91% kept) stays live with no annual renewals.',
    href: '/compare/free-vs-paid-music-distribution-india',
    cta: 'Compare Break-Even Math',
  },
];

const FAQ_ITEMS = [
  {
    question: 'Which music distributor has the lowest INR 100% royalty plan in India?',
    answer:
      'Among the six compared platforms as of December 2026, Soul Distribution Premium is listed at ₹1,199/yr base for 100% net DSP royalties (with no extra social/Content ID cut, no minimum payout threshold, UPI/bank transfer payouts, and tracks staying live forever), compared with TuneCore India Rising at ₹1,599 + GST/yr and DistroKid Musician at $24.99/yr (USD plus forex). GST & TDS apply as required.',
  },
  {
    question: 'Why do headline USD prices often cost more for Indian artists?',
    answer:
      'USD-billed distributors such as DistroKid can incur card/payout forex markups and optional add-ons—for example, YouTube Content ID ($4.95/single/yr plus 20% cut) or Leave a Legacy ($29/single to keep tracks live after cancelling). Flat INR plans remove currency volatility.',
  },
  {
    question: 'Do free music distributors really cost nothing?',
    answer:
      'Free tiers like RouteNote Free charge $0 upfront but retain 15% of royalties permanently and carry a slower 2–4 week moderation queue plus a $50 minimum payout. Once your catalog earns roughly ₹7,993/year gross, paying ₹1,199/yr to keep 100% typically leaves more net revenue.',
  },
  {
    question: 'Which distributor is best for YouTube Official Artist Channels (OAC) in India?',
    answer:
      'TuneCore India bundles OAC eligibility on its plans, DistroKid offers Special Access, RouteNote and Madverse handle OAC via requests, and Soul Distribution offers a dedicated ₹499 one-time YouTube OAC package that includes 1 release.',
  },
];

export default function BestDistributorsIndiaPage() {
  const related = getRelatedResources('/compare/best-music-distributors-india', 4);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'ItemList',
        name: '6 Best Music Distributors in India (2026)',
        itemListOrder: 'https://schema.org/ItemListOrderDescending',
        numberOfItems: 6,
        itemListElement: COMPETITOR_ORDER.map((id, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: COMPETITORS[id].name,
          url: COMPETITORS[id].officialUrl,
        })),
      },
      buildBreadcrumbJsonLd([
        { name: 'Home', url: '/' },
        { name: 'Compare', url: '/compare' },
        { name: 'Best Music Distributors in India', url: '/compare/best-music-distributors-india' },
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
          badge="2026 Roundup"
          title="6 Best Music Distributors in India Compared (2026)"
          subtitle="An honest, transparent breakdown of Soul Distribution, TuneCore India, DistroKid, RouteNote, Madverse Music, and CD Baby across real INR pricing, hidden fees, royalty splits, YouTube OAC, and Indian payout readiness."
          breadcrumbs={[
            { name: 'Home', url: '/' },
            { name: 'Compare', url: '/compare' },
            { name: 'Best Distributors India', url: '/compare/best-music-distributors-india' },
          ]}
          updatedLabel={PRICING_VERIFIED_DATE}
          primaryCta={{ href: '#matrix', label: 'Jump to Full Matrix' }}
          secondaryCta={{ href: '/services#plans', label: 'See Soul Plans' }}
        />

        <AffiliationDisclosure extraNote="We highlight every competitor’s real strengths alongside trade-offs and review pricing quarterly." />

        {/* Quick Decision Tree */}
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Compass className="h-5 w-5 text-[var(--cb-primary)]" aria-hidden="true" />
            <h2 className="text-2xl font-semibold tracking-tight">Quick Verdict: Which One Fits You?</h2>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {DECISION_GUIDE.map((card) => (
              <article key={card.title} className={`${card.tone} flex flex-col justify-between gap-4 p-5`}>
                <div className="space-y-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider opacity-75">
                    {card.title}
                  </span>
                  <h3 className="text-lg font-bold tracking-tight">{card.pick}</h3>
                  <p className="text-xs leading-relaxed opacity-85">{card.reason}</p>
                </div>
                <Link
                  href={card.href}
                  prefetch={false}
                  className="inline-flex items-center gap-1 text-xs font-bold underline underline-offset-4"
                >
                  <span>{card.cta}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </article>
            ))}
          </div>
        </section>

        {/* Full 6-way Interactive Matrix */}
        <section id="matrix">
          <ComparisonMatrix
            competitorIds={COMPETITOR_ORDER}
            caption="6-Way Distributor Comparison Matrix (As of December 2026)"
            layoutId="best-dist-filter"
          />
        </section>

        {/* Balanced Mini-Reviews */}
        <section className="space-y-5">
          <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Balanced Review of Each Distributor
          </h2>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {COMPETITOR_ORDER.map((id, idx) => {
              const comp = COMPETITORS[id];
              return (
                <article
                  key={id}
                  id={id}
                  className={`flex flex-col justify-between gap-5 rounded-[22px] p-6 ${
                    comp.isSelf ? 'cb-pane ring-1 ring-[var(--cb-primary)]/40' : 'cb-pane'
                  }`}
                >
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <span className="cb-faint text-xs font-bold uppercase tracking-wider tabular-nums">
                          #{idx + 1} · {comp.pricingModel}
                        </span>
                        <h3 className="mt-0.5 text-xl font-bold tracking-tight">
                          {comp.name}
                          {comp.isSelf ? (
                            <span className="ml-2 inline-flex rounded-full bg-[var(--cb-pill)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--cb-on-pill)] align-middle">
                              Our Platform
                            </span>
                          ) : null}
                        </h3>
                      </div>
                      <span className="rounded-full bg-[var(--cb-well)] px-3 py-1 text-xs font-semibold tabular-nums">
                        {comp.entryPrice}
                      </span>
                    </div>

                    <p className="text-sm leading-relaxed cb-muted">
                      <strong className="text-[var(--cb-text)]">Best for:</strong> {comp.bestFor}
                    </p>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--cb-up)]">
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Strengths</span>
                        </h4>
                        <ul className="space-y-1.5 text-xs leading-relaxed cb-muted">
                          {comp.strengths.map((s) => (
                            <li key={s}>• {s}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="space-y-2">
                        <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--cb-warn)]">
                          <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Watch-outs</span>
                        </h4>
                        <ul className="space-y-1.5 text-xs leading-relaxed cb-muted">
                          {comp.watchouts.map((w) => (
                            <li key={w}>• {w}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--cb-line)] pt-4">
                    <span className="text-[11px] cb-faint">Verified: {comp.lastVerified}</span>
                    {id === 'tunecore-india' ? (
                      <Link href="/compare/tunecore-india-vs-soul-distribution" prefetch={false} className="cb-btn cb-btn-sm">
                        TuneCore vs Soul
                      </Link>
                    ) : id === 'distrokid' ? (
                      <Link href="/compare/distrokid-vs-soul-distribution" prefetch={false} className="cb-btn cb-btn-sm">
                        DistroKid vs Soul
                      </Link>
                    ) : id === 'routenote' ? (
                      <Link href="/compare/routenote-vs-soul-distribution" prefetch={false} className="cb-btn cb-btn-sm">
                        RouteNote vs Soul
                      </Link>
                    ) : id === 'madverse' ? (
                      <Link href="/compare/madverse-vs-soul-distribution" prefetch={false} className="cb-btn cb-btn-sm">
                        Madverse vs Soul
                      </Link>
                    ) : comp.isSelf ? (
                      <Link href="/services#plans" prefetch={false} className="cb-btn cb-btn-ink cb-btn-sm">
                        Explore Soul Plans
                      </Link>
                    ) : (
                      <a
                        href={comp.officialUrl}
                        target="_blank"
                        rel="noopener noreferrer nofollow"
                        className="cb-btn cb-btn-sm"
                      >
                        Official Website
                      </a>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Embedded Interactive Revenue Calculator */}
        <section id="calculator" className="space-y-3">
          <p className="cb-faint text-xs font-semibold uppercase tracking-wider">
            Interactive Tool · Model Your Take-Home
          </p>
          <RevenueCalculator />
        </section>

        <PendingPoliciesNotice />

        <ComparisonFaqList items={FAQ_ITEMS} />

        <RelatedResourcesGrid items={related} />
      </div>
    </div>
  );
}
