'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { motion, useReducedMotion } from 'motion/react';
import { EXPO_EASE, REDUCED_FADE } from '@/lib/motion';

/**
 * Global route entrance transition that preserves SSR LCP visibility:
 * - First mount renders immediately at opacity 1, y 0 (zero flash / zero LCP penalty).
 * - Client-side route navigations transition smoothly with fade + subtle vertical settle.
 */
export default function RouteTransition({ children, className = '' }) {
  const pathname = usePathname() || '/';
  const reduced = useReducedMotion();
  const isFirstMountRef = useRef(true);

  useEffect(() => {
    isFirstMountRef.current = false;
  }, []);

  const initial = isFirstMountRef.current
    ? false
    : reduced
      ? { opacity: 0.01 }
      : { opacity: 0.01, y: 14 };

  return (
    <motion.div
      key={pathname}
      initial={initial}
      animate={{ opacity: 1, y: 0 }}
      transition={reduced ? REDUCED_FADE : { duration: 0.52, delay: 0.05, ease: EXPO_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
