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
      // Fix the misspelled URL that Google has indexed as a 404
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
    ]
  },
}

export default nextConfig
