'use client';

import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { CorbelPillTabs } from '@/components/corbel/CorbelPrimitives';
import { CROSSFADE, REDUCED_FADE } from '@/lib/motion';

const TAB_ITEMS = [
  { id: 'platforms', label: 'Distribution Platforms' },
  { id: 'features', label: 'Why Choose Us' },
];

export default function DistributionTabs({ platformsContent, featuresContent }) {
  const [activeTab, setActiveTab] = useState('platforms');
  const reduced = useReducedMotion();

  return (
    <div className="w-full space-y-6">
      <div className="flex justify-center">
        <CorbelPillTabs
          variant="ink"
          layoutId="home-distribution-tabs"
          items={TAB_ITEMS}
          value={activeTab}
          onSelect={setActiveTab}
          label="Distribution overview tabs"
        />
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          role="tabpanel"
          id={`panel-${activeTab}`}
          key={`panel-${activeTab}`}
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, y: -6 }}
          transition={reduced ? REDUCED_FADE : CROSSFADE}
        >
          {activeTab === 'platforms' ? platformsContent : featuresContent}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
