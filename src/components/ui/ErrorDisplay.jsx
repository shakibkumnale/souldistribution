'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ChevronDown,
  Disc3,
  Headphones,
  Home,
  Music,
  RefreshCw,
  RotateCcw,
  WifiOff,
} from 'lucide-react';
import { isChunkLoadError, isDevEnvironment } from '@/lib/error-reporter';

const errorMessages = {
  default: {
    title: 'Something went wrong',
    message: 'We hit an unexpected issue loading this view. Please try again.',
    icon: AlertTriangle,
    tone: 'down',
  },
  not_found: {
    title: 'Track Not Found',
    message: "The song you're looking for seems to have skipped away.",
    icon: Music,
    tone: 'warn',
  },
  artist_not_found: {
    title: 'Artist Not Found',
    message: 'This artist seems to be on a different stage.',
    icon: Headphones,
    tone: 'warn',
  },
  release_not_found: {
    title: 'Release Not Found',
    message: 'This release could not be found in the catalog.',
    icon: Disc3,
    tone: 'warn',
  },
  network: {
    title: 'Connection Interrupted',
    message: 'Looks like we lost the signal. Check your internet connection and retry.',
    icon: WifiOff,
    tone: 'warn',
  },
  chunk: {
    title: 'Update Available',
    message: 'A newer version of this page was deployed. Reload to load the latest files.',
    icon: RefreshCw,
    tone: 'warn',
  },
  server: {
    title: 'Server Unavailable',
    message: 'Our service had trouble responding. Please try again in a moment.',
    icon: AlertTriangle,
    tone: 'down',
  },
};

function resolveErrorType(errorType, error) {
  if (errorType && errorType !== 'default') return errorType;
  if (isChunkLoadError(error)) return 'chunk';
  if (error?.isOffline || error?.isNetwork) return 'network';
  if (error?.status >= 500) return 'server';
  return 'default';
}

export function InlineError({
  message = 'Unable to load this section.',
  onRetry,
  className = '',
  tone = 'down',
}) {
  const isWarn = tone === 'warn';
  return (
    <div
      role="alert"
      className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm ${
        isWarn
          ? 'border-[var(--cb-warn)]/30 bg-[var(--cb-warn-soft)] text-[var(--cb-text)]'
          : 'border-[var(--cb-down)]/30 bg-[var(--cb-down-soft)] text-[var(--cb-text)]'
      } ${className}`}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <AlertTriangle
          className={`h-4 w-4 shrink-0 ${isWarn ? 'text-[var(--cb-warn)]' : 'text-[var(--cb-down)]'}`}
          aria-hidden="true"
        />
        <span className="truncate font-medium">{message}</span>
      </div>
      {typeof onRetry === 'function' ? (
        <button
          type="button"
          onClick={onRetry}
          className="cb-btn cb-btn-sm h-8 shrink-0 px-3 text-xs"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Retry</span>
        </button>
      ) : null}
    </div>
  );
}

export function ErrorDisplay({
  errorType = 'default',
  error = null,
  componentStack = '',
  title = null,
  message = null,
  onRetry = null,
  onReload = null,
  showHomeButton = true,
  homeHref = '/',
  homeLabel = 'Back to Home',
  compact = false,
  className = '',
}) {
  const [detailsOpen, setDetailsOpen] = useState(false);
  const resolvedType = resolveErrorType(errorType, error);
  const config = errorMessages[resolvedType] || errorMessages.default;
  const Icon = config.icon;
  const isWarn = config.tone === 'warn';
  const showDevDetails = isDevEnvironment() && (error || componentStack);

  const handleReload = () => {
    if (typeof onReload === 'function') {
      onReload();
    } else if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  if (compact) {
    return (
      <div
        role="alert"
        className={`cb-pane flex flex-col items-start justify-between gap-3 p-5 sm:flex-row sm:items-center ${className}`}
      >
        <div className="flex items-start gap-3">
          <div
            className={`grid h-10 w-10 shrink-0 place-items-center rounded-2xl ${
              isWarn
                ? 'bg-[var(--cb-warn-soft)] text-[var(--cb-warn)]'
                : 'bg-[var(--cb-down-soft)] text-[var(--cb-down)]'
            }`}
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-semibold">{title || config.title}</p>
            <p className="cb-muted mt-0.5 text-xs leading-relaxed">
              {message || error?.userMessage || config.message}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          {resolvedType === 'chunk' ? (
            <button type="button" onClick={handleReload} className="cb-btn cb-btn-ink cb-btn-sm">
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reload Page</span>
            </button>
          ) : null}
          {typeof onRetry === 'function' ? (
            <button type="button" onClick={onRetry} className="cb-btn cb-btn-sm">
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Try Again</span>
            </button>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div
      role="alert"
      className={`cb-pane mx-auto flex max-w-xl flex-col items-center p-8 text-center sm:p-10 ${className}`}
    >
      <div
        className={`mb-5 grid h-14 w-14 place-items-center rounded-3xl ${
          isWarn
            ? 'bg-[var(--cb-warn-soft)] text-[var(--cb-warn)]'
            : 'bg-[var(--cb-down-soft)] text-[var(--cb-down)]'
        }`}
      >
        <Icon className="h-7 w-7" aria-hidden="true" />
      </div>

      <h2 className="text-2xl font-bold tracking-[-0.02em]">
        {title || config.title}
      </h2>
      <p className="cb-muted mt-2 max-w-md text-sm leading-relaxed">
        {message || error?.userMessage || config.message}
      </p>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
        {resolvedType === 'chunk' ? (
          <button type="button" onClick={handleReload} className="cb-btn cb-btn-ink">
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>Reload Page</span>
          </button>
        ) : null}
        {typeof onRetry === 'function' ? (
          <button
            type="button"
            onClick={onRetry}
            className={resolvedType === 'chunk' ? 'cb-btn' : 'cb-btn cb-btn-ink'}
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Try Again</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={handleReload}
            className={resolvedType === 'chunk' ? 'cb-btn' : 'cb-btn cb-btn-ink'}
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>Reload</span>
          </button>
        )}
        {showHomeButton ? (
          <Link href={homeHref} className="cb-btn">
            <Home className="h-4 w-4" aria-hidden="true" />
            <span>{homeLabel}</span>
          </Link>
        ) : null}
      </div>

      {showDevDetails ? (
        <div className="mt-6 w-full text-left">
          <button
            type="button"
            onClick={() => setDetailsOpen((o) => !o)}
            className="cb-faint mx-auto flex items-center gap-1.5 text-xs font-medium hover:text-[var(--cb-text)]"
          >
            <span>Development Diagnostics</span>
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform ${detailsOpen ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
          </button>
          {detailsOpen ? (
            <pre className="mt-3 max-h-56 overflow-auto rounded-2xl border border-[var(--cb-line)] bg-[var(--cb-well)] p-3 font-mono text-[11px] leading-relaxed text-[var(--cb-text)]">
              {`${error?.name || 'Error'}: ${error?.message || 'Unknown error'}${
                error?.stack ? `\n\n${error.stack}` : ''
              }${componentStack ? `\n\nComponent Stack:${componentStack}` : ''}`}
            </pre>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export function FullPageError({
  errorType = 'default',
  error = null,
  componentStack = '',
  title = null,
  message = null,
  onRetry = null,
  onReload = null,
  homeHref = '/',
  homeLabel = 'Back to Home',
}) {
  return (
    <div className="flex min-h-[70vh] w-full items-center justify-center px-4 py-12">
      <ErrorDisplay
        errorType={errorType}
        error={error}
        componentStack={componentStack}
        title={title}
        message={message}
        onRetry={onRetry}
        onReload={onReload}
        homeHref={homeHref}
        homeLabel={homeLabel}
      />
    </div>
  );
}

export default ErrorDisplay;
