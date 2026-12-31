const { PHASE_DEVELOPMENT_SERVER } = require('next/constants');

/** @type {(phase: string) => import('next').NextConfig} */
module.exports = (phase) => {
  const isDev = phase === PHASE_DEVELOPMENT_SERVER;

  /** @type {import('next').NextConfig} */
  const nextConfig = {
    distDir: isDev ? '.next-dev' : '.next',
    trailingSlash: false,
  images: {
    formats: ['image/webp'],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'i.scdn.co',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '**.spotifycdn.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'placehold.co',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '**.dzcdn.net',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '**.mzstatic.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'i.ytimg.com',
        port: '',
        pathname: '/**',
      },
    ],
  },
  // Enhanced performance optimizations
  poweredByHeader: false, // Remove X-Powered-By header
  compress: true, // Enable gzip compression
  reactStrictMode: true, // Enable React strict mode
  ...(isDev
    ? {}
    : {
        output: 'standalone', // Optimized standalone output
        compiler: {
          removeConsole: { exclude: ['error', 'warn'] },
        },
      }),
  
  // Script optimization strategies
  eslint: {
    ignoreDuringBuilds: true, // Skip ESLint during production builds for speed
  },
  typescript: {
    ignoreBuildErrors: true, // Skip TypeScript errors during production builds
  },
  
  // Moved from experimental to root level as per Next.js warnings
  outputFileTracingExcludes: {
    '*': [
      'node_modules/@swc/core-linux-x64-gnu',
      'node_modules/@swc/core-linux-x64-musl',
      'node_modules/@esbuild/darwin-x64',
    ],
  },
  
  experimental: {
    optimizeCss: !isDev,
    serverActions: {
      allowedOrigins: ['souldistribution.in'],
    },
    optimizePackageImports: ['react-icons', 'lucide-react', '@radix-ui/react-icons'],
    optimizeServerReact: true,
  },
  async redirects() {
    return [
      {
        source: '/:path*',
        has: [
          {
            type: 'host',
            value: 'www.souldistribution.in',
          },
        ],
        destination: 'https://souldistribution.in/:path*',
        permanent: true,
      },
      {
        source: '/pricing',
        destination: '/services',
        permanent: true,
      },
    ];
  },
  async headers() {
    const securityHeaders = [
      ...(isDev
        ? []
        : [
            {
              key: 'Strict-Transport-Security',
              value: 'max-age=63072000; includeSubDomains; preload',
            },
            {
              key: 'Cross-Origin-Opener-Policy',
              value: 'same-origin-allow-popups',
            },
          ]),
      {
        key: 'X-Frame-Options',
        value: 'SAMEORIGIN',
      },
      {
        key: 'X-Content-Type-Options',
        value: 'nosniff',
      },
      {
        key: 'Referrer-Policy',
        value: 'strict-origin-when-cross-origin',
      },
      {
        key: 'Permissions-Policy',
        value: 'camera=(), microphone=(), geolocation=()',
      },
      {
        key: 'Content-Security-Policy-Report-Only',
        value: [
          "default-src 'self'",
          "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com https://www.google-analytics.com https://checkout.razorpay.com https://js.stripe.com",
          "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
          "font-src 'self' https://fonts.gstatic.com data:",
          "img-src 'self' data: blob: https://i.scdn.co https://*.spotifycdn.com https://i.ytimg.com https://*.dzcdn.net https://*.mzstatic.com https://placehold.co https://www.google-analytics.com",
          "frame-src 'self' https://open.spotify.com https://www.youtube.com https://www.youtube-nocookie.com https://checkout.razorpay.com https://js.stripe.com",
          "connect-src 'self' https://api.spotify.com https://accounts.spotify.com https://www.google-analytics.com https://analytics.google.com https://*.google-analytics.com https://lumberjack-cx.razorpay.com https://api.razorpay.com https://api.stripe.com",
          "media-src 'self' https://*.dzcdn.net https://*.mzstatic.com https://p.scdn.co",
          "object-src 'none'",
          "base-uri 'self'",
          "form-action 'self' https://api.razorpay.com https://checkout.stripe.com",
          "frame-ancestors 'self'",
        ].join('; '),
      },
    ];

    const noIndexHeaders = [
      {
        key: 'X-Robots-Tag',
        value: 'noindex, nofollow',
      },
      {
        key: 'Cache-Control',
        value: 'no-store, no-cache, must-revalidate, private',
      },
    ];

    return [
      {
        source: '/:path*',
        headers: securityHeaders,
      },
      {
        source: '/admin',
        headers: noIndexHeaders,
      },
      {
        source: '/admin/:path*',
        headers: noIndexHeaders,
      },
      {
        source: '/login',
        headers: noIndexHeaders,
      },
      {
        source: '/unauthorized',
        headers: noIndexHeaders,
      },
      {
        source: '/analytics/revenue',
        headers: noIndexHeaders,
      },
      {
        source: '/analytics/revenue/:path*',
        headers: noIndexHeaders,
      },
      {
        source: '/api/admin/:path*',
        headers: [
          {
            key: 'X-Robots-Tag',
            value: 'noindex, nofollow',
          },
        ],
      },
      {
        source: '/images/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        source: '/favicon.ico',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=86400',
          },
        ],
      },
    ];
  },
  // Caching strategies
  staticPageGenerationTimeout: 120, // Increase timeout for complex static pages (in seconds)
  };

  return nextConfig;
};
