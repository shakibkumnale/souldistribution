'use client';

import { useEffect, useRef, useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import AdminSidebar from '@/components/layout/AdminSidebar';
import RouteTransition from '@/components/corbel/RouteTransition';
import ErrorBoundary from '@/components/corbel/ErrorBoundary';
import { Toaster } from '@/components/ui/toaster';
import { toast } from '@/components/ui/use-toast';
import { RefreshProvider } from '@/lib/refresh-context';
import { requestJson } from '@/lib/http-client';
import { isAbortError } from '@/lib/error-reporter';
import { Bell, LogOut, Sparkles, ArrowRight, Globe, Loader2 } from 'lucide-react';
import {
  CorbelAvatar,
  CorbelLogo,
  CorbelPopover,
} from '@/components/corbel/CorbelPrimitives';

export default function AdminShell({ children, initialUsername = '' }) {
  const [username, setUsername] = useState(initialUsername);
  const [loading, setLoading] = useState(!initialUsername);
  const [pendingInfo, setPendingInfo] = useState({ pendingCount: 0, fallbackReleasesCount: 0 });
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef(null);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    setNotifOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!notifOpen) return;
    const onDown = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setNotifOpen(false);
    };
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [notifOpen]);

  useEffect(() => {
    if (initialUsername) {
      setUsername(initialUsername);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const checkAuth = async () => {
      try {
        const data = await requestJson('/api/auth/verify-admin', {
          signal: controller.signal,
          emitAuthEvent: false,
          reportErrors: false,
        });
        setUsername(data?.username || 'Admin');
      } catch (err) {
        if (isAbortError(err)) return;
        router.push('/login');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    checkAuth();
    return () => controller.abort();
  }, [initialUsername, router]);

  useEffect(() => {
    const controller = new AbortController();
    requestJson('/api/admin/sync-metadata', {
      signal: controller.signal,
      reportErrors: false,
    })
      .then((d) => {
        if (!d) return;
        setPendingInfo({
          pendingCount: d.pendingCount || 0,
          fallbackReleasesCount: d.fallbackReleasesCount || 0,
        });
      })
      .catch(() => {});
    return () => {
      controller.abort();
    };
  }, [pathname]);

  const handleLogout = async () => {
    try {
      await requestJson('/api/auth/logout', { method: 'POST', emitAuthEvent: false });
      router.push('/login');
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Logout failed',
        description: err?.userMessage || 'Please try signing out again.',
      });
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="cb-pane flex items-center gap-3 px-6 py-4">
          <Loader2 className="h-5 w-5 animate-spin text-[var(--cb-primary)]" />
          <span className="text-sm font-medium">Verifying admin workspace...</span>
        </div>
      </div>
    );
  }

  return (
    <RefreshProvider>
      <div className="min-h-screen pb-24 lg:pb-12">
        <AdminSidebar onLogout={handleLogout} />

        {/* Corbel Admin Top Bar */}
        <header className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-4 pt-5 sm:px-8 lg:pl-[104px]">
          <div className="flex items-center gap-3">
            <Link
              href="/admin"
              className="h-10 w-10 overflow-hidden rounded-2xl border border-[var(--cb-line)] bg-[#0a0a0a] shadow-sm lg:hidden"
              aria-label="Soul Distribution Admin"
            >
              <CorbelLogo />
            </Link>
            <div>
              <p className="text-[15px] font-bold tracking-[-0.015em]">Soul Distribution</p>
              <p className="cb-faint text-xs">Catalog, LANDR reports &amp; royalties</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Notification Queue Trigger */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                aria-expanded={notifOpen}
                aria-label="Sync notifications"
                className="cb-btn cb-btn-sm relative px-3"
              >
                <Bell className="h-4 w-4" aria-hidden="true" />
                {pendingInfo.pendingCount > 0 ? (
                  <span className="rounded-full bg-[var(--cb-warn-soft)] px-1.5 py-0.5 text-[11px] font-bold leading-none text-[var(--cb-warn)]">
                    {pendingInfo.pendingCount}
                  </span>
                ) : (
                  <span className="hidden sm:inline text-xs">Synced</span>
                )}
              </button>

              <CorbelPopover
                open={notifOpen}
                onClose={() => setNotifOpen(false)}
                origin="top right"
                className="absolute right-0 top-[calc(100%+10px)] w-72 rounded-2xl p-4 text-sm"
              >
                <div className="mb-2 flex items-center justify-between">
                  <span className="font-semibold flex items-center gap-1.5">
                    <Sparkles className="h-4 w-4 text-[var(--cb-primary-ink)]" aria-hidden="true" />
                    Metadata Queue
                  </span>
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    className="cb-faint text-xs hover:text-[var(--cb-text)]"
                  >
                    Close
                  </button>
                </div>
                <p className="cb-muted text-xs leading-relaxed">
                  <strong>{pendingInfo.pendingCount}</strong> pending Spotify tracks and{' '}
                  <strong>{pendingInfo.fallbackReleasesCount}</strong> fallback releases waiting in queue.
                </p>
                <div className="mt-3 flex gap-2">
                  <Link
                    href="/admin/analytics"
                    onClick={() => setNotifOpen(false)}
                    className="cb-btn cb-btn-ink cb-btn-sm flex-1"
                  >
                    <span>Open Queue</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </CorbelPopover>
            </div>

            <Link href="/" className="cb-btn cb-btn-sm hidden sm:inline-flex">
              <Globe className="h-3.5 w-3.5" aria-hidden="true" />
              <span>View Site</span>
            </Link>

            <div className="cb-well flex items-center gap-2 rounded-full py-1 pl-1 pr-3">
              <CorbelAvatar name={username || 'Admin'} size={28} />
              <span className="text-xs font-semibold">{username || 'Admin'}</span>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="cb-btn cb-btn-sm text-[var(--cb-down)] lg:hidden"
              aria-label="Logout"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </header>

        <main className="mx-auto max-w-[1440px] px-4 pt-5 sm:px-8 lg:pl-[104px]">
          <Suspense
            fallback={
              <div className="cb-pane p-8 text-center text-sm cb-faint">
                Loading admin panel...
              </div>
            }
          >
            <ErrorBoundary
              level="route"
              name="AdminMain"
              resetKeys={[pathname]}
              homeHref="/admin"
              homeLabel="Admin Overview"
            >
              <RouteTransition>{children}</RouteTransition>
            </ErrorBoundary>
          </Suspense>
        </main>
        <Toaster />
      </div>
    </RefreshProvider>
  );
}
