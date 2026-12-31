"use client";

import { useRouter } from 'next/navigation';
import { ShieldAlert, ArrowLeft, LogIn } from 'lucide-react';

export default function UnauthorizedView() {
  const router = useRouter();

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="cb-pane w-full max-w-md p-8 text-center">
        <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-[var(--cb-down-soft)] text-[var(--cb-down)]">
          <ShieldAlert className="h-7 w-7" aria-hidden="true" />
        </div>
        <h1 className="text-2xl font-bold tracking-[-0.02em]">Unauthorized Access</h1>
        <p className="cb-muted mb-6 mt-2 text-sm">
          You do not have permission to access this resource. Sign in with an administrator account to continue.
        </p>
        <div className="flex flex-col gap-3">
          <button
            type="button"
            onClick={() => router.push('/login')}
            className="cb-btn cb-btn-ink w-full"
          >
            <LogIn className="h-4 w-4" aria-hidden="true" />
            <span>Go to Login</span>
          </button>
          <button
            type="button"
            onClick={() => router.push('/')}
            className="cb-btn w-full"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Return to Home</span>
          </button>
        </div>
      </div>
    </div>
  );
}
