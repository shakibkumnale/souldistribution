'use client';

import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Check, Palette, Sun, Moon, Save } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { CorbelPillTabs, CorbelSwitch } from '@/components/corbel/CorbelPrimitives';
import {
  useCorbelTheme,
  CORBEL_PALETTES,
} from '@/components/corbel/ThemeContext';
import { useFormDraft } from '@/lib/use-form-draft';
import { CROSSFADE, FADE, REDUCED_FADE, SPRING_SNAPPY } from '@/lib/motion';

const SETTING_TABS = [
  { id: 'appearance', label: 'Appearance' },
  { id: 'general', label: 'Website' },
  { id: 'api', label: 'API Keys' },
  { id: 'account', label: 'Account' },
];

const PALETTE_DESC = {
  mono: 'Crisp black, white & warm stone',
  pastel: 'Sky, mint, lemon & coral accents',
  ocean: 'Deep harbor navy & seafoam',
  sage: 'Forest botanical & warm sand',
};

export default function AdminSettingsView() {
  const reduced = useReducedMotion();
  const { toast } = useToast();
  const {
    theme,
    setTheme,
    palette,
    setPalette,
    siteName,
    siteTagline,
    contactEmail,
    updateSitePrefs,
  } = useCorbelTheme();

  const [tab, setTab] = useState('appearance');
  const [formState, setFormState] = useState({
    siteName: siteName || 'Soul Distribution',
    siteTagline: siteTagline || 'Global Music Distribution',
    contactEmail: contactEmail || 'contact@souldistribution.in',
    siteDescription:
      'Soul Distribution empowers independent artists with 100% royalties, global DSP delivery across 150+ platforms, and transparent LANDR telemetry.',
    enableFeaturedArtists: true,
    enableInstagramFeed: true,
    enableYouTubeVideos: true,
    spotifyClientId: '',
    spotifyClientSecret: '',
    youtubeApiKey: '',
    instagramToken: '',
    fullName: '',
    email: '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [dirty, setDirty] = useState(false);

  const { restoredAt, clearDraft, isSubmitting, guardSubmit } = useFormDraft({
    key: 'admin-settings',
    values: formState,
    dirty,
    excludeKeys: [
      'spotifyClientId',
      'spotifyClientSecret',
      'youtubeApiKey',
      'instagramToken',
      'currentPassword',
      'newPassword',
      'confirmPassword',
    ],
    onRestore: (draft) => {
      setFormState((prev) => ({ ...prev, ...draft }));
      setDirty(true);
    },
  });

  const patch = (key, value) => {
    setFormState((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
  };

  const handleSave = (e) => {
    e?.preventDefault();
    guardSubmit(async () => {
      const email = String(formState.contactEmail || '').trim();
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        toast({
          variant: 'destructive',
          title: 'Invalid contact email',
          description: 'Please enter a valid email address. Your draft is preserved.',
        });
        return;
      }
      if (formState.newPassword && formState.newPassword !== formState.confirmPassword) {
        toast({
          variant: 'destructive',
          title: 'Passwords do not match',
          description: 'Confirm password must match the new password.',
        });
        return;
      }
      updateSitePrefs({
        siteName: formState.siteName,
        siteTagline: formState.siteTagline,
        contactEmail: formState.contactEmail,
      });
      clearDraft();
      setDirty(false);
      toast({
        variant: 'success',
        title: 'Settings Saved',
        description: 'Your Corbel theme and workspace preferences are active.',
      });
    });
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-[32px] font-semibold leading-tight tracking-[-0.03em] sm:text-[38px]">
            Settings
          </h1>
          <p className="cb-muted mt-1 text-sm">
            Customize global Corbel palette, light/dark surface mode, integrations, and site preferences.
          </p>
        </div>
        <CorbelPillTabs
          variant="ink"
          layoutId="admin-settings-tabs"
          label="Settings sections"
          value={tab}
          onSelect={setTab}
          items={SETTING_TABS}
        />
      </header>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={tab}
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
          transition={reduced ? REDUCED_FADE : CROSSFADE}
        >

      {tab === 'appearance' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <section className="cb-pane p-6 space-y-6 lg:col-span-7">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-semibold">
                <Palette className="h-5 w-5 text-[var(--cb-primary-ink)]" aria-hidden="true" />
                <span>Color Palette</span>
              </h2>
              <p className="cb-faint mt-1 text-xs">
                Applied instantaneously across the entire public website, analytics charts, and admin console.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {CORBEL_PALETTES.map((p) => {
                const selected = palette === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={(e) => {
                      setPalette(p.id, e);
                      toast({
                        title: `${p.label} palette applied`,
                        description: PALETTE_DESC[p.id] || '',
                      });
                    }}
                    className={`flex items-center justify-between gap-3 rounded-2xl border p-4 text-left transition-all ${
                      selected
                        ? 'border-[var(--cb-primary)] bg-[var(--cb-primary-soft)]'
                        : 'border-[var(--cb-line)] cb-well hover:border-[var(--cb-line-2)]'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-semibold">{p.label}</p>
                      <p className="cb-faint text-xs">{PALETTE_DESC[p.id] || ''}</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {(p.sw || []).map((hex, i) => (
                        <span
                          key={i}
                          className="h-4 w-4 rounded-full border border-black/15"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                      {selected ? (
                        <Check className="ml-1 h-4 w-4 text-[var(--cb-primary-ink)]" aria-hidden="true" />
                      ) : null}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="cb-pane p-6 space-y-6 lg:col-span-5">
            <div>
              <h2 className="text-lg font-semibold">Surface Mode</h2>
              <p className="cb-faint mt-1 text-xs">
                Toggle between crisp sunlit glass or deep slate dark surfaces.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={(e) => setTheme('light', e)}
                className={`flex flex-col items-start gap-2 rounded-2xl border p-4 text-left transition-all active:scale-95 ${
                  theme === 'light'
                    ? 'border-[var(--cb-primary)] bg-[var(--cb-primary-soft)]'
                    : 'border-[var(--cb-line)] cb-well'
                }`}
              >
                <Sun className="h-5 w-5" aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold">Light</p>
                  <p className="cb-faint text-xs">Corbel frosted canvas</p>
                </div>
              </button>
              <button
                type="button"
                onClick={(e) => setTheme('dark', e)}
                className={`flex flex-col items-start gap-2 rounded-2xl border p-4 text-left transition-all active:scale-95 ${
                  theme === 'dark'
                    ? 'border-[var(--cb-primary)] bg-[var(--cb-primary-soft)]'
                    : 'border-[var(--cb-line)] cb-well'
                }`}
              >
                <Moon className="h-5 w-5" aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold">Dark</p>
                  <p className="cb-faint text-xs">Low-glare studio glass</p>
                </div>
              </button>
            </div>
          </section>
        </div>
      )}

      {tab === 'general' && (
        <form onSubmit={handleSave} className="cb-pane p-6 space-y-6">
          <div>
            <h2 className="text-lg font-semibold">Website Settings</h2>
            <p className="cb-faint text-xs">Manage core branding details and homepage section visibility.</p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="siteName" className="text-xs font-semibold uppercase tracking-wider cb-muted">
                Site Name
              </label>
              <input
                id="siteName"
                value={formState.siteName}
                onChange={(e) => patch('siteName', e.target.value)}
                className="cb-input"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="contactEmail" className="text-xs font-semibold uppercase tracking-wider cb-muted">
                Contact Email
              </label>
              <input
                id="contactEmail"
                type="email"
                value={formState.contactEmail}
                onChange={(e) => patch('contactEmail', e.target.value)}
                className="cb-input"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="siteDescription" className="text-xs font-semibold uppercase tracking-wider cb-muted">
              Site Description
            </label>
            <textarea
              id="siteDescription"
              rows={3}
              value={formState.siteDescription}
              onChange={(e) => patch('siteDescription', e.target.value)}
              className="cb-input min-h-[96px] py-3"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="siteLogo" className="text-xs font-semibold uppercase tracking-wider cb-muted">
                Site Logo
              </label>
              <input id="siteLogo" type="file" accept="image/*" className="cb-input pt-2 text-xs" />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="favicon" className="text-xs font-semibold uppercase tracking-wider cb-muted">
                Favicon
              </label>
              <input id="favicon" type="file" accept="image/*" className="cb-input pt-2 text-xs" />
            </div>
          </div>

          <div className="divide-y divide-[var(--cb-line)] rounded-2xl cb-well px-4">
            <div className="flex items-center justify-between py-3.5">
              <span className="text-sm font-medium">Enable Featured Artists</span>
              <CorbelSwitch
                id="enableFeaturedArtists"
                label="Enable Featured Artists"
                checked={formState.enableFeaturedArtists}
                onChange={(v) => patch('enableFeaturedArtists', v)}
              />
            </div>
            <div className="flex items-center justify-between py-3.5">
              <span className="text-sm font-medium">Enable Instagram Feed</span>
              <CorbelSwitch
                id="enableInstagramFeed"
                label="Enable Instagram Feed"
                checked={formState.enableInstagramFeed}
                onChange={(v) => patch('enableInstagramFeed', v)}
              />
            </div>
            <div className="flex items-center justify-between py-3.5">
              <span className="text-sm font-medium">Enable YouTube Videos</span>
              <CorbelSwitch
                id="enableYouTubeVideos"
                label="Enable YouTube Videos"
                checked={formState.enableYouTubeVideos}
                onChange={(v) => patch('enableYouTubeVideos', v)}
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button type="submit" className="cb-btn cb-btn-ink cb-btn-sm">
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Save Changes</span>
            </button>
          </div>
        </form>
      )}

      {tab === 'api' && (
        <form onSubmit={handleSave} className="cb-pane p-6 space-y-6">
          <div>
            <h2 className="text-lg font-semibold">API Integration</h2>
            <p className="cb-faint text-xs">Configure third-party metadata keys stored in environment secrets.</p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="spotifyClientId" className="text-xs font-semibold uppercase tracking-wider cb-muted">
                Spotify Client ID
              </label>
              <input
                id="spotifyClientId"
                value={formState.spotifyClientId}
                onChange={(e) => patch('spotifyClientId', e.target.value)}
                placeholder="Configured via .env (SPOTIFY_CLIENT_ID)"
                className="cb-input"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="spotifyClientSecret" className="text-xs font-semibold uppercase tracking-wider cb-muted">
                Spotify Client Secret
              </label>
              <input
                id="spotifyClientSecret"
                type="password"
                value={formState.spotifyClientSecret}
                onChange={(e) => patch('spotifyClientSecret', e.target.value)}
                placeholder="Configured via .env"
                className="cb-input"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="youtubeApiKey" className="text-xs font-semibold uppercase tracking-wider cb-muted">
                YouTube API Key
              </label>
              <input
                id="youtubeApiKey"
                type="password"
                value={formState.youtubeApiKey}
                onChange={(e) => patch('youtubeApiKey', e.target.value)}
                placeholder="Enter YouTube API key"
                className="cb-input"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="instagramToken" className="text-xs font-semibold uppercase tracking-wider cb-muted">
                Instagram Access Token
              </label>
              <input
                id="instagramToken"
                type="password"
                value={formState.instagramToken}
                onChange={(e) => patch('instagramToken', e.target.value)}
                placeholder="Enter Instagram token"
                className="cb-input"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button type="submit" className="cb-btn cb-btn-ink cb-btn-sm">
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Save API Keys</span>
            </button>
          </div>
        </form>
      )}

      {tab === 'account' && (
        <form onSubmit={handleSave} className="cb-pane p-6 space-y-6">
          <div>
            <h2 className="text-lg font-semibold">Account Settings</h2>
            <p className="cb-faint text-xs">Update administrator profile fields.</p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="fullName" className="text-xs font-semibold uppercase tracking-wider cb-muted">
                Full Name
              </label>
              <input
                id="fullName"
                value={formState.fullName}
                onChange={(e) => patch('fullName', e.target.value)}
                placeholder="Full Name"
                className="cb-input"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="email" className="text-xs font-semibold uppercase tracking-wider cb-muted">
                Email Address
              </label>
              <input
                id="email"
                type="email"
                value={formState.email}
                onChange={(e) => patch('email', e.target.value)}
                placeholder="Email Address"
                className="cb-input"
              />
            </div>
          </div>

          <div className="space-y-4 border-t border-[var(--cb-line)] pt-5">
            <h3 className="text-sm font-semibold">Change Password</h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <label htmlFor="currentPassword" className="text-xs cb-muted">
                  Current Password
                </label>
                <input
                  id="currentPassword"
                  type="password"
                  value={formState.currentPassword}
                  onChange={(e) => patch('currentPassword', e.target.value)}
                  className="cb-input"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="newPassword" className="text-xs cb-muted">
                  New Password
                </label>
                <input
                  id="newPassword"
                  type="password"
                  value={formState.newPassword}
                  onChange={(e) => patch('newPassword', e.target.value)}
                  className="cb-input"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="confirmPassword" className="text-xs cb-muted">
                  Confirm Password
                </label>
                <input
                  id="confirmPassword"
                  type="password"
                  value={formState.confirmPassword}
                  onChange={(e) => patch('confirmPassword', e.target.value)}
                  className="cb-input"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button type="submit" className="cb-btn cb-btn-ink cb-btn-sm">
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Update Account</span>
            </button>
          </div>
        </form>
      )}
        </motion.div>
      </AnimatePresence>

      <AnimatePresence>
        {dirty ? (
          <motion.div
            key="dirty-bar"
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? { opacity: 0, transition: REDUCED_FADE } : { opacity: 0, y: 14, scale: 0.96, transition: FADE }}
            transition={reduced ? REDUCED_FADE : SPRING_SNAPPY}
            className="cb-float fixed bottom-20 left-1/2 z-50 flex -translate-x-1/2 items-center gap-4 rounded-full px-5 py-2.5 lg:bottom-6"
          >
            <span className="text-xs font-semibold">
              {restoredAt ? 'Draft restored · unsaved changes' : 'Unsaved changes'}
            </span>
            <button
              type="button"
              onClick={handleSave}
              disabled={isSubmitting}
              className="cb-btn cb-btn-ink cb-btn-sm disabled:opacity-60"
            >
              {isSubmitting ? 'Saving...' : 'Save Settings'}
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
