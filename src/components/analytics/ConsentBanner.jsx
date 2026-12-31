'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { hasAnalyticsConsent, setAnalyticsConsent } from '@/lib/analytics-consent';
import { FADE, REDUCED_FADE, SPRING_SOFT } from '@/lib/motion';
import dynamic from 'next/dynamic';

const AnalyticsScript = dynamic(() => import('./AnalyticsScript'), {
  ssr: false,
});

export default function ConsentBanner() {
  const [showBanner, setShowBanner] = useState(false);
  const [hasConsent, setHasConsent] = useState(false);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const consentGiven = hasAnalyticsConsent();
      setHasConsent(consentGiven);
      setShowBanner(!consentGiven);
    }
  }, []);

  const handleAccept = () => {
    setAnalyticsConsent(true);
    setHasConsent(true);
    setShowBanner(false);
  };

  const handleDecline = () => {
    setAnalyticsConsent(false);
    setHasConsent(false);
    setShowBanner(false);
  };

  return (
    <>
      {hasConsent ? <AnalyticsScript /> : null}

      <AnimatePresence>
        {showBanner ? (
          <motion.div
            key="consent-banner"
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? { opacity: 0, transition: REDUCED_FADE } : { opacity: 0, y: 16, transition: FADE }}
            transition={reduced ? REDUCED_FADE : SPRING_SOFT}
            className="fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-4xl"
          >
            <div className="cb-float flex flex-col items-start justify-between gap-4 rounded-[22px] p-4 sm:flex-row sm:items-center sm:px-5">
              <p className="cb-muted flex-1 text-xs leading-relaxed sm:text-sm">
                We use cookies to improve your experience and analyze traffic. By clicking &ldquo;Accept&rdquo;, you consent to analytics cookies. See our{' '}
                <Link href="/privacy" className="font-semibold text-[var(--cb-text)] underline underline-offset-2">
                  Privacy Policy
                </Link>
                .
              </p>
              <div className="flex flex-none gap-2">
                <button type="button" onClick={handleDecline} className="cb-btn cb-btn-sm">
                  Decline
                </button>
                <button type="button" onClick={handleAccept} className="cb-btn cb-btn-ink cb-btn-sm">
                  Accept
                </button>
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
