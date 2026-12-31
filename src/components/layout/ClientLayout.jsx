'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import { MotionConfig } from 'motion/react';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import RouteTransition from '@/components/corbel/RouteTransition';
import ErrorBoundary from '@/components/corbel/ErrorBoundary';
import GlobalErrorMonitor from '@/components/corbel/GlobalErrorMonitor';
import { CorbelThemeProvider } from '@/components/corbel/ThemeContext';

const Toaster = dynamic(
  () => import('@/components/ui/toaster').then((mod) => mod.Toaster),
  { ssr: false }
);
const ConsentBanner = dynamic(
  () => import('@/components/analytics/ConsentBanner'),
  { ssr: false }
);

function ShellFrame({ children, interClassName }) {
  const pathname = usePathname() || '';
  const isAdminRoute = pathname.startsWith('/admin');
  const [mountDeferred, setMountDeferred] = useState(false);

  useEffect(() => {
    if (isAdminRoute) return;
    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(() => setMountDeferred(true), { timeout: 2500 });
      return () => window.cancelIdleCallback(id);
    }
    const timer = setTimeout(() => setMountDeferred(true), 1500);
    return () => clearTimeout(timer);
  }, [isAdminRoute]);

  return (
    <div
      id="cb-root"
      className={`cb relative isolate min-h-screen w-full min-w-0 overflow-x-clip ${interClassName}`}
    >
      <div
        className="cb-mesh pointer-events-none fixed inset-0 -z-10 overflow-hidden"
        aria-hidden="true"
      >
        <i />
        <i />
        <i />
      </div>

      <GlobalErrorMonitor />

      {isAdminRoute ? (
        <ErrorBoundary level="root" name="AdminShellRoot" resetKeys={[pathname]} homeHref="/admin" homeLabel="Admin Overview">
          {children}
        </ErrorBoundary>
      ) : (
        <div className="relative mx-auto flex min-h-screen w-full max-w-[100rem] flex-col">
          <ErrorBoundary level="widget" name="Navbar" fallback={null}>
            <Navbar />
          </ErrorBoundary>
          <main className="flex-1">
            <ErrorBoundary level="route" name="PublicRoute" resetKeys={[pathname]}>
              <RouteTransition>{children}</RouteTransition>
            </ErrorBoundary>
          </main>
          <ErrorBoundary level="widget" name="Footer" fallback={null}>
            <Footer />
          </ErrorBoundary>
          {mountDeferred ? (
            <>
              <ErrorBoundary level="widget" name="Toaster" fallback={null}>
                <Toaster />
              </ErrorBoundary>
              <ErrorBoundary level="widget" name="ConsentBanner" fallback={null}>
                <ConsentBanner />
              </ErrorBoundary>
            </>
          ) : null}
        </div>
      )}
    </div>
  );
}

export default function ClientLayout({ children, interClassName }) {
  return (
    <MotionConfig reducedMotion="user">
      <CorbelThemeProvider>
        <ShellFrame interClassName={interClassName}>{children}</ShellFrame>
      </CorbelThemeProvider>
    </MotionConfig>
  );
}
