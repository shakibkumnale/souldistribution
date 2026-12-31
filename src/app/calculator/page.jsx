import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import RevenueCalculator from '@/components/home/RevenueCalculator';
import {
  ComparisonHero,
  RelatedResourcesGrid,
} from '@/components/compare/ComparisonShell';
import { ComparisonFaqList } from '@/components/compare/ComparisonMatrix';
import {
  ILLUSTRATIVE_USD_TO_INR,
  PRICING_VERIFIED_DATE,
  SITE_URL,
  buildBreadcrumbJsonLd,
  getRelatedResources,
} from '@/lib/distribution-data';

export const dynamic = 'force-static';

export const metadata = {
  title: 'Streaming Royalty Calculator India (INR & USD) | Soul',
  description:
    'Estimate monthly & annual Spotify, Apple Music, YouTube & JioSaavn royalties in INR or USD. Compare 100%, 50%, and 0% tiers with growth projections.',
  alternates: { canonical: `${SITE_URL}/calculator` },
  openGraph: {
    title: 'Streaming Royalty Calculator India (INR & USD) | Soul Distribution',
    description:
      'Interactive music streaming royalty estimator for Indian & global artists with audience mix, plan fee break-even, and growth modeling.',
    url: `${SITE_URL}/calculator`,
    type: 'website',
    images: [{ url: '/api/og/default', width: 1200, height: 630, alt: 'Streaming Royalty Calculator India' }],
  },
};

const RATE_ROWS = [
  { mix: 'Global Mix', platform: 'Spotify', share: '44%', usd: '$0.0033', inr: `₹${(0.0033 * ILLUSTRATIVE_USD_TO_INR).toFixed(2)}` },
  { mix: 'Global Mix', platform: 'Apple Music', share: '16%', usd: '$0.0068', inr: `₹${(0.0068 * ILLUSTRATIVE_USD_TO_INR).toFixed(2)}` },
  { mix: 'Global Mix', platform: 'YouTube Music', share: '24%', usd: '$0.0018', inr: `₹${(0.0018 * ILLUSTRATIVE_USD_TO_INR).toFixed(2)}` },
  { mix: 'Global Mix', platform: 'Amazon & Others', share: '16%', usd: '$0.0036', inr: `₹${(0.0036 * ILLUSTRATIVE_USD_TO_INR).toFixed(2)}` },
  { mix: 'India DSPs', platform: 'Spotify India', share: '36%', usd: '$0.0014', inr: `₹${(0.0014 * ILLUSTRATIVE_USD_TO_INR).toFixed(2)}` },
  { mix: 'India DSPs', platform: 'YouTube Music India', share: '32%', usd: '$0.0010', inr: `₹${(0.001 * ILLUSTRATIVE_USD_TO_INR).toFixed(2)}` },
  { mix: 'India DSPs', platform: 'JioSaavn & Wynk', share: '22%', usd: '$0.0009', inr: `₹${(0.0009 * ILLUSTRATIVE_USD_TO_INR).toFixed(2)}` },
  { mix: 'India DSPs', platform: 'Apple & Others', share: '10%', usd: '$0.0038', inr: `₹${(0.0038 * ILLUSTRATIVE_USD_TO_INR).toFixed(2)}` },
  { mix: 'Global Tier-1', platform: 'Spotify (US/UK/EU)', share: '42%', usd: '$0.0041', inr: `₹${(0.0041 * ILLUSTRATIVE_USD_TO_INR).toFixed(2)}` },
  { mix: 'Global Tier-1', platform: 'Apple Music (US/UK/EU)', share: '28%', usd: '$0.0078', inr: `₹${(0.0078 * ILLUSTRATIVE_USD_TO_INR).toFixed(2)}` },
];

const FAQ_ITEMS = [
  {
    question: 'Why do Indian streams pay less per play than US or UK streams?',
    answer:
      'Streaming platforms distribute royalties from regional subscription and ad pools. Lower subscription prices in India and higher ad-supported listener ratios reduce average per-stream payouts compared with Tier-1 paid subscriber markets.',
  },
  {
    question: 'Are these calculator figures guaranteed payouts?',
    answer:
      'No. All per-stream rates shown here are illustrative industry benchmarks using ₹84 = $1 USD. Actual distributor statements fluctuate every month based on DSP revenue pools, listener tier (free vs paid), territory, and reporting adjustments.',
  },
  {
    question: 'When does a ₹1,199/yr 100%-royalty plan beat a free 85% plan?',
    answer:
      'Purely on DSP royalty retention math, ₹1,199 ÷ 0.15 = ₹7,993/year in gross earnings. Above roughly that threshold (around 5,600–6,000 streams/month on an India blend, fewer on Global mixes), keeping 100% typically leaves more money in your pocket.',
  },
];

export default function CalculatorPage() {
  const related = getRelatedResources('/calculator', 4);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        name: 'Soul Distribution Streaming Royalty Calculator',
        url: `${SITE_URL}/calculator`,
        applicationCategory: 'FinanceApplication',
        operatingSystem: 'Web',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' },
        description: metadata.description,
      },
      buildBreadcrumbJsonLd([
        { name: 'Home', url: '/' },
        { name: 'Royalty Calculator', url: '/calculator' },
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
          badge="Free Interactive Tool"
          title="Streaming Royalty Calculator (INR & USD)"
          subtitle="Model monthly and 12-month music earnings across Spotify, Apple Music, YouTube Music, and JioSaavn. Switch between India DSPs, Global Mix, and Tier-1 audiences or compare royalty tiers instantly."
          breadcrumbs={[
            { name: 'Home', url: '/' },
            { name: 'Royalty Calculator', url: '/calculator' },
          ]}
          updatedLabel={PRICING_VERIFIED_DATE}
          primaryCta={{ href: '/services#plans', label: 'Compare Plans' }}
          secondaryCta={{ href: '/compare/free-vs-paid-music-distribution-india', label: 'Free vs Paid Math' }}
        />

        <RevenueCalculator />

        {/* Benchmark Methodology Table */}
        <section className="cb-pane space-y-4 p-6 sm:p-8">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-2xl font-semibold tracking-tight">
                Illustrative Per-Stream Benchmark Table
              </h2>
              <p className="cb-muted mt-1 text-sm">
                Exact assumptions powering the estimator above (converted at ₹{ILLUSTRATIVE_USD_TO_INR} / USD).
              </p>
            </div>
            <Link href="/compare/best-music-distributors-india" prefetch={false} className="cb-btn cb-btn-sm">
              <span>Compare Distributors</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div
            role="region"
            aria-label="Illustrative per-stream payout benchmarks"
            tabIndex={0}
            className="custom-scrollbar overflow-x-auto"
          >
            <table className="w-full min-w-[540px] border-collapse text-left text-sm">
              <caption className="sr-only">Per-stream rates used in the royalty calculator</caption>
              <thead>
                <tr className="border-b border-[var(--cb-line-2)] text-xs font-bold uppercase tracking-wider cb-faint">
                  <th scope="col" className="px-3 py-3">Market Mix</th>
                  <th scope="col" className="px-3 py-3">Platform</th>
                  <th scope="col" className="px-3 py-3 text-right">Share</th>
                  <th scope="col" className="px-3 py-3 text-right">Est. Rate (USD)</th>
                  <th scope="col" className="px-3 py-3 text-right">Est. Rate (INR)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--cb-line)] tabular-nums">
                {RATE_ROWS.map((row) => (
                  <tr key={`${row.mix}-${row.platform}`} className="cb-row">
                    <td className="px-3 py-3 font-medium cb-muted">{row.mix}</td>
                    <td className="px-3 py-3 font-semibold">{row.platform}</td>
                    <td className="px-3 py-3 text-right cb-muted">{row.share}</td>
                    <td className="px-3 py-3 text-right">{row.usd}</td>
                    <td className="px-3 py-3 text-right font-semibold">{row.inr}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <ComparisonFaqList items={FAQ_ITEMS} />

        <RelatedResourcesGrid items={related} />
      </div>
    </div>
  );
}
