import Link from 'next/link';
import Image from 'next/image';
import {
  ArrowRight,
  Clock,
  Disc3,
  Globe,
  Headphones,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { CorbelTiltSurface } from '@/components/corbel/CorbelPrimitives';

export default function HeroBanner({ metrics = {}, spotlightRelease = null }) {
  const totalReleases = Number(metrics.totalReleases) || 0;
  const totalArtists = Number(metrics.totalArtists) || 0;
  const totalStreams = Number(metrics.totalStreams) || 0;
  const latestArtistNames =
    (spotlightRelease?.artists || [])
      .map((a) => (typeof a === 'string' ? a : a?.name))
      .filter(Boolean)
      .join(', ') || spotlightRelease?.artistName || 'Soul Distribution';

  const streamLabel =
    totalStreams >= 1_000_000
      ? `${(totalStreams / 1_000_000).toFixed(1)}M+`
      : totalStreams >= 1_000
        ? `${Math.round(totalStreams / 1_000)}K+`
        : '150+ DSPs';

  return (
    <section className="px-4 pt-3 pb-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-5">
        {/* Main Editorial Music Distribution Landing Hero */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-stretch">
          {/* Left Hero Value Card (SSR-visible at opacity 1 for LCP) */}
          <div className="cb-ocean relative flex flex-col justify-between overflow-hidden rounded-[26px] p-7 sm:p-10 lg:col-span-7 lg:min-h-[440px]">
            <div className="space-y-5">
              <div className="inline-flex flex-wrap items-center gap-2 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-semibold tracking-wide">
                <span className="h-5 w-5 overflow-hidden rounded-full border border-white/25 bg-[#0a0a0a]">
                  <img
                    src="/images/soul-logo.webp"
                    alt=""
                    width={20}
                    height={20}
                    className="h-full w-full object-cover"
                  />
                </span>
                <span className="cb-ping relative h-2 w-2 rounded-full bg-[#8fe3c4]" aria-hidden="true" />
                <span>Independent Music Distribution · Plans from ₹99/yr</span>
              </div>

              <h1 className="text-4xl font-semibold leading-[1.02] tracking-[-0.03em] sm:text-5xl lg:text-[62px]">
                <span className="block">Release Your Music</span>
                <span className="block opacity-75">To Every Stage</span>
              </h1>

              <p className="cb-muted max-w-xl text-base leading-relaxed sm:text-lg">
                Deliver singles, EPs, and albums to 150+ Indian &amp; global streaming platforms including Spotify, Apple Music, YouTube Music, and Instagram — with up to 100% royalties, verified artist profiles, and human support.
              </p>
            </div>

            <div className="mt-8 space-y-6">
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href="/services"
                  prefetch={false}
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-white px-7 text-sm font-semibold text-[#121212] transition-all active:scale-95 hover:opacity-90"
                >
                  <span>Start Distributing</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/artists"
                  prefetch={false}
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-white/15 px-6 text-sm font-semibold text-white transition-all active:scale-95 hover:bg-white/25"
                >
                  <Users className="h-4 w-4" aria-hidden="true" />
                  <span>Explore Artists</span>
                </Link>
                <Link
                  href="/contact"
                  prefetch={false}
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-white/25 px-6 text-sm font-semibold text-white transition-all active:scale-95 hover:bg-white/10"
                >
                  <span>Talk to Team</span>
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-white/15 pt-4 text-xs cb-faint">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>24h review</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Live in 48–72h</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Official ISRC &amp; UPC</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>195 countries</span>
                </span>
              </div>
            </div>
          </div>

          {/* Right Editorial Release Artwork Spotlight */}
          <CorbelTiltSurface className="lg:col-span-5" maxTilt={2}>
            <div className="cb-pane relative flex h-full min-h-[340px] flex-col overflow-hidden rounded-[26px] p-3">
              <div className="relative flex-1 min-h-[310px] w-full overflow-hidden rounded-[20px] bg-[#121212]">
                <Image
                  src="/images/image.png"
                  alt="Soul Distribution — Independent Artists & Releases"
                  fill
                  sizes="(max-width: 1024px) 100vw, 520px"
                  quality={75}
                  priority
                  fetchPriority="high"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/88 via-black/28 to-black/15" />

                <div className="absolute left-4 right-4 top-4 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 rounded-full bg-black/60 px-3 py-1.5 text-[11px] font-semibold text-white backdrop-blur-md">
                    <Headphones className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Spotify · Apple · YouTube · Instagram</span>
                  </span>
                </div>

                <div className="absolute bottom-4 left-4 right-4 space-y-3 text-white">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-white/75">
                      {spotlightRelease ? 'Fresh From Our Catalog' : 'Soul Distribution Roster'}
                    </p>
                    <p className="mt-0.5 truncate text-xl font-bold leading-tight">
                      {spotlightRelease ? spotlightRelease.title : 'Global Music Releases'}
                    </p>
                    <p className="truncate text-xs text-white/80">
                      {spotlightRelease ? latestArtistNames : 'Singles, EPs & albums worldwide'}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={spotlightRelease?.slug ? `/releases/${spotlightRelease.slug}` : '/releases'}
                      prefetch={false}
                      className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-4 text-xs font-semibold text-[#121212] transition-all active:scale-95 hover:opacity-90"
                    >
                      <Disc3 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{spotlightRelease ? 'Listen & Details' : 'Browse Releases'}</span>
                    </Link>
                    <Link
                      href="/releases"
                      prefetch={false}
                      className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white/15 px-4 text-xs font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/25"
                    >
                      <span>All Releases</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </CorbelTiltSurface>
        </div>

        {/* Clean 4-Metric Trust Strip (Editorial, Not Dashboard Charts) */}
        <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
          {[
            { label: 'Distributed Releases', value: `${totalReleases}+`, note: 'Live singles, EPs & albums', href: '/releases' },
            { label: 'Independent Artists', value: `${totalArtists}+`, note: 'Rappers, vocalists & producers', href: '/artists' },
            { label: 'Tracked Streams', value: streamLabel, note: 'Verified across DSP reports', href: '/services' },
            { label: 'Royalties Kept', value: 'Up to 100%', note: 'No hidden release fees', href: '/services' },
          ].map((stat) => (
            <Link
              key={stat.label}
              href={stat.href}
              prefetch={false}
              className="cb-pane flex flex-col justify-between gap-1.5 p-5 transition-transform duration-200 hover:-translate-y-0.5"
            >
              <span className="cb-faint text-xs font-medium">{stat.label}</span>
              <span className="text-2xl font-semibold tracking-[-0.03em] tabular-nums sm:text-3xl">
                {stat.value}
              </span>
              <span className="cb-muted text-xs">{stat.note}</span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
