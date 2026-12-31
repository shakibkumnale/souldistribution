'use client';

import Link from 'next/link';
import { Music, Home, ArrowLeft } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-[75vh] flex flex-col items-center justify-center p-4">
      <div className="cb-pane max-w-lg w-full text-center flex flex-col items-center p-8 sm:p-10">
        <div className="mb-6 w-28 h-28 rounded-full cb-ocean flex items-center justify-center shadow-lg">
          <Music className="w-11 h-11" aria-hidden="true" />
        </div>

        <h1 className="text-6xl font-bold tracking-tight mb-2">404</h1>
        <h2 className="text-2xl font-semibold mb-3">Looks like this track skipped</h2>
        <p className="cb-muted mb-7 text-sm sm:text-base max-w-md">
          The page you&apos;re looking for doesn&apos;t exist or has moved to another URL.
        </p>

        <div className="flex flex-col sm:flex-row gap-3">
          <Link href="/" prefetch={false} className="cb-btn cb-btn-ink h-11 px-6">
            <Home className="w-4 h-4" aria-hidden="true" />
            <span>Back to Home</span>
          </Link>

          <button
            type="button"
            onClick={() => window.history.back()}
            className="cb-btn h-11 px-6"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Go Back</span>
          </button>
        </div>
      </div>
    </div>
  );
}
