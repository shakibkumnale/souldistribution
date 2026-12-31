'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useRouter, usePathname } from 'next/navigation';
import { RefreshCw, Wifi, WifiOff } from 'lucide-react';
import { toast } from '@/components/ui/use-toast';
import {
  getUserFriendlyErrorMessage,
  isAbortError,
  isChunkLoadError,
  isIgnorableNoise,
  reportError,
} from '@/lib/error-reporter';
import { REDUCED_FADE, SPRING_SNAPPY } from '@/lib/motion';

/**
 * Global client runtime error, rejection, offline/online, and expired-session monitor.
 *
 * - Attaches listeners cleanly on mount and removes them on unmount.
 * - Filters verified extension noise and intentional aborts without overriding console.
 * - Deduplicates notifications via both error-reporter and toast cooldown windows.
 * - Surfaces a minimal, non-blocking Corbel-themed status pill when offline or when a
 *   chunk-load update requires reload.
 */
export default function GlobalErrorMonitor() {
  const [offline, setOffline] = useState(false);
  const [reconnected, setReconnected] = useState(false);
  const [chunkOutdated, setChunkOutdated] = useState(false);
  const reduced = useReducedMotion();
  const router = useRouter();
  const pathname = usePathname() || '';

  useEffect(() => {
    setOffline(typeof navigator !== 'undefined' && navigator.onLine === false);
  }, []);

  useEffect(() => {
    let reconnectTimer = null;

    const handleRuntimeError = (event) => {
      const error = event?.error || event?.message || null;
      const context = {
        source: 'window-error',
        filename: event?.filename || '',
      };

      if (isIgnorableNoise(error, context)) return;

      const result = reportError(error, context);
      if (!result.reported) return;

      if (isChunkLoadError(error)) {
        setChunkOutdated(true);
        toast({
          variant: 'warning',
          title: 'Update available',
          description: 'Reload the page to load the latest files.',
          dedupeKey: 'chunk-outdated',
          dedupeWindowMs: 15_000,
        });
        return;
      }

      toast({
        variant: 'destructive',
        title: 'Unexpected issue',
        description: getUserFriendlyErrorMessage(
          error,
          'Part of the page hit an issue. Try refreshing if something looks off.'
        ),
        dedupeKey: `runtime|${result.payload?.name || 'Error'}|${result.payload?.message || ''}`,
      });
    };

    const handleUnhandledRejection = (event) => {
      const reason = event?.reason;
      if (isAbortError(reason)) return;
      if (isIgnorableNoise(reason, { source: 'unhandledrejection' })) return;

      const result = reportError(reason, { source: 'unhandledrejection' });
      if (!result.reported) return;

      if (isChunkLoadError(reason)) {
        setChunkOutdated(true);
        toast({
          variant: 'warning',
          title: 'Update available',
          description: 'A page module failed to load. Reload to continue.',
          dedupeKey: 'chunk-outdated',
          dedupeWindowMs: 15_000,
        });
        return;
      }

      toast({
        variant: 'destructive',
        title: 'Action could not complete',
        description: getUserFriendlyErrorMessage(
          reason,
          'An unexpected background error occurred. Please try again.'
        ),
        dedupeKey: `rejection|${result.payload?.name || 'Error'}|${result.payload?.message || ''}`,
      });
    };

    const handleOffline = () => {
      if (reconnectTimer) clearTimeout(reconnectTimer);
      setReconnected(false);
      setOffline(true);
    };

    const handleOnline = () => {
      setOffline(false);
      setReconnected(true);
      if (reconnectTimer) clearTimeout(reconnectTimer);
      reconnectTimer = setTimeout(() => {
        setReconnected(false);
      }, 2800);
    };

    const handleAuthExpired = (event) => {
      const detail = event?.detail || {};
      const onAdmin = pathname.startsWith('/admin');
      toast({
        variant: 'warning',
        title: 'Session expired',
        description: onAdmin
          ? 'Please sign in again to continue managing your catalog.'
          : 'Your session timed out. Sign in again if you need admin access.',
        dedupeKey: `auth-expired|${detail.status || 401}`,
        dedupeWindowMs: 10_000,
      });
      if (onAdmin && pathname !== '/login') {
        router.push('/login');
      }
    };

    window.addEventListener('error', handleRuntimeError);
    window.addEventListener('unhandledrejection', handleUnhandledRejection);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    window.addEventListener('sd:auth-expired', handleAuthExpired);

    return () => {
      if (reconnectTimer) clearTimeout(reconnectTimer);
      window.removeEventListener('error', handleRuntimeError);
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('sd:auth-expired', handleAuthExpired);
    };
  }, [pathname, router]);

  const showBanner = offline || reconnected || chunkOutdated;

  return (
    <AnimatePresence>
      {showBanner ? (
        <motion.div
          role="status"
          aria-live="polite"
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: -12, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reduced ? { opacity: 0, transition: REDUCED_FADE } : { opacity: 0, y: -10, scale: 0.98 }}
          transition={reduced ? REDUCED_FADE : SPRING_SNAPPY}
          className="pointer-events-none fixed left-1/2 top-4 z-[95] -translate-x-1/2 px-4"
        >
          <div className="cb-float pointer-events-auto flex items-center gap-2.5 rounded-full px-4 py-2 text-xs font-semibold">
            {chunkOutdated ? (
              <>
                <RefreshCw className="h-3.5 w-3.5 text-[var(--cb-warn)]" aria-hidden="true" />
                <span>New version ready</span>
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="cb-btn cb-btn-ink h-7 rounded-full px-2.5 text-[11px]"
                >
                  Reload
                </button>
              </>
            ) : offline ? (
              <>
                <WifiOff className="h-3.5 w-3.5 text-[var(--cb-warn)]" aria-hidden="true" />
                <span>You&apos;re offline. Some updates are paused.</span>
              </>
            ) : (
              <>
                <Wifi className="h-3.5 w-3.5 text-[var(--cb-up)]" aria-hidden="true" />
                <span>Back online</span>
              </>
            )}
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
