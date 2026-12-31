'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Disc3,
  Globe,
  Headphones,
  Sparkles,
  Upload,
  Users,
  Wallet,
} from 'lucide-react';
import { CorbelAccordion, formatCompactNumber } from '@/components/corbel/CorbelPrimitives';

const TIMELINE_STEPS = [
  {
    step: '01',
    icon: Upload,
    window: 'Day 0 · 5 mins',
    title: 'Upload Your Release',
    desc: 'Submit your WAV/FLAC master, square 3000px artwork, release credits, and custom release date.',
  },
  {
    step: '02',
    icon: CheckCircle2,
    window: 'Within 24 hours',
    title: 'QC, ISRC & UPC Delivery',
    desc: 'Our team verifies metadata, assigns official ISRC & UPC codes, and clears stores for delivery.',
  },
  {
    step: '03',
    icon: Globe,
    window: '48–72 hours',
    title: 'Live on 150+ Platforms',
    desc: 'Stream globally on Spotify, Apple Music, YouTube Music, Instagram Audio, JioSaavn, and Amazon.',
  },
  {
    step: '04',
    icon: Wallet,
    window: 'Monthly Cycle',
    title: 'Track & Collect Royalties',
    desc: 'Receive direct artist statements, transparent splits, and monthly payouts with up to 100% royalties.',
  },
];

export function ReleaseJourneyTimeline() {
  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--cb-well)] px-3 py-1 text-xs font-semibold cb-muted">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>From Studio to Streaming</span>
          </span>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
            How Release Distribution Works
          </h2>
        </div>
        <p className="cb-muted max-w-md text-sm sm:text-base">
          A predictable, artist-first workflow designed to take singles, EPs, and albums live without label gatekeeping.
        </p>
      </div>

      <div className="relative grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        {TIMELINE_STEPS.map((item, idx) => {
          const Icon = item.icon;
          const isFirst = idx === 0;
          return (
            <article
              key={item.step}
              className={`relative flex flex-col justify-between gap-5 rounded-[22px] p-6 transition-transform duration-200 hover:-translate-y-0.5 ${
                isFirst ? 'cb-ocean' : 'cb-pane'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`inline-flex h-10 w-10 items-center justify-center rounded-2xl ${
                    isFirst ? 'bg-white/15' : 'bg-[var(--cb-well)] text-[var(--cb-primary)]'
                  }`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="rounded-full bg-[var(--cb-well)] px-2.5 py-1 text-[11px] font-bold tabular-nums opacity-85">
                  Step {item.step}
                </span>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider opacity-70">
                  {item.window}
                </p>
                <h3 className="text-lg font-semibold tracking-tight">{item.title}</h3>
                <p className={`text-sm leading-relaxed ${isFirst ? 'opacity-85' : 'cb-muted'}`}>
                  {item.desc}
                </p>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

export function ArtistRosterSpotlight({ artists = [] }) {
  const safeArtists = Array.isArray(artists) ? artists : [];
  if (!safeArtists.length) return null;

  const topArtist = safeArtists[0];
  const followers = Number(topArtist?.spotifyData?.followers) || 0;
  const genres = Array.isArray(topArtist?.spotifyData?.genres)
    ? topArtist.spotifyData.genres.slice(0, 3)
    : [];
  const rest = safeArtists.slice(1, 5);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--cb-well)] px-3 py-1 text-xs font-semibold cb-muted">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Roster Spotlight</span>
          </span>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
            Built for Independent Artists
          </h2>
        </div>
        <Link href="/artists" prefetch={false} className="cb-btn cb-btn-sm">
          <span>Browse All Artists</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Highlighted Artist Card */}
        <article className="cb-pane grid grid-cols-1 overflow-hidden p-3 sm:grid-cols-5 sm:gap-5 sm:p-4 lg:col-span-7">
          <div className="relative aspect-square overflow-hidden rounded-[18px] bg-[var(--cb-well)] sm:col-span-2 sm:aspect-auto sm:min-h-[240px]">
            <Image
              src={topArtist.image || '/images/placeholder-artist.jpg'}
              alt={topArtist.name}
              fill
              sizes="(max-width: 640px) 100vw, 280px"
              className="object-cover"
            />
          </div>
          <div className="flex flex-col justify-between gap-4 p-3 sm:col-span-3 sm:p-2">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[var(--cb-pill)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--cb-on-pill)]">
                  Featured Artist
                </span>
                {genres.map((g) => (
                  <span
                    key={g}
                    className="rounded-full bg-[var(--cb-well)] px-2.5 py-0.5 text-[11px] font-medium cb-muted capitalize"
                  >
                    {g}
                  </span>
                ))}
              </div>
              <h3 className="text-2xl font-bold tracking-tight sm:text-3xl">{topArtist.name}</h3>
              <p className="cb-muted line-clamp-3 text-sm leading-relaxed">
                {topArtist.bio ||
                  `${topArtist.name} distributes official music worldwide through Soul Distribution across Spotify, Apple Music, YouTube Music, and 150+ stores.`}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--cb-line)] pt-4">
              <div className="flex items-center gap-4 text-xs">
                <div>
                  <span className="cb-faint block">Spotify Followers</span>
                  <b className="text-sm font-bold tabular-nums">
                    {followers > 0 ? formatCompactNumber(followers) : 'Growing'}
                  </b>
                </div>
                <div>
                  <span className="cb-faint block">Distribution</span>
                  <b className="text-sm font-bold">150+ DSPs</b>
                </div>
              </div>
              <Link
                href={`/artists/${topArtist.slug}`}
                prefetch={false}
                className="cb-btn cb-btn-ink cb-btn-sm"
              >
                <span>Open Profile</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </article>

        {/* Secondary Roster Timeline / Quick Index */}
        <div className="cb-pane flex flex-col justify-between p-5 lg:col-span-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              <Users className="h-4 w-4 text-[var(--cb-primary)]" aria-hidden="true" />
              <span>Trending on the Roster</span>
            </h3>
            <span className="cb-faint text-xs">Direct profiles</span>
          </div>
          <ul className="divide-y divide-[var(--cb-line)]">
            {rest.map((artist, idx) => (
              <li key={artist._id || artist.slug || idx}>
                <Link
                  href={`/artists/${artist.slug}`}
                  prefetch={false}
                  className="cb-row flex items-center gap-3 py-3 first:pt-1 last:pb-1 transition-colors"
                >
                  <span className="cb-faint w-5 text-xs font-semibold tabular-nums">
                    0{idx + 2}
                  </span>
                  <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-xl bg-[var(--cb-well)]">
                    <Image
                      src={artist.image || '/images/placeholder-artist.jpg'}
                      alt={artist.name}
                      fill
                      sizes="40px"
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{artist.name}</p>
                    <p className="cb-faint truncate text-xs capitalize">
                      {artist.spotifyData?.genres?.[0] || 'Independent Artist'}
                    </p>
                  </div>
                  <span className="rounded-full bg-[var(--cb-well)] px-2.5 py-1 text-[11px] font-semibold tabular-nums cb-muted">
                    {Number(artist.spotifyData?.followers) > 0
                      ? `${formatCompactNumber(artist.spotifyData.followers)} flw`
                      : 'Profile'}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

const FAQ_ITEMS = [
  {
    q: 'How fast does my music go live on Spotify and Apple Music?',
    a: 'Most submissions pass quality check within 24 hours and go live across major DSPs in 2–3 business days. We recommend setting a release date 7–14 days ahead if you want to pitch to editorial playlists.',
  },
  {
    q: 'How much royalty share do artists keep?',
    a: 'Soul Distribution plans scale with your career: Basic (₹99/yr) delivers unlimited releases for emerging artists, Pro (₹599/yr) gives 50% royalties, and Premium (₹1,199/yr) lets you keep 100% of net streaming royalties.',
  },
  {
    q: 'Do you provide ISRC, UPC codes, and Instagram Audio linking?',
    a: 'Yes. Every approved single, EP, or album receives official ISRC and UPC codes, custom release dates, Content ID eligibility, and Instagram Audio / Reels page linking at no extra hidden cost.',
  },
  {
    q: 'Can I migrate existing releases from another distributor?',
    a: 'Yes — simply supply your existing ISRC and UPC codes along with the original audio master and artwork so your catalog transfers cleanly while preserving stream counts and playlist placements.',
  },
  {
    q: 'How do artists view their detailed royalty and revenue statements?',
    a: 'We share private direct revenue statement links individually with each signed artist after monthly store reports settle, keeping payout numbers confidential and never exposed in public site navigation.',
  },
];

export function DistributionFaqSection() {
  const [openIdx, setOpenIdx] = useState(0);
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="space-y-4 lg:col-span-5">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--cb-well)] px-3 py-1 text-xs font-semibold cb-muted">
          <Headphones className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Support &amp; FAQ</span>
        </span>
        <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Common Questions from Artists
        </h2>
        <p className="cb-muted text-sm leading-relaxed sm:text-base">
          Straightforward answers on delivery timelines, royalty splits, YouTube OAC, catalog migration, and private payout statements.
        </p>
        <div className="pt-2">
          <Link href="/contact" prefetch={false} className="cb-btn cb-btn-sm">
            <span>Ask Our Team</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>

      <div className="space-y-2.5 lg:col-span-7">
        {FAQ_ITEMS.map((item, idx) => (
          <CorbelAccordion
            key={item.q}
            title={item.q}
            open={openIdx === idx}
            onToggle={() => setOpenIdx((prev) => (prev === idx ? -1 : idx))}
          >
            <p className="cb-muted text-sm leading-relaxed">{item.a}</p>
          </CorbelAccordion>
        ))}
      </div>
    </div>
  );
}
