'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Menu, X, ChevronDown } from 'lucide-react';
import {
  CorbelLogo,
  CorbelPillTabs,
  CorbelPopover,
  CorbelThemeToggleIcon,
} from '@/components/corbel/CorbelPrimitives';
import { CORBEL_PALETTES, useCorbelTheme } from '@/components/corbel/ThemeContext';
import { DRAWER_VARIANTS, PRESS_SCALE, REDUCED_FADE, SPRING_SNAPPY } from '@/lib/motion';

const PRIMARY_LINKS = [
  { id: 'overview', href: '/', label: 'Home' },
  { id: 'artists', href: '/artists', label: 'Artists' },
  { id: 'releases', href: '/releases', label: 'Releases' },
  { id: 'services', href: '/services', label: 'Services' },
  { id: 'streams', href: '/analytics', label: 'Streams' },
];

const MORE_LINKS = [
  { href: '/compare', label: 'Compare Distributors' },
  { href: '/calculator', label: 'Royalty Calculator' },
  { href: '/guides', label: 'Artist Guides' },
  { href: '/about', label: 'About Us' },
  { href: '/contact', label: 'Contact' },
  { href: '/terms', label: 'Terms' },
  { href: '/privacy', label: 'Privacy' },
];

export default function Navbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const reduced = useReducedMotion();
  const pathname = usePathname() || '/';
  const { theme, palette, siteName, siteTagline, toggleTheme, cyclePalette } = useCorbelTheme();
  const moreRef = useRef(null);

  useEffect(() => {
    setIsMenuOpen(false);
    setMoreOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!moreOpen) return;
    const onDown = (e) => {
      if (moreRef.current && !moreRef.current.contains(e.target)) {
        setMoreOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setMoreOpen(false);
    };
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [moreOpen]);

  const activePaletteObj = CORBEL_PALETTES.find((p) => p.id === palette) || CORBEL_PALETTES[0];

  const isLinkActive = (href) => {
    if (href === '/') return pathname === '/';
    if (href === '/analytics') return pathname === '/analytics' || pathname.startsWith('/analytics/release');
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <header className="sticky top-0 z-50 px-4 pt-3 pb-2 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <nav
          aria-label="Primary navigation"
          className="cb-pane flex items-center justify-between gap-3 rounded-full px-3 py-2 backdrop-blur-md sm:px-4"
        >
          {/* Brand */}
          <Link
            href="/"
            prefetch={false}
            className="inline-flex min-w-0 items-center gap-2.5 rounded-full pr-2 text-left transition-transform active:scale-95"
          >
            <span className="h-10 w-10 flex-none overflow-hidden rounded-[13px] bg-[#0a0a0a] shadow-[inset_0_0_0_1px_var(--cb-line)]">
              <CorbelLogo />
            </span>
            <span className="grid min-w-0 leading-[1.2]">
              <b className="truncate text-[15px] font-bold tracking-[-0.02em] sm:text-[16px]">
                {siteName}
              </b>
              <small className="cb-muted hidden truncate text-[11px] xl:block">
                {siteTagline}
              </small>
            </span>
          </Link>

          {/* Desktop Center Gliding Pill Tabs */}
          <div className="hidden lg:flex items-center gap-1.5">
            <CorbelPillTabs
              variant="ink"
              layoutId="navbar-primary-pill"
              label="Primary pages"
              items={PRIMARY_LINKS}
              value={PRIMARY_LINKS.find((l) => isLinkActive(l.href))?.id || null}
            />

            <div className="relative" ref={moreRef}>
              <motion.button
                type="button"
                onClick={() => setMoreOpen((v) => !v)}
                aria-expanded={moreOpen}
                aria-controls="nav-more-menu"
                whileTap={reduced ? undefined : { scale: PRESS_SCALE }}
                transition={SPRING_SNAPPY}
                className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-3.5 py-2 text-[13px] font-semibold transition-colors ${
                  MORE_LINKS.some((m) => isLinkActive(m.href))
                    ? 'bg-[var(--cb-pill)] text-[var(--cb-on-pill)] shadow-sm'
                    : 'cb-muted hover:bg-[var(--cb-glass-2)] hover:text-[var(--cb-text)]'
                }`}
              >
                <span>More</span>
                <motion.span
                  animate={{ rotate: moreOpen ? 180 : 0 }}
                  transition={reduced ? REDUCED_FADE : SPRING_SNAPPY}
                  className="inline-flex"
                >
                  <ChevronDown size={14} aria-hidden="true" />
                </motion.span>
              </motion.button>

              <CorbelPopover
                open={moreOpen}
                onClose={() => setMoreOpen(false)}
                id="nav-more-menu"
                origin="top right"
                className="absolute right-0 top-[calc(100%+10px)] w-48 rounded-[20px] p-1.5"
              >
                <ul className="m-0 grid list-none gap-0.5 p-0">
                  {MORE_LINKS.map((item) => {
                    const active = isLinkActive(item.href);
                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          prefetch={false}
                          aria-current={active ? 'page' : undefined}
                          onClick={() => setMoreOpen(false)}
                          className={`flex h-10 w-full items-center rounded-[12px] px-3 text-[13px] font-semibold transition-colors ${
                            active
                              ? 'bg-[var(--cb-pill)] text-[var(--cb-on-pill)]'
                              : 'hover:bg-[var(--cb-well)]'
                          }`}
                        >
                          {item.label}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </CorbelPopover>
            </div>
          </div>

          {/* Right Controls: Live DSP badge + Palette Cycler + Theme Toggle + Mobile Menu */}
          <div className="flex items-center gap-2">
            <Link
              href="/analytics"
              prefetch={false}
              className="hidden sm:inline-flex h-[34px] items-center gap-1.5 rounded-full bg-[var(--cb-mint)] px-3 text-[12px] font-semibold text-[#14202a] [html[data-palette=mono][data-theme=dark]_&]:bg-[var(--cb-glass-2)] [html[data-palette=mono][data-theme=dark]_&]:text-[var(--cb-text)] shadow-[inset_0_0_0_1px_var(--cb-line)]"
              title="Explore real-time stream analytics"
            >
              <span className="cb-ping relative h-[7px] w-[7px] rounded-full bg-current" aria-hidden="true" />
              <span>150+ DSPs</span>
            </Link>

            <button
              type="button"
              onClick={(e) => cyclePalette(e)}
              aria-label={`Switch colour palette (current: ${activePaletteObj.label})`}
              title={`Palette: ${activePaletteObj.label}`}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[var(--cb-glass-2)] shadow-[inset_0_0_0_1px_var(--cb-line)] transition-all active:scale-90 hover:bg-[var(--cb-glass-3)]"
            >
              <span
                aria-hidden="true"
                className="grid h-5 w-5 grid-cols-2 overflow-hidden rounded-[6px] shadow-[inset_0_0_0_1px_rgba(0,0,0,.15)]"
              >
                {activePaletteObj.sw.map((c) => (
                  <i key={c} style={{ background: c }} />
                ))}
              </span>
            </button>

            <motion.button
              type="button"
              onClick={(e) => toggleTheme(e)}
              whileTap={reduced ? undefined : { scale: 0.9 }}
              transition={SPRING_SNAPPY}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              title={theme === 'dark' ? 'Light theme' : 'Dark theme'}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[var(--cb-glass-2)] shadow-[inset_0_0_0_1px_var(--cb-line)] transition-colors hover:bg-[var(--cb-glass-3)]"
            >
              <CorbelThemeToggleIcon isDark={theme === 'dark'} size={16} />
            </motion.button>

            <div className="lg:hidden">
              <motion.button
                type="button"
                aria-label={isMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={isMenuOpen}
                aria-controls="mobile-navigation"
                whileTap={reduced ? undefined : { scale: 0.92 }}
                transition={SPRING_SNAPPY}
                className="inline-flex min-w-[44px] min-h-[44px] items-center justify-center rounded-full bg-[var(--cb-glass-2)] shadow-[inset_0_0_0_1px_var(--cb-line)]"
                onClick={() => setIsMenuOpen((prev) => !prev)}
              >
                {isMenuOpen ? (
                  <X className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <Menu className="h-5 w-5" aria-hidden="true" />
                )}
              </motion.button>
            </div>
          </div>
        </nav>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {isMenuOpen ? (
            <motion.div
              id="mobile-navigation"
              key="mobile-nav"
              variants={reduced ? { hidden: { opacity: 0 }, visible: { opacity: 1, transition: REDUCED_FADE }, exit: { opacity: 0, transition: REDUCED_FADE } } : DRAWER_VARIANTS}
              initial="hidden"
              animate="visible"
              exit="exit"
              style={{ transformOrigin: 'top center' }}
              className="lg:hidden mt-2 cb-float rounded-[24px] p-3"
            >
              <div className="grid grid-cols-2 gap-1.5">
                {[...PRIMARY_LINKS, ...MORE_LINKS].map((link) => {
                  const active = isLinkActive(link.href);
                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      prefetch={false}
                      aria-current={active ? 'page' : undefined}
                      onClick={() => setIsMenuOpen(false)}
                      className={`flex items-center justify-center rounded-[14px] px-3 py-2.5 text-sm font-semibold transition-all active:scale-[0.96] ${
                        active
                          ? 'bg-[var(--cb-pill)] text-[var(--cb-on-pill)]'
                          : 'bg-[var(--cb-well)] hover:bg-[var(--cb-glass-2)]'
                      }`}
                    >
                      {link.label}
                    </Link>
                  );
                })}
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </header>
  );
}
