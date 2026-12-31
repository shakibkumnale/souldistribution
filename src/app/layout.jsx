// src/app/layout.jsx
import { Urbanist } from 'next/font/google';
import './globals.css';
import ClientLayout from '@/components/layout/ClientLayout';

const urbanist = Urbanist({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
  variable: '--font-urbanist',
  fallback: ['Avenir Next', 'Avenir', 'Segoe UI', 'system-ui', 'sans-serif'],
  preload: true,
});

const rawBaseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://souldistribution.in';
const baseUrl = rawBaseUrl.replace(/souldistribution\.com/g, 'souldistribution.in').replace(/\/+$/, '');

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export const metadata = {
  title: 'Soul Distribution - Best Music Distributor for Independent Artists, Rap & Underground Music',
  description: 'Soul Distribution is India\'s leading music distributor for independent artists, rappers & underground musicians. Distribute to 150+ platforms including Spotify, Apple Music & YouTube. Keep 100% royalties. Music analytics & revenue tracking included.',
  keywords: [
    'music distribution', 'independent artists', 'music distributor India', 'rap music distribution',
    'hip hop distribution', 'underground artist', 'underground music', 'independent rapper',
    'distribute music online', 'best music distributor', 'digital music distribution',
    'spotify distribution', 'apple music distribution', 'youtube monetization', 'keep 100% royalties',
    'music streaming platforms', 'music release', 'single release', 'album distribution', 'EP release',
    'music monetization', 'desi rap', 'indian hip hop', 'desi hip hop', 'independent music label',
    'music analytics', 'revenue tracking', 'streaming analytics', 'music promotion', 'artist services',
    'tidal distribution', 'amazon music distribution', 'music publishing', 'mechanical royalties',
    'streaming royalties', 'youtube OAC', 'youtube artist channel', 'music distributor',
    'soul distribution', 'music distribution India', 'underground rap India',
  ],
  authors: [{ name: 'Soul Distribution', url: 'https://souldistribution.in' }],
  creator: 'Soul Distribution',
  publisher: 'Soul Distribution',
  category: 'Music Distribution',
  classification: 'Music & Entertainment',
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/favicon/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
      { url: '/favicon/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/favicon/android-chrome-192x192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: [
      { url: '/favicon/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
    shortcut: '/favicon.ico',
  },
  manifest: '/favicon/site.webmanifest',
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  metadataBase: new URL(baseUrl),
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: '/',
    siteName: 'Soul Distribution',
    title: 'Soul Distribution - Best Music Distributor for Independent Artists & Rappers',
    description: 'India\'s leading music distributor for independent artists, rappers & underground musicians. Distribute to 150+ platforms & keep 100% royalties. Full analytics & revenue dashboard.',
    images: [
      {
        url: `${baseUrl}/api/og/default`,
        width: 1200,
        height: 630,
        alt: 'Soul Distribution - Best Music Distributor for Independent Artists',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Soul Distribution - Music Distribution for Independent Artists, Rap & Underground Music',
    description: 'Distribute your music to 150+ platforms worldwide. Keep 100% royalties. Built for independent artists, rappers & underground musicians.',
    images: [`${baseUrl}/api/og/default`],
    creator: '@souldistribution',
    site: '@souldistribution',
  },
  robots: {
    index: true,
    follow: true,
    nocache: false,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('sd-corbel-theme');if(t!=='dark'&&t!=='light'){t=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}var p=localStorage.getItem('sd-corbel-palette');var ok=p==='mono'||p==='pastel'||p==='ocean'||p==='sage';p=ok?p:'mono';var h=document.documentElement;h.dataset.theme=t;h.dataset.palette=p;if(t==='dark'){h.classList.add('dark');}else{h.classList.remove('dark');}}catch(e){}})();`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-theme="light" data-palette="mono" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className={`${urbanist.variable} ${urbanist.className}`} suppressHydrationWarning>
        <ClientLayout interClassName={urbanist.className}>
          {children}
        </ClientLayout>
      </body>
    </html>
  );
}