import Link from 'next/link';
import Image from 'next/image';
import {
  MusicIcon,
  Award,
  Users,
  Headphones,
  TrendingUp,
  Instagram,
  Music,
  Mic,
  Video,
  BarChart4,
} from 'lucide-react';

export const dynamic = 'force-static';

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export const metadata = {
  title: 'About Soul Distribution — Built by Independent Artists',
  description:
    'Founded by independent artists in 2022, Soul Distribution delivers music to 150+ global platforms with transparent plans and direct artist support.',
  alternates: {
    canonical: 'https://souldistribution.in/about',
  },
};

const stats = [
  { icon: <MusicIcon className="h-6 w-6" aria-hidden="true" />, label: 'Tracks Distributed', value: '10,000+', tone: 'cb-sky' },
  { icon: <Users className="h-6 w-6" aria-hidden="true" />, label: 'Artists Served', value: '500+', tone: 'cb-mint' },
  { icon: <Headphones className="h-6 w-6" aria-hidden="true" />, label: 'Total Streams', value: '50M+', tone: 'cb-lemon' },
  { icon: <TrendingUp className="h-6 w-6" aria-hidden="true" />, label: 'Platforms', value: '150+', tone: 'cb-coral' },
];

const services = [
  {
    icon: <Music className="h-9 w-9 text-[var(--cb-primary)]" aria-hidden="true" />,
    title: 'Music Distribution',
    description: 'Get your music on all major streaming platforms globally with just a few clicks.',
  },
  {
    icon: <Mic className="h-9 w-9 text-[var(--cb-primary)]" aria-hidden="true" />,
    title: 'Mix-Mastering',
    description: 'Audio engineering services to make your tracks sound crisp and streaming-ready.',
  },
  {
    icon: <Video className="h-9 w-9 text-[var(--cb-primary)]" aria-hidden="true" />,
    title: 'Video Production',
    description: 'Music video production support from visual concept to final cut.',
  },
  {
    icon: <BarChart4 className="h-9 w-9 text-[var(--cb-primary)]" aria-hidden="true" />,
    title: 'Marketing & Analytics',
    description: 'Promotion and track-level analytics to grow your independent audience.',
  },
];

const team = [
  {
    name: 'Shakib',
    role: 'Distribution Head',
    bio: 'Handles rapping, recording, distribution, and marketing. Set up a home studio to support the team.',
    image: '/images/group/shakib.jpg',
    instagram: 'https://www.instagram.com/',
  },
  {
    name: 'Shaikh',
    role: 'Head of Production',
    bio: 'Rapper, video editor, beat producer, music mixer-master, and video director.',
    image: '/images/group/shaikh1.jpg',
    instagram: 'https://www.instagram.com/x__shaikh__02/',
  },
  {
    name: 'JD Soul',
    role: 'Core Artist',
    bio: 'One of the core musicians in the collective and a key driving force at Soul Distribution.',
    image: '/images/group/jd.jpg',
    instagram: 'https://www.instagram.com/jd_soul_02/',
  },
  {
    name: 'Aman Aiba',
    role: 'Artist',
    bio: 'Featured artist whose regional storytelling helped shape the Soul Distribution roster.',
    image: '/images/group/aman.png',
    instagram: 'https://www.instagram.com/_amaan.aiba_/',
  },
];

export default function AboutPage() {
  const aboutJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'AboutPage',
        name: 'About Soul Distribution',
        url: 'https://souldistribution.in/about',
        description:
          'Founded by independent artists Shakib, Shaikh, and JD Soul in 2022, Soul Distribution helps musicians release music globally across 150+ platforms.',
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://souldistribution.in' },
          { '@type': 'ListItem', position: 2, name: 'About', item: 'https://souldistribution.in/about' },
        ],
      },
    ],
  };

  return (
    <div className="px-4 py-6 sm:px-6 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(aboutJsonLd) }}
      />
      <div className="mx-auto max-w-7xl space-y-10">
        {/* Hero Section */}
        <section className="relative rounded-[24px] overflow-hidden cb-ocean min-h-[340px] flex items-center">
          <Image
            src="/images/group/soullogo.jpg"
            alt="Soul Distribution"
            fill
            sizes="100vw"
            className="object-cover opacity-30"
          />
          <div className="relative z-10 w-full py-16 px-6 sm:px-10 text-center">
            <span className="inline-flex rounded-full bg-white/15 px-3 py-1 text-xs font-semibold mb-4">
              Our Story
            </span>
            <h1 className="text-4xl md:text-5xl font-semibold tracking-tight mb-4">
              We Amplify Independent Voices
            </h1>
            <p className="text-lg md:text-xl max-w-3xl mx-auto mb-8 cb-muted">
              Soul Distribution isn&apos;t just a service — it&apos;s a movement built by artists to empower independent musicians.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link
                href="/services"
                prefetch={false}
                className="inline-flex h-11 items-center justify-center rounded-full bg-white px-7 text-sm font-semibold text-[#121212] hover:opacity-90"
              >
                Our Services
              </Link>
              <Link
                href="/contact"
                prefetch={false}
                className="inline-flex h-11 items-center justify-center rounded-full border border-white/30 px-7 text-sm font-semibold text-white hover:bg-white/10"
              >
                Join The Movement
              </Link>
            </div>
          </div>
        </section>

        {/* Stats Row */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map((stat, index) => (
            <div key={index} className={`cb-tile ${stat.tone} p-6`}>
              <div className="mb-3">{stat.icon}</div>
              <h2 className="text-3xl font-bold tracking-tight">{stat.value}</h2>
              <p className="text-xs font-semibold cb-muted mt-1">{stat.label}</p>
            </div>
          ))}
        </section>

        {/* Our Journey */}
        <section className="cb-pane p-6 sm:p-8 lg:p-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
            <div className="space-y-4">
              <span className="text-xs font-semibold uppercase tracking-wider cb-faint">
                Our Journey
              </span>
              <h2 className="text-3xl font-semibold tracking-tight">Built by independent artists</h2>
              <p className="text-base cb-muted leading-relaxed">
                <strong>Soul Distribution</strong> started as a passion project among school friends —{' '}
                <strong>Shakib, Shaikh, and JD Soul</strong> — united by a love for underground rap and hip-hop.
              </p>
              <p className="text-base cb-muted leading-relaxed">
                On <strong>January 1, 2022</strong>, we dropped our first track on the{' '}
                <em>3 in 1 Soul Rap</em> YouTube channel, discovering a mission bigger than a single release.
              </p>
              <p className="text-base cb-muted leading-relaxed">
                Recording, production, distribution, and marketing were tough barriers for newcomers. So we built a transparent home where artists focus on creation while we handle global delivery and analytics.
              </p>
            </div>
            <div className="relative h-80 lg:h-[26rem] w-full rounded-[20px] overflow-hidden shadow-md">
              <Image
                src="/images/group/team.jpg"
                alt="Soul Distribution Team"
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
            </div>
          </div>
        </section>

        {/* Team */}
        <section className="cb-pane p-6 sm:p-8 lg:p-10">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-semibold tracking-tight">The Soul Behind Distribution</h2>
            <p className="cb-muted mt-2 max-w-2xl mx-auto">
              Each member brings production, distribution, and artist experience together.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {team.map((member, index) => (
              <div
                key={index}
                className="rounded-[18px] overflow-hidden bg-[var(--cb-glass-2)] shadow-[inset_0_0_0_1px_var(--cb-line)] transition-transform duration-300 hover:-translate-y-1 flex flex-col"
              >
                <div className="relative h-64 w-full bg-[var(--cb-well)]">
                  <Image
                    src={member.image}
                    alt={member.name}
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    className="object-cover"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="text-xl font-bold">{member.name}</h3>
                    <p className="text-xs font-semibold uppercase tracking-wider cb-faint mt-0.5 mb-3">
                      {member.role}
                    </p>
                    <p className="text-sm cb-muted mb-4">{member.bio}</p>
                  </div>
                  {member.instagram ? (
                    <a
                      href={member.instagram}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center text-sm font-semibold hover:underline"
                    >
                      <Instagram className="h-4 w-4 mr-1.5" aria-hidden="true" />
                      Instagram
                    </a>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* What We Offer */}
        <section className="space-y-6">
          <div className="text-center">
            <h2 className="text-3xl font-semibold tracking-tight">What We Offer</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {services.map((service, index) => (
              <div key={index} className="cb-pane p-6 transition-transform duration-300 hover:-translate-y-1">
                <div className="mb-4">{service.icon}</div>
                <h3 className="text-lg font-bold mb-2">{service.title}</h3>
                <p className="text-sm cb-muted">{service.description}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Mission & Values */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="cb-pane p-6 sm:p-7">
            <Award className="h-10 w-10 text-[var(--cb-primary)] mb-4" aria-hidden="true" />
            <h3 className="text-xl font-bold mb-2">Artist-First Approach</h3>
            <p className="cb-muted text-sm leading-relaxed">
              Artists maintain full creative ownership and choose plans up to 100% net royalties.
            </p>
          </div>
          <div className="cb-pane p-6 sm:p-7">
            <Users className="h-10 w-10 text-[var(--cb-primary)] mb-4" aria-hidden="true" />
            <h3 className="text-xl font-bold mb-2">Community Building</h3>
            <p className="cb-muted text-sm leading-relaxed">
              A collaborative network connecting emerging rappers, singers, and producers across India.
            </p>
          </div>
          <div className="cb-pane p-6 sm:p-7">
            <TrendingUp className="h-10 w-10 text-[var(--cb-primary)] mb-4" aria-hidden="true" />
            <h3 className="text-xl font-bold mb-2">Transparency</h3>
            <p className="cb-muted text-sm leading-relaxed">
              Clear annual pricing, open revenue breakdowns, and store/country stream reporting.
            </p>
          </div>
        </section>

        {/* Final CTA */}
        <section className="cb-ocean p-8 sm:p-12 text-center">
          <h2 className="text-3xl sm:text-4xl font-semibold mb-4">Ready to amplify your music?</h2>
          <p className="text-lg cb-muted mb-7 max-w-2xl mx-auto">
            Join Soul Distribution and take your releases to listeners worldwide.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link
              href="/services"
              prefetch={false}
              className="inline-flex h-11 items-center justify-center rounded-full bg-white px-7 text-sm font-semibold text-[#121212] hover:opacity-90"
            >
              View Services
            </Link>
            <Link
              href="/contact"
              prefetch={false}
              className="inline-flex h-11 items-center justify-center rounded-full border border-white/30 px-7 text-sm font-semibold text-white hover:bg-white/10"
            >
              Contact Us
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
