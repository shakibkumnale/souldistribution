'use client';

import Link from 'next/link';
import { Instagram, Twitter, Youtube, Music } from 'lucide-react';
import { CorbelLogo } from '@/components/corbel/CorbelPrimitives';
import { useCorbelTheme } from '@/components/corbel/ThemeContext';

export default function Footer() {
  const { siteName } = useCorbelTheme();

  return (
    <footer className="px-4 pb-8 pt-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl cb-pane p-6 sm:p-8 lg:p-10">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-5">
          <div>
            <div className="flex items-center gap-2.5 mb-3">
              <span className="h-9 w-9 overflow-hidden rounded-[11px] bg-[#0a0a0a] shadow-[inset_0_0_0_1px_var(--cb-line)]">
                <CorbelLogo />
              </span>
              <h3 className="text-lg font-bold tracking-tight">{siteName}</h3>
            </div>
            <p className="cb-muted text-sm leading-relaxed">
              Empowering independent artists with global music distribution, YouTube OAC, and real-time analytics.
            </p>
            <div className="flex space-x-2 mt-4">
              <a
                href="https://instagram.com/souldistribution_"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Follow Soul Distribution on Instagram"
                className="cb-muted hover:text-[var(--cb-text)] p-2.5 min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-full bg-[var(--cb-well)] transition-colors"
              >
                <Instagram className="h-5 w-5" aria-hidden="true" />
              </a>
              <a
                href="https://twitter.com/souldistribution_"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Follow Soul Distribution on Twitter"
                className="cb-muted hover:text-[var(--cb-text)] p-2.5 min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-full bg-[var(--cb-well)] transition-colors"
              >
                <Twitter className="h-5 w-5" aria-hidden="true" />
              </a>
              <a
                href="https://youtube.com/@3in1soulrap"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Subscribe to Soul Distribution on YouTube"
                className="cb-muted hover:text-[var(--cb-text)] p-2.5 min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-full bg-[var(--cb-well)] transition-colors"
              >
                <Youtube className="h-5 w-5" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider cb-faint mb-4">Services</h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/services#premium" prefetch={false} className="cb-muted hover:text-[var(--cb-text)] transition-colors">
                  Premium Plan
                </Link>
              </li>
              <li>
                <Link href="/services#pro" prefetch={false} className="cb-muted hover:text-[var(--cb-text)] transition-colors">
                  Pro Plan
                </Link>
              </li>
              <li>
                <Link href="/services#basic" prefetch={false} className="cb-muted hover:text-[var(--cb-text)] transition-colors">
                  Basic Plan
                </Link>
              </li>
              <li>
                <Link href="/services#lifetime" prefetch={false} className="cb-muted hover:text-[var(--cb-text)] transition-colors">
                  Lifetime Plan
                </Link>
              </li>
              <li>
                <Link href="/services#youtube-oac" prefetch={false} className="cb-muted hover:text-[var(--cb-text)] transition-colors">
                  YouTube OAC
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider cb-faint mb-4">Company</h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/about" prefetch={false} className="cb-muted hover:text-[var(--cb-text)] transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/artists" prefetch={false} className="cb-muted hover:text-[var(--cb-text)] transition-colors">
                  Our Artists
                </Link>
              </li>
              <li>
                <Link href="/releases" prefetch={false} className="cb-muted hover:text-[var(--cb-text)] transition-colors">
                  Releases
                </Link>
              </li>
              <li>
                <Link href="/analytics" prefetch={false} className="cb-muted hover:text-[var(--cb-text)] transition-colors">
                  Stream Analytics
                </Link>
              </li>
              <li>
                <Link href="/contact" prefetch={false} className="cb-muted hover:text-[var(--cb-text)] transition-colors">
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider cb-faint mb-4">Resources</h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/compare/best-music-distributors-india" prefetch={false} className="cb-muted hover:text-[var(--cb-text)] transition-colors">
                  Compare Distributors
                </Link>
              </li>
              <li>
                <Link href="/calculator" prefetch={false} className="cb-muted hover:text-[var(--cb-text)] transition-colors">
                  Royalty Calculator
                </Link>
              </li>
              <li>
                <Link href="/guides/upload-song-to-spotify-india" prefetch={false} className="cb-muted hover:text-[var(--cb-text)] transition-colors">
                  Upload to Spotify
                </Link>
              </li>
              <li>
                <Link href="/guides/youtube-official-artist-channel-india" prefetch={false} className="cb-muted hover:text-[var(--cb-text)] transition-colors">
                  YouTube OAC Guide
                </Link>
              </li>
              <li>
                <Link href="/guides/spotify-verification-india" prefetch={false} className="cb-muted hover:text-[var(--cb-text)] transition-colors">
                  Spotify Verification
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider cb-faint mb-4">Legal</h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/terms" prefetch={false} className="cb-muted hover:text-[var(--cb-text)] transition-colors">
                  Terms &amp; Conditions
                </Link>
              </li>
              <li>
                <Link href="/privacy" prefetch={false} className="cb-muted hover:text-[var(--cb-text)] transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/services#refund" prefetch={false} className="cb-muted hover:text-[var(--cb-text)] transition-colors">
                  Refund Policy
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-[var(--cb-line)] mt-8 pt-6 flex flex-col md:flex-row justify-between items-center gap-3">
          <p className="cb-faint text-sm">© {new Date().getFullYear()} {siteName}. All rights reserved.</p>
          <div className="flex items-center gap-2 rounded-full bg-[var(--cb-well)] px-3 py-1">
            <Music className="h-3.5 w-3.5 text-[var(--cb-primary)]" aria-hidden="true" />
            <span className="text-xs font-semibold">#SoulOnRepeat</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
