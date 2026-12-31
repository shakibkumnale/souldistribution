'use client';

import { useEffect } from 'react';
import { reportError, isDevEnvironment } from '@/lib/error-reporter';

export default function GlobalError({ error, reset }) {
  useEffect(() => {
    reportError(error, { source: 'next-global-error', boundary: 'global-error' });
  }, [error]);

  const dev = isDevEnvironment();

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          padding: '24px',
          fontFamily:
            "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
          background: '#0b0b0b',
          color: '#ededeb',
        }}
      >
        <div
          role="alert"
          style={{
            maxWidth: '480px',
            width: '100%',
            borderRadius: '24px',
            border: '1px solid rgba(255,255,255,0.12)',
            background: '#161616',
            padding: '32px',
            textAlign: 'center',
          }}
        >
          <h1 style={{ fontSize: '22px', fontWeight: 700, margin: '0 0 8px' }}>
            Soul Distribution hit an unexpected error
          </h1>
          <p
            style={{
              fontSize: '14px',
              lineHeight: 1.55,
              color: '#b4b4af',
              margin: '0 0 24px',
            }}
          >
            The page could not finish loading. Try again or reload the window to recover.
          </p>
          <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => reset()}
              style={{
                height: '40px',
                padding: '0 18px',
                borderRadius: '999px',
                border: 'none',
                background: '#ededeb',
                color: '#111111',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Try Again
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              style={{
                height: '40px',
                padding: '0 18px',
                borderRadius: '999px',
                border: '1px solid rgba(255,255,255,0.2)',
                background: 'transparent',
                color: '#ededeb',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Reload Page
            </button>
          </div>
          {dev && error?.message ? (
            <pre
              style={{
                marginTop: '20px',
                padding: '12px',
                borderRadius: '12px',
                background: 'rgba(255,255,255,0.06)',
                color: '#f2937c',
                fontSize: '11px',
                textAlign: 'left',
                overflowX: 'auto',
              }}
            >
              {`${error.name || 'Error'}: ${error.message}`}
            </pre>
          ) : null}
        </div>
      </body>
    </html>
  );
}
