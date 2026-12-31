'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { motion, useReducedMotion } from 'motion/react';
import {
  LayoutGrid,
  Users,
  Disc3,
  BarChart3,
  DollarSign,
  Settings,
  LogOut,
  Globe,
} from 'lucide-react';
import { useRefresh } from '@/lib/refresh-context';
import { useCorbelTheme, CORBEL_PALETTES } from '@/components/corbel/ThemeContext';
import { CorbelLogo, CorbelThemeToggleIcon } from '@/components/corbel/CorbelPrimitives';
import { PRESS_SCALE, REDUCED_FADE, SPRING_SNAPPY } from '@/lib/motion';

const MotionLink = motion.create(Link);

export const ADMIN_NAV_ITEMS = [
  { href: '/admin', label: 'Dashboard', icon: LayoutGrid },
  { href: '/admin/artists', label: 'Artists', icon: Users },
  { href: '/admin/releases', label: 'Releases', icon: Disc3 },
  { href: '/admin/analytics', label: 'Stream Analytics', short: 'Streams', icon: BarChart3 },
  { href: '/admin/revenue', label: 'Revenue Reports', short: 'Revenue', icon: DollarSign },
  { href: '/admin/settings', label: 'Settings', icon: Settings },
];

export default function AdminSidebar({ onLogout }) {
  const pathname = usePathname();
  const router = useRouter();
  const reduced = useReducedMotion();
  const { refresh } = useRefresh();
  const { theme, toggleTheme, palette, setPalette } = useCorbelTheme();

  const isActive = (href) => {
    if (href === '/admin') return pathname === '/admin';
    return pathname === href || pathname?.startsWith(`${href}/`);
  };

  const handleNavClick = (e, href) => {
    e.preventDefault();
    refresh?.();
    router.push(href);
  };

  const handleCyclePalette = (e) => {
    const idx = CORBEL_PALETTES.findIndex((p) => p.id === palette);
    const next = CORBEL_PALETTES[(idx + 1) % CORBEL_PALETTES.length];
    if (next) setPalette(next.id, e);
  };

  return (
    <>
      {/* Desktop Left Floating Pill Dock (Corbel) */}
      <aside
        aria-label="Admin workspace navigation"
        className="fixed left-5 top-1/2 z-40 hidden -translate-y-1/2 flex-col items-center gap-1 rounded-full bg-[var(--cb-dock)] p-2 text-[var(--cb-on-dock)] shadow-[var(--cb-shadow-pop)] lg:flex"
      >
        <Link
          href="/admin"
          onClick={(e) => handleNavClick(e, '/admin')}
          aria-label="Soul Distribution Admin Home"
          className="mb-1 h-11 w-11 overflow-hidden rounded-full border border-white/15 bg-[#0a0a0a] transition-transform hover:scale-105"
        >
          <CorbelLogo />
        </Link>

        <div className="my-1 h-px w-6 bg-white/15" aria-hidden="true" />

        {ADMIN_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <MotionLink
              key={item.href}
              href={item.href}
              onClick={(e) => handleNavClick(e, item.href)}
              aria-current={active ? 'page' : undefined}
              aria-label={item.label}
              whileTap={reduced ? undefined : { scale: PRESS_SCALE }}
              transition={SPRING_SNAPPY}
              className="cb-dock-btn text-white"
            >
              {active ? (
                <motion.span
                  layoutId="admin-dock-pill"
                  transition={reduced ? REDUCED_FADE : SPRING_SNAPPY}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-full bg-white/18 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.16)]"
                />
              ) : null}
              <Icon className="relative z-[1] h-[18px] w-[18px]" aria-hidden="true" />
              <span className="cb-tipr">{item.label}</span>
            </MotionLink>
          );
        })}

        <div className="my-1 h-px w-6 bg-white/15" aria-hidden="true" />

        <button
          type="button"
          onClick={(e) => handleCyclePalette(e)}
          aria-label={`Switch color palette (current: ${palette})`}
          className="cb-dock-btn text-white"
        >
          <span className="grid grid-cols-2 gap-0.5" aria-hidden="true">
            <span className="h-2 w-2 rounded-full bg-[var(--cb-sky)]" />
            <span className="h-2 w-2 rounded-full bg-[var(--cb-mint)]" />
            <span className="h-2 w-2 rounded-full bg-[var(--cb-coral)]" />
            <span className="h-2 w-2 rounded-full bg-[var(--cb-lemon)]" />
          </span>
          <span className="cb-tipr">Palette: {palette}</span>
        </button>

        <motion.button
          type="button"
          onClick={(e) => toggleTheme(e)}
          whileTap={reduced ? undefined : { scale: PRESS_SCALE }}
          transition={SPRING_SNAPPY}
          aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          className="cb-dock-btn text-white"
        >
          <CorbelThemeToggleIcon isDark={theme === 'dark'} size={18} />
          <span className="cb-tipr">{theme === 'dark' ? 'Light mode' : 'Dark mode'}</span>
        </motion.button>

        <Link
          href="/"
          aria-label="Open public website"
          className="cb-dock-btn text-white"
        >
          <Globe className="h-[18px] w-[18px]" aria-hidden="true" />
          <span className="cb-tipr">Public site</span>
        </Link>

        <button
          type="button"
          onClick={onLogout}
          aria-label="Sign out"
          className="cb-dock-btn text-rose-300"
        >
          <LogOut className="h-[18px] w-[18px]" aria-hidden="true" />
          <span className="cb-tipr">Sign out</span>
        </button>
      </aside>

      {/* Mobile Bottom Floating Pill Dock */}
      <nav
        aria-label="Mobile admin dock"
        className="fixed inset-x-3 bottom-3 z-40 flex items-center justify-around rounded-full bg-[var(--cb-dock)] px-2 py-1.5 text-[var(--cb-on-dock)] shadow-[var(--cb-shadow-pop)] lg:hidden"
      >
        {ADMIN_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <MotionLink
              key={item.href}
              href={item.href}
              onClick={(e) => handleNavClick(e, item.href)}
              aria-current={active ? 'page' : undefined}
              aria-label={item.label}
              whileTap={reduced ? undefined : { scale: PRESS_SCALE }}
              transition={SPRING_SNAPPY}
              className="cb-dock-btn h-10 w-10 text-white"
            >
              {active ? (
                <motion.span
                  layoutId="admin-mobile-dock-pill"
                  transition={reduced ? REDUCED_FADE : SPRING_SNAPPY}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-full bg-white/18 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.16)]"
                />
              ) : null}
              <Icon className="relative z-[1] h-[18px] w-[18px]" aria-hidden="true" />
            </MotionLink>
          );
        })}
        <motion.button
          type="button"
          onClick={(e) => toggleTheme(e)}
          whileTap={reduced ? undefined : { scale: PRESS_SCALE }}
          transition={SPRING_SNAPPY}
          aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          className="cb-dock-btn h-10 w-10 text-white"
        >
          <CorbelThemeToggleIcon isDark={theme === 'dark'} size={18} />
        </motion.button>
      </nav>
    </>
  );
}
