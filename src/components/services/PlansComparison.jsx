import { useMemo } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Check, X } from 'lucide-react';

const PLAN_FEATURES = {
  'youtube-oac': [
    'YouTube Verification Badge',
    'YouTube Analytics',
    'Custom YouTube Profile',
    'Distribution to 150+ Stores',
    'Spotify Verification',
    'Content ID',
    'Playlist Pitching',
    'Instagram Audio Linking',
    '24/7 Support',
  ],
  all: ['Distribution to 150+ Stores', 'Instagram Audio Linking'],
};

const ALL_FEATURES = [
  'Releases',
  'Distribution to 150+ Stores',
  'Custom Release Date',
  'Spotify Verification',
  'Content ID',
  'Playlist Pitching',
  'Instagram Audio Linking',
  '24/7 Support',
  'Lifetime Availability',
  'YouTube Verification Badge',
  'YouTube Analytics',
  'Custom YouTube Profile',
];

export default function PlansComparison({ plans = [] }) {
  const hasPlanFeature = (plan, feature) => {
    if (plan.id === 'youtube-oac' && PLAN_FEATURES['youtube-oac'].includes(feature)) return true;
    if (plan.id !== 'youtube-oac' && PLAN_FEATURES.all.includes(feature)) return true;
    return plan.features.some((f) => f.toLowerCase().includes(feature.toLowerCase()));
  };

  const getRoyaltyPercentage = (plan) => {
    const map = {
      basic: '0%',
      pro: '50%',
      premium: '100%',
      'youtube-oac': '100% (Limited Time)',
    };
    return map[plan.id] || 'N/A';
  };

  const getReleasesInfo = (plan) =>
    plan.id === 'youtube-oac' ? '1 Release' : 'Unlimited (1 Year)';

  const columns = useMemo(() => plans, [plans]);

  return (
    <div className="cb-pane overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow className="border-b border-[var(--cb-line)] bg-[var(--cb-surface-2)]">
            <TableHead className="w-[220px] font-bold">Features</TableHead>
            {columns.map((plan) => (
              <TableHead key={plan.id} className="text-center min-w-[170px] p-4">
                <div className="flex flex-col items-center">
                  <span className="font-bold text-base">{plan.name}</span>
                  {plan.popular ? (
                    <span className="text-xs font-semibold cb-muted mt-0.5">★ Most Popular</span>
                  ) : null}
                  <span className="mt-1.5 font-bold text-lg">₹{plan.price}</span>
                  <span className="text-xs cb-faint">
                    per {plan.period === 'One-time' ? 'purchase' : 'year'}
                  </span>
                </div>
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>

        <TableBody>
          <TableRow className="border-b border-[var(--cb-line)]">
            <TableCell className="font-semibold">Royalties</TableCell>
            {columns.map((plan) => (
              <TableCell key={`${plan.id}-royalties`} className="text-center font-bold">
                {getRoyaltyPercentage(plan)}
              </TableCell>
            ))}
          </TableRow>

          {ALL_FEATURES.map((feature) => (
            <TableRow key={feature} className="cb-row border-b border-[var(--cb-line)]">
              <TableCell className="font-medium cb-muted">{feature}</TableCell>
              {columns.map((plan) => (
                <TableCell key={`${plan.id}-${feature}`} className="text-center">
                  {feature === 'Releases' ? (
                    <span className="font-semibold text-xs">{getReleasesInfo(plan)}</span>
                  ) : hasPlanFeature(plan, feature) ? (
                    <Check className="h-5 w-5 mx-auto text-[var(--cb-up)]" aria-label="Included" />
                  ) : (
                    <X className="h-4 w-4 mx-auto cb-faint opacity-50" aria-label="Not included" />
                  )}
                </TableCell>
              ))}
            </TableRow>
          ))}

          <TableRow>
            <TableCell className="font-bold">Action</TableCell>
            {columns.map((plan) => (
              <TableCell key={`${plan.id}-price`} className="text-center py-4">
                <a
                  href="#plans"
                  aria-label={`Get Started with ${plan.name} plan`}
                  className="cb-btn cb-btn-ink cb-btn-sm"
                >
                  Get Started
                </a>
              </TableCell>
            ))}
          </TableRow>
        </TableBody>
      </Table>
    </div>
  );
}
