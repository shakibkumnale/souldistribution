/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    domains: ['i.scdn.co', 'image-cdn-ak.spotifycdn.com', 'placehold.co', 'cdn-images.dzcdn.net', 'e-cdns-images.dzcdn.net', 'is1-ssl.mzstatic.com'],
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
    ],
  },
  // Enhanced performance optimizations
  poweredByHeader: false, // Remove X-Powered-By header
  compress: true, // Enable gzip compression
  reactStrictMode: true, // Enable React strict mode
  output: 'standalone', // Optimized standalone output
  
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
    // Removed optimizeCss as it requires critters to be installed server-side
    // optimizeCss: true, 
  serverActions: {
      allowedOrigins: ['souldistribution.in'], // Change .com to .in here
    },
    optimizePackageImports: ['react-icons', 'lucide-react', '@radix-ui/react-icons'],
    optimizeServerReact: true,
  },
  // Caching strategies
  staticPageGenerationTimeout: 120, // Increase timeout for complex static pages (in seconds)
  // Environment variables
 
}

module.exports = nextConfig
