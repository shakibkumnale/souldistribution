import Link from 'next/link';
import { CheckCircle } from 'lucide-react';

const servicePlans = [
  {
    name: 'PRO',
    description: 'For serious artists',
    price: '₹599',
    term: '/year',
    tone: 'cb-pane',
    features: [
      'Unlimited Releases (1 Year)',
      '50% Royalties',
      '150+ Indian & International Stores',
      'Custom Release Date & Spotify Verification',
      'Content ID & Playlist Pitching',
      'Instagram Audio Page Linking',
      '24/7 Support | Approval in 24H | Live in 2 Days',
      'Lifetime Availability',
    ],
    highlight: false,
    extraInfo: 'All this for just ₹599/year (Less than ₹50/month!)',
  },
  {
    name: 'BASIC',
    description: 'Perfect for new artists',
    price: '₹99',
    term: '/year',
    tone: 'cb-ocean',
    features: [
      'Unlimited Releases (1 Year)',
      '150+ Indian & International Stores',
      'Custom Release Date & Spotify Verification',
      'Content ID & Playlist Pitching',
      'Instagram Audio Page Linking',
      '24/7 Support | Approval in 24H | Live in 2 Days',
      'Lifetime Availability – No Hidden Fees!',
    ],
    highlight: true,
    extraInfo: 'All this for just ₹99/year (Less than ₹10/month!)',
  },
  {
    name: 'PREMIUM',
    description: 'For professional artists',
    price: '₹1199',
    term: '/year',
    tone: 'cb-tile cb-mint',
    features: [
      'Unlimited Releases (1 Year)',
      '100% Royalties',
      '150+ Indian & International Stores',
      'Custom Release Date & Spotify Verification',
      'Content ID & Playlist Pitching',
      'Instagram Audio Page Linking',
      '24/7 Support | Approval in 24H | Live in 2 Days',
      'Lifetime Availability',
    ],
    highlight: false,
    extraInfo: 'All this for just ₹1199/year (Less than ₹100/month!)',
  },
];

export default function ServicePlans() {
  return (
    <>
      <div className="text-center mb-10 sm:mb-12">
        <span className="inline-flex items-center rounded-full bg-[var(--cb-well)] px-3.5 py-1 text-xs font-semibold uppercase tracking-wider cb-muted mb-3">
          Transparent Pricing
        </span>
        <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight mb-3">
          Distribution Plans
        </h2>
        <p className="cb-muted text-base sm:text-lg max-w-2xl mx-auto">
          Choose the perfect plan for your music career, from new artists to established professionals.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6 items-stretch">
        {servicePlans.map((plan) => (
          <article
            key={plan.name}
            className={`${plan.tone} relative flex flex-col justify-between p-6 sm:p-7 transition-transform duration-300 hover:-translate-y-1`}
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="cb-muted text-xs font-semibold uppercase tracking-wider">
                    {plan.description}
                  </span>
                  <h3 className="text-2xl font-bold tracking-tight mt-1">{plan.name}</h3>
                </div>
                {plan.highlight ? (
                  <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold">
                    Most Popular
                  </span>
                ) : null}
              </div>

              <div className="mt-4 pb-5 border-b border-dashed border-[var(--cb-line-2)]">
                <span className="text-4xl font-bold tracking-tight">{plan.price}</span>
                <span className="cb-muted text-sm ml-1.5">{plan.term}</span>
              </div>

              <ul className="mt-5 space-y-2.5">
                {plan.features.map((feature, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm">
                    <CheckCircle className="h-4 w-4 mt-0.5 flex-none text-[var(--cb-up)]" aria-hidden="true" />
                    <span className="cb-muted">{feature}</span>
                  </li>
                ))}
              </ul>

              {plan.extraInfo ? (
                <div className="mt-5 rounded-[14px] bg-[var(--cb-well)] px-3.5 py-2.5 text-xs font-semibold">
                  {plan.extraInfo}
                </div>
              ) : null}
            </div>

            <div className="mt-6 pt-4 border-t border-[var(--cb-line)]">
              <p className="cb-faint text-xs mb-3">
                Monthly Revenue Reports · DM to Get Started #SoulOnRepeat
              </p>
              <Link
                href="https://wa.me/8291121080"
                target="_blank"
                rel="noopener noreferrer"
                prefetch={false}
                aria-label={`Choose Plan (${plan.name})`}
                className={`inline-flex h-11 w-full items-center justify-center rounded-full text-sm font-semibold transition-opacity hover:opacity-90 ${
                  plan.highlight
                    ? 'bg-white text-[#121212]'
                    : 'bg-[var(--cb-pill)] text-[var(--cb-on-pill)]'
                }`}
              >
                Choose Plan
              </Link>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
