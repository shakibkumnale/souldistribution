import Link from 'next/link';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Info,
} from 'lucide-react';
import {
  AFFILIATION_DISCLOSURE,
  PENDING_POLICY_LIST,
  PRICING_VERIFIED_DATE,
  PUBLIC_CONFIRMED_POLICIES,
} from '@/lib/distribution-data';

export function BreadcrumbTrail({ items = [] }) {
  return (
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs font-medium cb-muted">
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        return (
          <span key={item.url} className="inline-flex items-center gap-1.5">
            {idx > 0 ? (
              <ChevronRight className="h-3.5 w-3.5 opacity-60" aria-hidden="true" />
            ) : null}
            {isLast ? (
              <span aria-current="page" className="font-semibold text-[var(--cb-text)]">
                {item.name}
              </span>
            ) : (
              <Link
                href={item.url}
                prefetch={false}
                className="transition-colors hover:text-[var(--cb-text)] hover:underline"
              >
                {item.name}
              </Link>
            )}
          </span>
        );
      })}
    </nav>
  );
}

export function ComparisonHero({
  badge = 'Comparison',
  title,
  subtitle,
  breadcrumbs = [],
  updatedLabel = PRICING_VERIFIED_DATE,
  primaryCta = null,
  secondaryCta = null,
}) {
  return (
    <section className="cb-ocean space-y-5 p-7 sm:p-10 lg:p-12">
      {breadcrumbs.length > 0 ? (
        <div className="opacity-85 [&_nav]:text-white/80 [&_span[aria-current=page]]:text-white [&_a:hover]:text-white">
          <BreadcrumbTrail items={breadcrumbs} />
        </div>
      ) : null}

      <div className="max-w-3xl space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
            {badge}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white/85">
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Last updated: {updatedLabel}</span>
          </span>
        </div>

        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl lg:text-5xl">
          {title}
        </h1>
        <p className="text-base leading-relaxed text-white/85 sm:text-lg">
          {subtitle}
        </p>

        {primaryCta || secondaryCta ? (
          <div className="flex flex-wrap gap-3 pt-1">
            {primaryCta ? (
              <Link
                href={primaryCta.href}
                prefetch={false}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-white px-6 text-sm font-semibold text-[#121212] transition-opacity hover:opacity-90"
              >
                <span>{primaryCta.label}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            ) : null}
            {secondaryCta ? (
              <Link
                href={secondaryCta.href}
                prefetch={false}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-white/25 px-6 text-sm font-semibold text-white transition-colors hover:bg-white/10"
              >
                <span>{secondaryCta.label}</span>
              </Link>
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}

export function AffiliationDisclosure({ extraNote = '' }) {
  return (
    <aside
      aria-label="Methodology and disclosure"
      className="cb-pane flex flex-col gap-2 p-4 sm:flex-row sm:items-start sm:gap-3 sm:p-5"
    >
      <Info
        className="mt-0.5 h-5 w-5 flex-none text-[var(--cb-primary)]"
        aria-hidden="true"
      />
      <div className="space-y-1 text-xs leading-relaxed cb-muted sm:text-sm">
        <p>{AFFILIATION_DISCLOSURE}</p>
        {extraNote ? <p className="cb-faint">{extraNote}</p> : null}
      </div>
    </aside>
  );
}

export function PendingPoliciesNotice({
  title = 'Policies Pending Official Confirmation',
  policyIds = null,
}) {
  const items = Array.isArray(policyIds)
    ? PENDING_POLICY_LIST.filter((p) => policyIds.includes(p.id))
    : PENDING_POLICY_LIST;

  if (!items.length) return null;

  return (
    <section className="cb-pane space-y-4 p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--cb-warn-soft)] text-[var(--cb-warn)]">
            <AlertCircle className="h-4 w-4" aria-hidden="true" />
          </span>
          <h2 className="text-lg font-semibold tracking-tight sm:text-xl">{title}</h2>
        </div>
        <span className="rounded-full bg-[var(--cb-warn-soft)] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[var(--cb-warn)]">
          Pending Confirmation
        </span>
      </div>

      <p className="text-sm cb-muted">
        To avoid publishing misleading claims, unverified Soul Distribution policy terms are clearly flagged below instead of guessed. Reach out on WhatsApp or our Contact page for written confirmation before purchasing.
      </p>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((policy) => (
          <div
            key={policy.id}
            className="rounded-[16px] bg-[var(--cb-glass-2)] p-4 shadow-[inset_0_0_0_1px_var(--cb-line)]"
          >
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold">{policy.title}</h3>
            </div>
            <p className="text-xs leading-relaxed cb-muted">{policy.description}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export function ConfirmedPoliciesSummary({
  title = 'Payout, Rights & Availability Policies',
}) {
  if (!PUBLIC_CONFIRMED_POLICIES.length) return null;

  return (
    <section className="cb-pane space-y-5 p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--cb-up-soft)] text-[var(--cb-up)]">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          </span>
          <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">{title}</h2>
        </div>
        <span className="rounded-full bg-[var(--cb-up-soft)] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[var(--cb-up)]">
          Verified {PRICING_VERIFIED_DATE}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {PUBLIC_CONFIRMED_POLICIES.map((policy) => (
          <div
            key={policy.id}
            className="rounded-[16px] bg-[var(--cb-glass-2)] p-4 shadow-[inset_0_0_0_1px_var(--cb-line)]"
          >
            <h3 className="text-sm font-semibold">{policy.title}</h3>
            <p className="mt-1 text-xs font-bold text-[var(--cb-up)]">{policy.shortValue}</p>
            <p className="mt-1.5 text-xs leading-relaxed cb-muted">{policy.description}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export function RelatedResourcesGrid({
  title = 'Explore More Guides & Comparisons',
  items = [],
}) {
  if (!items.length) return null;

  return (
    <section className="cb-pane space-y-6 p-6 sm:p-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="cb-faint block text-xs font-semibold uppercase tracking-wider">
            Related Resources
          </span>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
            {title}
          </h2>
        </div>
        <Link href="/services" prefetch={false} className="cb-btn cb-btn-sm">
          <span>View Plans</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            prefetch={false}
            className="group flex flex-col justify-between gap-4 rounded-[18px] bg-[var(--cb-glass-2)] p-5 shadow-[inset_0_0_0_1px_var(--cb-line)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--cb-shadow-lift)]"
          >
            <div className="space-y-2">
              <span className="inline-flex rounded-full bg-[var(--cb-well)] px-2.5 py-0.5 text-[11px] font-semibold cb-muted">
                {item.category}
              </span>
              <h3 className="text-base font-semibold leading-snug tracking-tight group-hover:underline">
                {item.shortTitle || item.title}
              </h3>
              <p className="text-xs leading-relaxed cb-muted">
                {item.description}
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-semibold">
              <span>Read more</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
