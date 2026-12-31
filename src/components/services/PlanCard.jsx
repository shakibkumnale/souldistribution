'use client';

import { CheckCircle } from 'lucide-react';

const PLAN_TONE = {
  basic: 'cb-ocean',
  pro: 'cb-pane',
  premium: 'cb-tile cb-mint',
  'youtube-oac': 'cb-tile cb-lemon',
};

const ROYALTY_LABEL = {
  basic: '0% Royalties',
  pro: '50% Royalties',
  premium: '100% Royalties',
  'youtube-oac': '100% Royalties (Limited)',
};

export default function PlanCard({ plan }) {
  const {
    id,
    name,
    price,
    period,
    description,
    features = [],
    popular = false,
    extraInfo,
  } = plan;

  const tone = PLAN_TONE[id] || 'cb-pane';
  const nonRoyaltyFeatures = features.filter((f) => !f.includes('Royalties'));

  const handleSelectPlan = () => {
    window.open(`https://wa.me/8291121080?text=I'm interested in the ${name}`, '_blank');
  };

  return (
    <article
      className={`${tone} relative flex flex-col justify-between p-6 transition-transform duration-300 hover:-translate-y-1`}
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider cb-muted">
              {ROYALTY_LABEL[id] || 'Music Distribution'}
            </span>
            <h3 className="text-2xl font-bold tracking-tight mt-1">{name}</h3>
          </div>
          {popular ? (
            <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold">
              Most Popular
            </span>
          ) : null}
        </div>

        <p className="cb-muted text-sm mt-2">{description}</p>

        <div className="mt-4 pb-5 border-b border-dashed border-[var(--cb-line-2)]">
          <span className="text-4xl font-extrabold tracking-tight">₹{price}</span>
          {period ? <span className="cb-muted text-sm ml-1">/{period}</span> : null}
        </div>

        <ul className="mt-5 space-y-2.5">
          {nonRoyaltyFeatures.map((feature, i) => (
            <li key={i} className="flex items-start gap-2 text-sm">
              <CheckCircle className="h-4 w-4 mt-0.5 flex-none text-[var(--cb-up)]" aria-hidden="true" />
              <span className="cb-muted">{feature}</span>
            </li>
          ))}
        </ul>

        {extraInfo ? (
          <div className="mt-4 rounded-[12px] bg-[var(--cb-well)] px-3 py-2 text-xs font-semibold">
            {extraInfo}
          </div>
        ) : null}
      </div>

      <div className="mt-6 pt-4 border-t border-[var(--cb-line)]">
        <button
          type="button"
          onClick={handleSelectPlan}
          aria-label={`Get Started with ${name}`}
          className={`inline-flex h-11 w-full items-center justify-center rounded-full text-sm font-semibold transition-opacity hover:opacity-90 ${
            popular ? 'bg-white text-[#121212]' : 'bg-[var(--cb-pill)] text-[var(--cb-on-pill)]'
          }`}
        >
          Get Started
        </button>
      </div>
    </article>
  );
}
