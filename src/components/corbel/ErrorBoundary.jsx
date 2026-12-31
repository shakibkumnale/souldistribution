'use client';

import React from 'react';
import { ErrorDisplay, FullPageError } from '@/components/ui/ErrorDisplay';
import { isChunkLoadError, reportError } from '@/lib/error-reporter';

function haveResetKeysChanged(prevKeys, nextKeys) {
  if (prevKeys === nextKeys) return false;
  if (!Array.isArray(prevKeys) || !Array.isArray(nextKeys)) return true;
  if (prevKeys.length !== nextKeys.length) return true;
  for (let i = 0; i < prevKeys.length; i += 1) {
    if (!Object.is(prevKeys[i], nextKeys[i])) return true;
  }
  return false;
}

/**
 * Reusable React Error Boundary supporting multiple isolation levels:
 * - "root"    : full-viewport recovery screen preserving minimal recovery chrome
 * - "route"   : route-level recovery preserving global Header / Sidebar
 * - "section" : card-level recovery preserving sibling sections
 * - "widget"  : compact inline recovery preserving dashboard/page layout
 */
export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      componentStack: '',
    };
    this.resetErrorBoundary = this.resetErrorBoundary.bind(this);
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      error: error instanceof Error ? error : new Error(String(error || 'Unexpected error')),
    };
  }

  componentDidCatch(error, errorInfo) {
    const componentStack = errorInfo?.componentStack || '';
    this.setState({ componentStack });

    reportError(error, {
      source: 'error-boundary',
      boundary: this.props.name || this.props.level || 'unknown',
      componentStack,
      meta: {
        level: this.props.level || 'section',
        isChunkError: isChunkLoadError(error),
      },
    });

    if (typeof this.props.onError === 'function') {
      try {
        this.props.onError(error, errorInfo);
      } catch {
        // User callback must never crash the boundary itself.
      }
    }
  }

  componentDidUpdate(prevProps) {
    if (
      this.state.hasError &&
      this.props.resetKeys &&
      haveResetKeysChanged(prevProps.resetKeys, this.props.resetKeys)
    ) {
      this.resetErrorBoundary();
    }
  }

  resetErrorBoundary() {
    this.setState({ hasError: false, error: null, componentStack: '' });
    if (typeof this.props.onReset === 'function') {
      try {
        this.props.onReset();
      } catch {
        // Ignore reset hook failures.
      }
    }
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const { error, componentStack } = this.state;
    const {
      level = 'section',
      fallback,
      title,
      message,
      homeHref = '/',
      homeLabel = 'Back to Home',
      showHomeButton = level === 'root' || level === 'route',
      className = '',
    } = this.props;

    if (typeof fallback === 'function') {
      return fallback({
        error,
        componentStack,
        reset: this.resetErrorBoundary,
        isChunkError: isChunkLoadError(error),
      });
    }

    if (fallback !== undefined) {
      return fallback;
    }

    if (level === 'root') {
      return (
        <FullPageError
          error={error}
          componentStack={componentStack}
          title={title || 'Unable to display this page'}
          message={message}
          onRetry={this.resetErrorBoundary}
          homeHref={homeHref}
          homeLabel={homeLabel}
        />
      );
    }

    if (level === 'route') {
      return (
        <div className={`px-4 py-12 sm:px-6 ${className}`}>
          <ErrorDisplay
            error={error}
            componentStack={componentStack}
            title={title}
            message={message}
            onRetry={this.resetErrorBoundary}
            showHomeButton={showHomeButton}
            homeHref={homeHref}
            homeLabel={homeLabel}
          />
        </div>
      );
    }

    if (level === 'widget') {
      return (
        <ErrorDisplay
          compact
          error={error}
          componentStack={componentStack}
          title={title || 'Widget unavailable'}
          message={message || 'This module hit an issue. Other sections are unaffected.'}
          onRetry={this.resetErrorBoundary}
          showHomeButton={false}
          className={className}
        />
      );
    }

    return (
      <ErrorDisplay
        compact
        error={error}
        componentStack={componentStack}
        title={title || 'Section unavailable'}
        message={message || 'This section could not be displayed right now.'}
        onRetry={this.resetErrorBoundary}
        showHomeButton={false}
        className={className}
      />
    );
  }
}

export default ErrorBoundary;
