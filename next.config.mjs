/** @type {import('next').NextConfig} */
const nextConfig = {
  outputFileTracingExcludes: { "/**": ["./mobile/**"] },
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: false,
  },
  images: {
    unoptimized: true,
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [{ key: "X-Content-Type-Options", value: "nosniff" }],
      },
      {
        source: "/booking/:path*",
        headers: [{ key: "Referrer-Policy", value: "no-referrer" }],
      },
      {
        source: "/admin/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'" },
          { key: "Referrer-Policy", value: "no-referrer" },
        ],
      },
    ]
  },
  async redirects() {
    return [
      // Fix common misspelling of /accommodation
      {
        source: "/accomodation",
        destination: "/accommodation",
        permanent: true,
      },
      {
        source: "/accomodation/:path*",
        destination: "/accommodation/:path*",
        permanent: true,
      },
      // Redirect old subdomain paths that Google might have cached
      // (myfrix.tobixfuoye.com.ng is now just tobixfuoye.com.ng)
      // Note: Subdomain redirects are handled at DNS/Vercel level, not here

      // Redirect old/variant course URLs Google may have crawled
      {
        source: "/courses/meta-facebook-ads-mastery",
        destination: "/courses/meta-facebook-ads",
        permanent: true,
      },
      {
        source: "/courses/react-nextjs-advanced",
        destination: "/courses/react-nextjs-bootcamp",
        permanent: true,
      },
      {
        source: "/courses/web-development-bootcamp",
        destination: "/courses/web-development-fundamentals",
        permanent: true,
      },
    ]
  },
  // Force trailing slash consistency for SEO
  trailingSlash: false,
  webpack(config) {
    if (process.env.UNIBIX_COMPACT_BUILD === "1") config.cache = false
    return config
  },
}

export default nextConfig
