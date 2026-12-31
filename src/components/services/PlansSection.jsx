'use client';

import PlanCard from './PlanCard';

export default function PlansSection({ plans = [], youtubeOAC }) {
  return (
    <div className="space-y-10">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {plans.map((plan) => (
          <PlanCard key={plan.id} plan={plan} />
        ))}
      </div>

      {youtubeOAC ? (
        <div id="youtube-oac" className="max-w-2xl mx-auto">
          <PlanCard plan={youtubeOAC} />
        </div>
      ) : null}
    </div>
  );
}
