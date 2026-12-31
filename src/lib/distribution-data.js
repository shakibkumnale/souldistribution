/**
 * Centralized competitive, pricing, and policy configuration for Soul Distribution
 * comparison pages, guides, and the standalone royalty calculator.
 *
 * IMPORTANT:
 * - Competitor pricing/terms reflect publicly indexed sources as of December 2026.
 * - Any policy marked `internalOnly: true` is kept out of public comparison cards/rows.
 * - Any unconfirmed policy uses `status: 'PENDING_CONFIRMATION'`.
 */

export const SITE_URL = 'https://souldistribution.in';
export const PRICING_VERIFIED_DATE = 'December 2026';
export const PRICING_VERIFIED_ISO = '2026-12-31';
export const ILLUSTRATIVE_USD_TO_INR = 84;
export const NEXT_PRICING_REVIEW = 'March 2027';

export const AFFILIATION_DISCLOSURE =
  'Disclosure: Soul Distribution (souldistribution.in) publishes and maintains this page. Competitor pricing and policies are summarized from publicly available sources as of December 2026 for fair comparison. Confirm current fees on each provider’s official site before purchasing.';

export const SOUL_POLICIES = {
  socialUgcSplit: {
    id: 'socialUgcSplit',
    title: 'Social / UGC & Content ID Split',
    status: 'CONFIRMED',
    internalOnly: false,
    shortValue: 'No extra cut (same % as plan)',
    description:
      'No separate cut on Instagram Reels, TikTok, Facebook Audio, or YouTube Content ID — artists keep the same royalty share as their plan (0% Basic / 50% Pro / 100% Premium).',
  },
  payoutThreshold: {
    id: 'payoutThreshold',
    title: 'Minimum Payout Threshold',
    status: 'CONFIRMED',
    internalOnly: false,
    shortValue: 'No minimum (paid monthly)',
    description:
      'No minimum balance required to withdraw royalties; payouts are processed monthly.',
  },
  payoutMethods: {
    id: 'payoutMethods',
    title: 'Payout Methods (UPI / Bank Transfer)',
    status: 'CONFIRMED',
    internalOnly: false,
    shortValue: 'UPI & bank transfer',
    description:
      'Royalties are paid via UPI or direct bank transfer.',
  },
  gstAndTds: {
    id: 'gstAndTds',
    title: 'GST & TDS Treatment',
    status: 'CONFIRMED',
    internalOnly: false,
    shortValue: 'GST & TDS apply',
    description:
      'GST and TDS treatment applies as required. Confirm exact invoice breakdown before payment or withdrawal.',
  },
  crbtJioTunes: {
    id: 'crbtJioTunes',
    title: 'Caller Tunes / CRBT (JioTunes)',
    status: 'CONFIRMED',
    supported: false,
    internalOnly: true,
    shortValue: 'Not offered (internal)',
    description:
      'Native caller-tune / CRBT delivery (e.g., JioTunes or Airtel Hello Tunes) is not provided. Kept internal and omitted from public displays.',
  },
  lapsedPlanPolicy: {
    id: 'lapsedPlanPolicy',
    title: 'Released Track Availability',
    status: 'CONFIRMED',
    internalOnly: false,
    shortValue: 'Stays live forever (no annual fee)',
    description:
      'Released tracks stay live permanently with no ongoing annual renewal fee required to keep them online.',
  },
};

export const PENDING_POLICY_LIST = Object.values(SOUL_POLICIES).filter(
  (policy) => policy.status === 'PENDING_CONFIRMATION' && !policy.internalOnly
);

export const PUBLIC_CONFIRMED_POLICIES = Object.values(SOUL_POLICIES).filter(
  (policy) => policy.status === 'CONFIRMED' && !policy.internalOnly
);

export const SOUL_PLANS = [
  {
    id: 'basic',
    name: 'Basic Plan',
    priceInr: 99,
    periodLabel: 'per year',
    royaltyPct: 0,
    releases: 'Unlimited Releases (1 Year)',
    turnaround: 'Approval in ~24h · Live in 2–5 business days',
    highlights: [
      '150+ Indian & International Stores',
      'Custom Release Date & Spotify Verification Support',
      'Content ID & Playlist Pitching Support',
      'Instagram Audio Page Linking',
      '0% streaming royalties retained by artist',
    ],
  },
  {
    id: 'pro',
    name: 'Pro Plan',
    priceInr: 599,
    periodLabel: 'per year',
    royaltyPct: 50,
    releases: 'Unlimited Releases (1 Year)',
    turnaround: 'Approval in ~24h · Live in 2–5 business days',
    highlights: [
      '50% net streaming royalties',
      '150+ Indian & International Stores',
      'Custom Release Date & Spotify Verification Support',
      'Content ID & Playlist Pitching Support',
      'Instagram Audio Page Linking',
    ],
  },
  {
    id: 'premium',
    name: 'Premium Plan',
    priceInr: 1199,
    periodLabel: 'per year',
    royaltyPct: 100,
    releases: 'Unlimited Releases (1 Year)',
    turnaround: 'Approval in ~24h · Live in 2–5 business days',
    highlights: [
      '100% net streaming royalties',
      '150+ Indian & International Stores',
      'Custom Release Date & Spotify Verification Support',
      'Content ID & Playlist Pitching Support',
      'Instagram Audio Page Linking',
    ],
  },
  {
    id: 'youtube-oac',
    name: 'YouTube OAC Plan',
    priceInr: 499,
    periodLabel: 'one-time',
    royaltyPct: 100,
    releases: '1 Release Included',
    turnaround: 'Depends on YouTube eligibility & review',
    highlights: [
      'YouTube Official Artist Channel (OAC) verification support',
      '100% Royalties (Limited Time, per /services)',
      'Official Music tag & merged Topic channel',
      'Access to YouTube Analytics for Artists',
    ],
  },
];

export const COMPETITORS = {
  soul: {
    id: 'soul',
    name: 'Soul Distribution',
    shortName: 'Soul',
    isSelf: true,
    officialUrl: 'https://souldistribution.in/services',
    lastVerified: PRICING_VERIFIED_DATE,
    pricingModel: 'Annual INR subscription + one-time OAC',
    entryPrice: '₹99/yr (Basic, 0% royalties)',
    fullRoyaltyPrice: '₹1,199/yr (Premium, 100%)',
    royaltyKeep: '0% / 50% / 100% (by tier)',
    socialUgcCut: 'No extra cut (same % as plan: 0% / 50% / 100%)',
    socialUgcStatus: null,
    lapsedPolicy: 'Stays live forever (no annual renewal fee)',
    lapsedPolicyStatus: null,
    indianBilling: 'Native INR · 150+ stores incl. Indian DSPs',
    payoutInfo: 'No minimum payout · monthly via UPI & bank transfer',
    payoutStatus: null,
    crbt: 'Not offered',
    crbtStatus: null,
    youtubeOac: '₹499 one-time (incl. 1 release)',
    turnaround: '~24h approval; live in 2–5 business days',
    calculator: 'Yes (built-in INR/USD)',
    bestFor: 'Indian indie artists wanting the lowest flat INR entry or 100%-royalty annual tier with direct support.',
    strengths: [
      'Lowest published flat INR 100%-royalty annual plan (₹1,199/yr) with no extra social/Content ID cut',
      'No minimum payout threshold — monthly withdrawals via UPI & bank transfer',
      'Released tracks stay live forever without an ongoing annual fee to keep them online',
      '₹99/yr starter option, ₹499 one-time YouTube OAC (incl. 1 release), and interactive INR/USD calculator',
    ],
    watchouts: [
      'Basic (₹99/yr) pays 0% royalties; artists earning streams should upgrade to Pro or Premium',
      'GST & TDS treatment applies as required; confirm exact invoice breakdown before payment',
      'No built-in royalty advance financing program like TuneCore Direct Advance',
    ],
  },
  'tunecore-india': {
    id: 'tunecore-india',
    name: 'TuneCore India',
    shortName: 'TuneCore IN',
    isSelf: false,
    officialUrl: 'https://www.tunecore.co.in',
    lastVerified: PRICING_VERIFIED_DATE,
    pricingModel: 'Annual INR subscription (+ GST)',
    entryPrice: '₹1,599 + GST/yr (Rising/Core)',
    fullRoyaltyPrice: '₹1,599–₹4,499 + GST/yr',
    royaltyKeep: '100% DSP royalties',
    socialUgcCut: '20% fee on TikTok/IG/FB/YouTube',
    lapsedPolicy: 'Taken down after ~42-day grace period',
    indianBilling: 'Native INR + JioSaavn, Gaana, Wynk',
    payoutInfo: 'Local INR options (verify current threshold)',
    crbt: 'Not bundled',
    youtubeOac: 'Included on plans',
    turnaround: '~1–2 business days',
    calculator: 'No',
    bestFor: 'Established artists wanting enterprise reporting, daily trend data, and access to Direct Advance funding.',
    strengths: [
      'Native INR pricing with broad Indian DSP coverage (JioSaavn, Gaana, Wynk)',
      'Direct Advance (via RoyFi) financing option for qualifying catalogs',
      'Mature global brand with daily trend reports and structured support tiers',
    ],
    watchouts: [
      'Starts at ₹1,599 + GST/yr (higher upfront cost than Soul Premium ₹1,199/yr)',
      'Charges a 20% fee on TikTok, Instagram, Facebook, and YouTube monetization',
      'Catalog faces takedown after roughly a 42-day grace period if annual plan lapses',
    ],
  },
  distrokid: {
    id: 'distrokid',
    name: 'DistroKid',
    shortName: 'DistroKid',
    isSelf: false,
    officialUrl: 'https://distrokid.com',
    lastVerified: PRICING_VERIFIED_DATE,
    pricingModel: 'Annual USD subscription + optional add-ons',
    entryPrice: '$24.99/yr (Musician, 1 artist)',
    fullRoyaltyPrice: '$24.99–$89.99+/yr (+ add-ons)',
    royaltyKeep: '100% DSP royalties',
    socialUgcCut: '$4.95/single/yr add-on + 20% cut',
    lapsedPolicy: 'Taken down unless Leave a Legacy ($29/$49)',
    indianBilling: 'USD billing (bank forex fees may apply)',
    payoutInfo: 'USD payouts via third-party rails (forex fees)',
    crbt: 'No',
    youtubeOac: 'Special Access tool',
    turnaround: 'Fast (typically days)',
    calculator: 'No',
    bestFor: 'High-volume artists, producers, or labels releasing frequently across 2–100 artist names who value speed and HyperFollow.',
    strengths: [
      'Industry-benchmark upload speed and automated royalty Splits',
      'HyperFollow pre-save marketing pages included',
      'Scales smoothly to 2–100 artist slots on Musician Plus and Ultimate plans',
    ],
    watchouts: [
      'USD billing exposes Indian artists to exchange-rate swings and card/payout forex charges',
      'YouTube Content ID costs extra ($4.95/single/yr or $14.95/album/yr) plus a 20% cut',
      'Tracks are removed if subscription cancels unless Leave a Legacy ($29 single / $49 album) is paid',
    ],
  },
  routenote: {
    id: 'routenote',
    name: 'RouteNote',
    shortName: 'RouteNote',
    isSelf: false,
    officialUrl: 'https://www.routenote.com',
    lastVerified: PRICING_VERIFIED_DATE,
    pricingModel: 'Free (rev-share) OR per-release USD + renewal',
    entryPrice: '$0 (Free tier, 85% kept)',
    fullRoyaltyPrice: '$10 single / $20 EP / $30 album + $9.99/yr',
    royaltyKeep: '85% (Free) or 100% (Premium)',
    socialUgcCut: 'Included on both tiers (85% Free / 100% Paid)',
    lapsedPolicy: 'Free stays live; paid reverts per terms',
    indianBilling: 'USD billing ($50 min payout)',
    payoutInfo: '$50 minimum payout threshold (USD)',
    crbt: 'No',
    youtubeOac: 'Supported via request',
    turnaround: '~2–4 weeks moderation',
    calculator: 'No',
    bestFor: 'Beginners wanting $0 upfront cost and built-in Content ID + PUSH.fm tools who do not mind slower moderation.',
    strengths: [
      'Genuine $0 upfront free tier retaining 85% of royalties',
      'Content ID and PUSH.fm smartlink tools included across tiers',
      'No subscription required to keep Free-tier releases online',
    ],
    watchouts: [
      'Moderation queue typically takes 2–4 weeks (21–25 working days)',
      '$50 minimum payout threshold in USD can delay smaller independent withdrawals',
      'Per-release Premium fees plus $9.99/yr renewal grow expensive for active catalogs',
    ],
  },
  madverse: {
    id: 'madverse',
    name: 'Madverse Music',
    shortName: 'Madverse',
    isSelf: false,
    officialUrl: 'https://madverse.co',
    lastVerified: PRICING_VERIFIED_DATE,
    pricingModel: 'Promo monthly / annual INR subscription',
    entryPrice: '~₹99 promo 1st mo / ₹299 mo / ~₹1,499/yr',
    fullRoyaltyPrice: '~₹1,499–₹3,999/yr (Professional)',
    royaltyKeep: 'Up to 100% (select tiers)',
    socialUgcCut: 'Often ~20% UGC cut on select tiers',
    lapsedPolicy: 'Legacy tracks may drop to 50% share if lapsed',
    indianBilling: 'INR billing · local bank payout',
    payoutInfo: 'Local bank payout (~₹2,000 minimum)',
    crbt: 'Generally no native CRBT',
    youtubeOac: 'Supported',
    turnaround: 'Standard days',
    calculator: 'No',
    bestFor: 'Indian indie/hip-hop artists interested in bundled creative extras like AI cover art, smartlinks, and sync pitching.',
    strengths: [
      'Strong Indian independent & hip-hop artist community positioning',
      'Bundled creative tools such as smartlinks, AI cover art, and sync pitching',
      'Local INR billing and bank payout support',
    ],
    watchouts: [
      'Standard annual plans (~₹1,499–₹3,999/yr) cost more than Soul Premium (₹1,199/yr)',
      'Promotional ₹99 first-month rate renews at higher monthly/annual pricing',
      'High local minimum payout threshold (~₹2,000) and potential 50% share drop if lapsed',
    ],
  },
  cdbaby: {
    id: 'cdbaby',
    name: 'CD Baby',
    shortName: 'CD Baby',
    isSelf: false,
    officialUrl: 'https://cdbaby.com',
    lastVerified: PRICING_VERIFIED_DATE,
    pricingModel: 'One-time USD fee per release',
    entryPrice: '$9.99 single / $14.99 album',
    fullRoyaltyPrice: 'N/A (91% kept / 9% permanent cut)',
    royaltyKeep: '91% (9% permanent commission)',
    socialUgcCut: 'CDB Boost $39.99 (30% social video)',
    lapsedPolicy: 'Stays live forever (no annual fee)',
    indianBilling: 'USD billing, global focus',
    payoutInfo: 'USD threshold payouts (global rails)',
    crbt: 'No',
    youtubeOac: 'Via support / add-ons',
    turnaround: 'Standard days',
    calculator: 'No',
    bestFor: 'Artists releasing an occasional single or album who want pay-once forever hosting with zero annual renewals.',
    strengths: [
      'True pay-once model — releases stay live indefinitely without annual renewals',
      'Established global catalog distributor with optional CDB Boost publishing administration',
      'Predictable 91% royalty retention on core DSP streaming',
    ],
    watchouts: [
      '9% permanent commission compounds significantly on high-streaming releases',
      'CDB Boost ($39.99/release) carries separate publishing cuts (15% MLC, 30% social video, up to 40% sync)',
      'Per-release USD pricing becomes pricier than flat annual INR plans if you drop often',
    ],
  },
};

export const COMPETITOR_ORDER = [
  'soul',
  'tunecore-india',
  'distrokid',
  'routenote',
  'madverse',
  'cdbaby',
];

export const ALL_COMPARISON_ROWS = [
  {
    id: 'pricingModel',
    label: 'Pricing Model',
    category: 'Pricing',
    getValue: (c) => ({ text: c.pricingModel }),
  },
  {
    id: 'entryPrice',
    label: 'Entry Price',
    category: 'Pricing',
    getValue: (c) => ({ text: c.entryPrice, highlight: c.id === 'soul' }),
  },
  {
    id: 'fullRoyaltyPrice',
    label: '100% Royalty Tier',
    category: 'Pricing',
    getValue: (c) => ({ text: c.fullRoyaltyPrice }),
  },
  {
    id: 'royaltyKeep',
    label: 'DSP Royalty Share',
    category: 'Royalties & Rights',
    getValue: (c) => ({ text: c.royaltyKeep }),
  },
  {
    id: 'socialUgcCut',
    label: 'Social / Content ID Cut',
    category: 'Royalties & Rights',
    getValue: (c) => ({
      text: c.socialUgcCut,
      status: c.socialUgcStatus || null,
    }),
  },
  {
    id: 'lapsedPolicy',
    label: 'Lapsed Plan / Live Status',
    category: 'Royalties & Rights',
    getValue: (c) => ({
      text: c.lapsedPolicy,
      status: c.lapsedPolicyStatus || null,
    }),
  },
  {
    id: 'indianBilling',
    label: 'Indian Stores & Billing',
    category: 'India & Payouts',
    getValue: (c) => ({ text: c.indianBilling }),
  },
  {
    id: 'payoutInfo',
    label: 'Payout Threshold / Rails',
    category: 'India & Payouts',
    getValue: (c) => ({
      text: c.payoutInfo,
      status: c.payoutStatus || null,
    }),
  },
  {
    id: 'youtubeOac',
    label: 'YouTube OAC',
    category: 'Royalties & Rights',
    getValue: (c) => ({ text: c.youtubeOac }),
  },
  {
    id: 'turnaround',
    label: 'Approval & Live Time',
    category: 'Pricing',
    getValue: (c) => ({ text: c.turnaround }),
  },
  {
    id: 'calculator',
    label: 'Built-in INR Calculator',
    category: 'India & Payouts',
    getValue: (c) => ({ text: c.calculator }),
  },
];

export const RESOURCE_LINKS = [
  {
    href: '/compare/best-music-distributors-india',
    title: '6 Best Music Distributors in India (2026)',
    shortTitle: 'Best Distributors India',
    category: 'Compare',
    description: 'Side-by-side matrix of Soul Distribution, TuneCore India, DistroKid, RouteNote, Madverse & CD Baby.',
  },
  {
    href: '/compare/tunecore-india-vs-soul-distribution',
    title: 'TuneCore India vs Soul Distribution',
    shortTitle: 'TuneCore vs Soul',
    category: 'Compare',
    description: 'INR plan pricing, GST impact, 20% social fee, and Direct Advance trade-offs.',
  },
  {
    href: '/compare/distrokid-vs-soul-distribution',
    title: 'DistroKid vs Soul Distribution',
    shortTitle: 'DistroKid vs Soul',
    category: 'Compare',
    description: 'True INR cost after USD conversion, Content ID add-ons, and Leave a Legacy fees.',
  },
  {
    href: '/compare/free-vs-paid-music-distribution-india',
    title: 'Free vs Paid Music Distribution India',
    shortTitle: 'Free vs Paid',
    category: 'Compare',
    description: 'Break-even math between RouteNote 85% free and flat INR annual plans.',
  },
  {
    href: '/compare/routenote-vs-soul-distribution',
    title: 'RouteNote vs Soul Distribution',
    shortTitle: 'RouteNote vs Soul',
    category: 'Compare',
    description: 'Free rev-share vs INR annual plans, moderation speed, and $50 payout threshold.',
  },
  {
    href: '/compare/madverse-vs-soul-distribution',
    title: 'Madverse vs Soul Distribution',
    shortTitle: 'Madverse vs Soul',
    category: 'Compare',
    description: 'Creator tools, promo pricing vs flat ₹1,199/yr, and payout differences.',
  },
  {
    href: '/calculator',
    title: 'Streaming Royalty Calculator (INR / USD)',
    shortTitle: 'Royalty Calculator',
    category: 'Tool',
    description: 'Estimate monthly & annual Spotify, Apple Music, YouTube & JioSaavn royalties in ₹ or $.',
  },
  {
    href: '/guides/upload-song-to-spotify-india',
    title: 'How to Upload a Song to Spotify in India',
    shortTitle: 'Upload to Spotify',
    category: 'Guide',
    description: 'Audio specs, 3000px artwork rules, editorial pitch timeline, and release checklist.',
  },
  {
    href: '/guides/youtube-official-artist-channel-india',
    title: 'YouTube Official Artist Channel (OAC) Guide',
    shortTitle: 'YouTube OAC Guide',
    category: 'Guide',
    description: 'Eligibility rules, Topic channel merge process, email template & ₹499 OAC plan.',
  },
  {
    href: '/guides/spotify-verification-india',
    title: 'Spotify Verification in India (2026)',
    shortTitle: 'Spotify Verification',
    category: 'Guide',
    description: 'Understand Spotify’s 2026 "Registered Artist" vs "Verified by Spotify" badge rules.',
  },
  {
    href: '/guides/isrc-upc-explained',
    title: 'ISRC & UPC Codes Explained for Indie Artists',
    shortTitle: 'ISRC & UPC Guide',
    category: 'Guide',
    description: 'How identifiers protect royalties and preserve streams when switching distributors.',
  },
];

export function getRelatedResources(currentHref, limit = 4) {
  const clean = String(currentHref || '').replace(/\/+$/, '');
  return RESOURCE_LINKS.filter((item) => item.href !== clean).slice(0, limit);
}

export function buildBreadcrumbJsonLd(items = []) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: item.url.startsWith('http') ? item.url : `${SITE_URL}${item.url === '/' ? '' : item.url}`,
    })),
  };
}
