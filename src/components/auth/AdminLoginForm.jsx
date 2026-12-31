"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { LogIn, Lock, ArrowRight } from 'lucide-react';

export default function AdminLoginForm() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username, password }),
      });

      if (response.ok) {
        router.push('/admin');
      } else {
        const data = await response.json();
        setError(data.error || 'Login failed');
      }
    } catch (err) {
      setError('An error occurred. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center p-4 sm:p-6">
      <div className="cb-pane w-full max-w-md overflow-hidden p-7 sm:p-9">
        <div className="mb-7 text-center">
          <div className="mx-auto mb-4 flex items-center justify-center gap-3">
            <span className="h-14 w-14 overflow-hidden rounded-2xl border border-[var(--cb-line-2)] bg-[#0a0a0a] shadow-sm">
              <Image
                src="/images/soul-logo.webp"
                alt="Soul Distribution"
                width={56}
                height={56}
                sizes="56px"
                className="h-14 w-14 object-cover"
              />
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-[-0.025em]">Admin Console</h1>
          <p className="cb-muted mt-1 text-sm">
            Sign in to manage artists, releases, and royalty telemetry.
          </p>
        </div>

        {error ? (
          <div
            role="alert"
            className="mb-5 rounded-2xl border border-[var(--cb-down)] bg-[var(--cb-down-soft)] px-4 py-3 text-sm font-medium text-[var(--cb-down)]"
          >
            {error}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="username" className="block text-xs font-semibold uppercase tracking-wider cb-muted">
              Username
            </label>
            <div className="relative">
              <input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="cb-input pl-10"
                placeholder="Enter your username"
                required
              />
              <LogIn className="cb-faint pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2" aria-hidden="true" />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="password" className="block text-xs font-semibold uppercase tracking-wider cb-muted">
              Password
            </label>
            <div className="relative">
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="cb-input pl-10"
                placeholder="Enter your password"
                required
              />
              <Lock className="cb-faint pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2" aria-hidden="true" />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="cb-btn cb-btn-ink mt-2 w-full"
          >
            <span>{loading ? 'Signing in...' : 'Login to Dashboard'}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </form>

        <div className="mt-6 flex justify-center border-t border-[var(--cb-line)] pt-5">
          <Link
            href="/"
            className="cb-muted text-xs font-semibold underline decoration-[var(--cb-line-2)] underline-offset-4 hover:text-[var(--cb-text)]"
          >
            Return to Homepage
          </Link>
        </div>
      </div>
    </div>
  );
}
