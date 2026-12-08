/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  // This recovery branch is for the isolated Cloudflare smoke test only.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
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
}

export default nextConfig
