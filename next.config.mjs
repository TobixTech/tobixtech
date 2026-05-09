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
      // (myfrix.tobixtech.name.ng is now just tobixtech.name.ng)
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
