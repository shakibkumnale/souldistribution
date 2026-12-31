import { Check, Star, Shield, RefreshCw, BarChart, ArrowRight } from 'lucide-react';

const ICONS = [Shield, Check, RefreshCw, Star, BarChart, ArrowRight];

export default function FeatureList({ features = [] }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
      {features.map((feature, index) => {
        const Icon = ICONS[index % ICONS.length];
        return (
          <div
            key={index}
            className="flex items-start p-5 rounded-[18px] bg-[var(--cb-glass-2)] shadow-[inset_0_0_0_1px_var(--cb-line)]"
          >
            <div className="h-10 w-10 rounded-full bg-[var(--cb-well)] flex items-center justify-center mr-4 flex-shrink-0">
              <Icon className="h-5 w-5 text-[var(--cb-primary)]" aria-hidden="true" />
            </div>
            <span className="cb-muted text-sm leading-relaxed">{feature}</span>
          </div>
        );
      })}
    </div>
  );
}
