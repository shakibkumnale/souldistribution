'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { flushSync } from 'react-dom';

export const CORBEL_PALETTES = [
  { id: 'mono', label: 'Mono', sw: ['#121212', '#ffffff', '#e2e2de', '#a6a6a1'] },
  { id: 'pastel', label: 'Pastel', sw: ['#a9d2f1', '#a7e1ca', '#f1e08f', '#f6b4a3'] },
  { id: 'ocean', label: 'Ocean', sw: ['#173f5f', '#9fcbef', '#9fdce0', '#8fc6d6'] },
  { id: 'sage', label: 'Sage', sw: ['#234a3a', '#bfe0c4', '#ece2a8', '#e9c9a7'] },
];

const DEFAULT_PREFS = {
  theme: 'light',
  palette: 'mono',
  siteName: 'Soul Distribution',
  siteTagline: '150+ DSPs · Up to 100% Royalties',
  contactEmail: 'contact@souldistribution.in',
};

const ThemeContext = createContext({
  theme: 'light',
  palette: 'mono',
  siteName: DEFAULT_PREFS.siteName,
  siteTagline: DEFAULT_PREFS.siteTagline,
  contactEmail: DEFAULT_PREFS.contactEmail,
  setTheme: () => {},
  toggleTheme: () => {},
  setPalette: () => {},
  cyclePalette: () => {},
  updateSitePrefs: () => {},
});

function syncDom(theme, palette) {
  if (typeof document === 'undefined') return;
  const html = document.documentElement;
  if (html.dataset.theme !== theme) html.dataset.theme = theme;
  if (html.dataset.palette !== palette) html.dataset.palette = palette;
  html.classList.toggle('dark', theme === 'dark');
}

function runFallbackFade(applyUpdate) {
  if (typeof document === 'undefined') {
    applyUpdate();
    return;
  }
  const html = document.documentElement;
  html.classList.add('cb-theme-fading');
  applyUpdate();
  window.clearTimeout(html.__cbThemeFadeTimer);
  html.__cbThemeFadeTimer = window.setTimeout(() => {
    html.classList.remove('cb-theme-fading');
  }, 400);
}

function runWithViewTransition(ev, applyUpdate) {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    applyUpdate();
    return;
  }

  const reduced = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  if (reduced || typeof document.startViewTransition !== 'function') {
    runFallbackFade(applyUpdate);
    return;
  }

  let x = window.innerWidth / 2;
  let y = window.innerHeight / 2;

  if (ev && typeof ev === 'object') {
    const rect = ev.currentTarget?.getBoundingClientRect?.();
    if (rect && rect.width > 0 && rect.height > 0) {
      x = rect.left + rect.width / 2;
      y = rect.top + rect.height / 2;
    } else if (typeof ev.clientX === 'number' && typeof ev.clientY === 'number' && (ev.clientX > 0 || ev.clientY > 0)) {
      x = ev.clientX;
      y = ev.clientY;
    }
  }

  const endRadius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  );

  try {
    const transition = document.startViewTransition(() => {
      flushSync(() => {
        applyUpdate();
      });
    });

    transition.ready
      .then(() => {
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${endRadius}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: 780,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            pseudoElement: '::view-transition-new(root)',
          }
        );
      })
      .catch(() => {
        // Compositor or background-tab view transition failure: ensure update completes cleanly.
      });
  } catch {
    runFallbackFade(applyUpdate);
  }
}

export function CorbelThemeProvider({ children }) {
  const [theme, setThemeState] = useState(DEFAULT_PREFS.theme);
  const [palette, setPaletteState] = useState(DEFAULT_PREFS.palette);
  const [siteName, setSiteName] = useState(DEFAULT_PREFS.siteName);
  const [siteTagline, setSiteTagline] = useState(DEFAULT_PREFS.siteTagline);
  const [contactEmail, setContactEmail] = useState(DEFAULT_PREFS.contactEmail);

  useEffect(() => {
    try {
      const savedTheme = window.localStorage.getItem('sd-corbel-theme');
      const savedPalette = window.localStorage.getItem('sd-corbel-palette');
      const savedSite = window.localStorage.getItem('sd-corbel-site');
      const systemTheme = window.matchMedia?.('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light';
      const nextTheme =
        savedTheme === 'dark' || savedTheme === 'light' ? savedTheme : systemTheme;
      const validPalette = CORBEL_PALETTES.some((p) => p.id === savedPalette)
        ? savedPalette
        : DEFAULT_PREFS.palette;

      setThemeState(nextTheme);
      setPaletteState(validPalette);
      syncDom(nextTheme, validPalette);

      if (savedSite) {
        const parsed = JSON.parse(savedSite);
        if (parsed?.siteName) setSiteName(parsed.siteName);
        if (parsed?.siteTagline) setSiteTagline(parsed.siteTagline);
        if (parsed?.contactEmail) setContactEmail(parsed.contactEmail);
      }

      // Follow OS preference changes only when user has not explicitly picked a theme
      if (!savedTheme && window.matchMedia) {
        const mq = window.matchMedia('(prefers-color-scheme: dark)');
        const onSysChange = (event) => {
          if (window.localStorage.getItem('sd-corbel-theme')) return;
          const sysNext = event.matches ? 'dark' : 'light';
          runFallbackFade(() => {
            setThemeState(sysNext);
            syncDom(sysNext, validPalette);
          });
        };
        mq.addEventListener?.('change', onSysChange);
        return () => mq.removeEventListener?.('change', onSysChange);
      }
    } catch {
      syncDom(DEFAULT_PREFS.theme, DEFAULT_PREFS.palette);
    }
  }, []);

  const setTheme = useCallback(
    (next, ev) => {
      const val = next === 'dark' ? 'dark' : 'light';
      runWithViewTransition(ev, () => {
        setThemeState(val);
        syncDom(val, palette);
      });
      try {
        window.localStorage.setItem('sd-corbel-theme', val);
      } catch {
        // ignore storage failure
      }
    },
    [palette]
  );

  const toggleTheme = useCallback(
    (ev) => {
      setTheme(theme === 'dark' ? 'light' : 'dark', ev);
    },
    [theme, setTheme]
  );

  const setPalette = useCallback(
    (next, ev) => {
      const valid = CORBEL_PALETTES.some((p) => p.id === next) ? next : 'mono';
      runWithViewTransition(ev, () => {
        setPaletteState(valid);
        syncDom(theme, valid);
      });
      try {
        window.localStorage.setItem('sd-corbel-palette', valid);
      } catch {
        // ignore storage failure
      }
    },
    [theme]
  );

  const cyclePalette = useCallback(
    (ev) => {
      const idx = CORBEL_PALETTES.findIndex((p) => p.id === palette);
      const next = CORBEL_PALETTES[(idx + 1) % CORBEL_PALETTES.length];
      if (next) setPalette(next.id, ev);
    },
    [palette, setPalette]
  );

  const updateSitePrefs = useCallback(
    (prefs) => {
      const next = {
        siteName: prefs.siteName?.trim() || siteName,
        siteTagline: prefs.siteTagline?.trim() || siteTagline,
        contactEmail: prefs.contactEmail?.trim() || contactEmail,
      };
      setSiteName(next.siteName);
      setSiteTagline(next.siteTagline);
      setContactEmail(next.contactEmail);
      try {
        window.localStorage.setItem('sd-corbel-site', JSON.stringify(next));
      } catch {
        // ignore storage failure
      }
    },
    [siteName, siteTagline, contactEmail]
  );

  const value = useMemo(
    () => ({
      theme,
      palette,
      siteName,
      siteTagline,
      contactEmail,
      setTheme,
      toggleTheme,
      setPalette,
      cyclePalette,
      updateSitePrefs,
    }),
    [
      theme,
      palette,
      siteName,
      siteTagline,
      contactEmail,
      setTheme,
      toggleTheme,
      setPalette,
      cyclePalette,
      updateSitePrefs,
    ]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useCorbelTheme() {
  return useContext(ThemeContext);
}
