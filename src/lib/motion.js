/**
 * Shared motion tokens, variants, and physics helpers for Soul Distribution.
 * Corbel interaction language: fast arrivals, long controlled settles,
 * GPU-composited properties only (transform, opacity, clip-path).
 */

export const SPRING_SNAPPY = {
  type: 'spring',
  stiffness: 300,
  damping: 28,
  mass: 1,
};

export const SPRING_SOFT = {
  type: 'spring',
  stiffness: 165,
  damping: 24,
  mass: 1.05,
};

export const EXPO_EASE = [0.22, 1, 0.36, 1];
export const EASE_OUT = [0.16, 1, 0.3, 1];

/** Smooth 340ms fade transition */
export const FADE = {
  duration: 0.34,
  ease: EXPO_EASE,
};

/** Smooth 420ms crossfade for tab/skeleton handoffs */
export const CROSSFADE = {
  duration: 0.42,
  delay: 0.03,
  ease: EXPO_EASE,
};

export const REDUCED_FADE = {
  duration: 0.14,
  ease: EASE_OUT,
};

/** Interaction constants */
export const STAGGER_DELAY_S = 0.075;
export const SKELETON_SKIP_MS = 150;
export const PRESS_SCALE = 0.96;
export const TOGGLE_STRETCH_X = 1.25;
export const TOGGLE_SQUASH_Y = 0.9;
export const TILT_MAX_DEG = 6;
export const OVERSCROLL_MAX_PX = 60;

/** Shared animation presets */
export const POPOVER_VARIANTS = {
  hidden: { opacity: 0, scale: 0.94, y: -8 },
  visible: { opacity: 1, scale: 1, y: 0, transition: { ...SPRING_SNAPPY, delay: 0.02 } },
  exit: { opacity: 0, scale: 0.96, y: -5, transition: { duration: 0.24, ease: EXPO_EASE } },
};

export const BACKDROP_VARIANTS = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.36, ease: EXPO_EASE } },
  exit: { opacity: 0, transition: { duration: 0.26, ease: EXPO_EASE } },
};

export const MODAL_VARIANTS = {
  hidden: { opacity: 0, scale: 0.93, y: 18 },
  visible: { opacity: 1, scale: 1, y: 0, transition: { ...SPRING_SOFT, delay: 0.04 } },
  exit: { opacity: 0, scale: 0.96, y: 12, transition: { duration: 0.28, ease: EXPO_EASE } },
};

export const SHEET_VARIANTS = {
  hidden: { opacity: 0, x: 44, scale: 0.98 },
  visible: { opacity: 1, x: 0, scale: 1, transition: { ...SPRING_SOFT, delay: 0.04 } },
  exit: { opacity: 0, x: 34, scale: 0.98, transition: { duration: 0.3, ease: EXPO_EASE } },
};

export const DRAWER_VARIANTS = {
  hidden: { opacity: 0, y: -12, scale: 0.98 },
  visible: { opacity: 1, y: 0, scale: 1, transition: { ...SPRING_SNAPPY, delay: 0.03 } },
  exit: { opacity: 0, y: -10, scale: 0.98, transition: { duration: 0.26, ease: EXPO_EASE } },
};

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

/**
 * Asymptotic rubber-band offset strictly bounded to [-maxPx, maxPx].
 */
export function rubberBand(overshoot, maxPx = OVERSCROLL_MAX_PX, resistance = 0.55) {
  const abs = Math.abs(overshoot);
  if (abs <= 0) return 0;
  const sign = overshoot < 0 ? -1 : 1;
  const curved = (1 - 1 / ((abs * resistance) / maxPx + 1)) * maxPx;
  return sign * clamp(curved, 0, maxPx);
}

/**
 * Safe SSR check for user reduced-motion preference.
 */
export function prefersReducedMotion() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Returns a short opacity-safe fade when reduced motion is requested.
 */
export function resolveTransition(transition, reduced) {
  return reduced ? REDUCED_FADE : transition;
}

/**
 * Computes CSS transform-origin string from a trigger element's bounding rect
 * relative to a centered modal or right-aligned sheet viewport position.
 */
export function computeOriginFromRect(triggerRect, panelRect) {
  if (!triggerRect || !panelRect || !panelRect.width || !panelRect.height) {
    return '50% 50%';
  }
  const tx = triggerRect.left + triggerRect.width / 2;
  const ty = triggerRect.top + triggerRect.height / 2;
  const rx = clamp(((tx - panelRect.left) / panelRect.width) * 100, 0, 100);
  const ry = clamp(((ty - panelRect.top) / panelRect.height) * 100, 0, 100);
  return `${rx.toFixed(1)}% ${ry.toFixed(1)}%`;
}
