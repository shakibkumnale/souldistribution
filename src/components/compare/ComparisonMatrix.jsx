'use client';

import { useMemo, useState } from 'react';
import { ExternalLink, ShieldAlert } from 'lucide-react';
import { CorbelAccordion, CorbelSegmented } from '@/components/corbel/CorbelPrimitives';
import { ALL_COMPARISON_ROWS, COMPETITORS } from '@/lib/distribution-data';

const CATEGORY_OPTIONS = [
  { id: 'All', label: 'All Rows' },
  { id: 'Pricing', label: 'Pricing' },
  { id: 'Royalties & Rights', label: 'Royalties & Rights' },
  { id: 'India & Payouts', label: 'India & Payouts' },
];

export function ComparisonMatrix({
  competitorIds = ['soul', 'tunecore-india'],
  caption = 'Feature and pricing comparison',
  showFilters = true,
  layoutId = 'cmp-matrix-filter',
}) {
  const [category, setCategory] = useState('All');

  const cols = useMemo(
    () => competitorIds.map((id) => COMPETITORS[id]).filter(Boolean),
    [competitorIds]
  );

  const visibleRows = useMemo(() => {
    if (category === 'All') return ALL_COMPARISON_ROWS;
    return ALL_COMPARISON_ROWS.filter((row) => row.category === category);
  }, [category]);

  return (
    <div className="cb-pane space-y-5 p-5 sm:p-7">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">
            {caption}
          </h2>
          <p className="cb-faint mt-0.5 text-xs">
            Scroll horizontally on narrow screens to view every column.
          </p>
        </div>

        {showFilters ? (
          <CorbelSegmented
            small
            layoutId={layoutId}
            label="Filter comparison rows"
            value={category}
            onChange={setCategory}
            items={CATEGORY_OPTIONS}
          />
        ) : null}
      </div>

      <div
        role="region"
        aria-label={caption}
        tabIndex={0}
        className="custom-scrollbar -mx-2 overflow-x-auto px-2 pb-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cb-text)]"
      >
        <table className="w-full min-w-[640px] border-collapse text-left text-sm">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr className="border-b border-[var(--cb-line-2)]">
              <th
                scope="col"
                className="sticky left-0 z-10 w-[180px] min-w-[160px] bg-[var(--cb-glass-3)] px-3.5 py-3.5 text-xs font-bold uppercase tracking-wider cb-faint first:rounded-tl-[14px]"
              >
                Feature
              </th>
              {cols.map((comp) => (
                <th
                  key={comp.id}
                  scope="col"
                  className={`min-w-[170px] px-4 py-3.5 align-top last:rounded-tr-[14px] ${
                    comp.isSelf ? 'bg-[var(--cb-primary-soft)]' : 'bg-[var(--cb-surface-2)]'
                  }`}
                >
                  <div className="flex flex-col gap-1">
                    <span className="flex items-center gap-1.5 font-bold text-[var(--cb-text)]">
                      <span>{comp.name}</span>
                      {comp.isSelf ? (
                        <span className="rounded-full bg-[var(--cb-pill)] px-2 py-0.5 text-[10px] font-semibold text-[var(--cb-on-pill)]">
                          Ours
                        </span>
                      ) : null}
                    </span>
                    <a
                      href={comp.officialUrl}
                      target={comp.isSelf ? undefined : '_blank'}
                      rel={comp.isSelf ? undefined : 'noopener noreferrer nofollow'}
                      className="inline-flex w-fit items-center gap-1 text-[11px] font-medium cb-muted hover:underline"
                    >
                      <span>Official site</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </div>
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-[var(--cb-line)]">
            {visibleRows.map((row) => (
              <tr key={row.id} className="cb-row">
                <th
                  scope="row"
                  className="sticky left-0 z-10 bg-[var(--cb-glass-3)] px-3.5 py-3.5 align-top text-xs font-semibold text-[var(--cb-text)] sm:text-sm"
                >
                  {row.label}
                </th>
                {cols.map((comp) => {
                  const cell = row.getValue(comp);
                  const isPending = cell.status === 'PENDING_CONFIRMATION';
                  return (
                    <td
                      key={`${row.id}-${comp.id}`}
                      className={`px-4 py-3.5 align-top text-xs leading-relaxed sm:text-[13px] ${
                        comp.isSelf
                          ? 'bg-[color-mix(in_srgb,var(--cb-primary-soft)_42%,transparent)]'
                          : ''
                      }`}
                    >
                      {isPending ? (
                        <div className="space-y-1">
                          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--cb-warn-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--cb-warn)]">
                            <ShieldAlert className="h-3 w-3" aria-hidden="true" />
                            <span>Pending confirmation</span>
                          </span>
                          {cell.text && cell.text !== 'Pending confirmation' ? (
                            <p className="text-[11px] cb-faint">{cell.text}</p>
                          ) : null}
                        </div>
                      ) : (
                        <span
                          className={
                            cell.highlight ? 'font-bold text-[var(--cb-text)]' : 'cb-muted'
                          }
                        >
                          {cell.text}
                        </span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function ComparisonFaqList({ items = [], title = 'Frequently Asked Questions' }) {
  if (!items.length) return null;

  return (
    <section className="cb-pane space-y-5 p-6 sm:p-8">
      <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h2>
      <div className="space-y-2.5">
        {items.map((item, idx) => (
          <CorbelAccordion
            key={item.question}
            title={item.question}
            defaultOpen={idx === 0}
          >
            <p className="leading-relaxed">{item.answer}</p>
          </CorbelAccordion>
        ))}
      </div>
    </section>
  );
}
