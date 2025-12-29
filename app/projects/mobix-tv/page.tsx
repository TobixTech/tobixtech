import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Play, Zap, Globe } from "lucide-react"

export const metadata: Metadata = {
  title: "moBix TV - Streaming Platform by Tobix Tech | Ikeh Dominion",
  description:
    "moBix TV is a modern movie and series streaming platform developed by Tobix Tech. Discover how Ikeh Dominion and the Tobix Tech team built a powerful streaming solution with cutting-edge technology.",
  keywords: ["moBix TV", "streaming platform", "movie platform", "Tobix Tech", "Ikeh Dominion", "video streaming"],
  authors: [{ name: "Ikeh Dominion", url: "https://tobixtech.name.ng" }],
  openGraph: {
    title: "moBix TV - Modern Streaming Platform",
    description:
      "Explore moBix TV, a cutting-edge streaming platform built by Tobix Tech. Experience quality entertainment powered by innovative technology.",
    url: "https://tobixtech.name.ng/projects/mobix-tv",
    siteName: "Tobix Tech",
    images: [
      {
        url: "https://tobixtech.publit.io/file/1763334604246.jpg",
        width: 1200,
        height: 630,
        alt: "moBix TV - Streaming Platform",
      },
    ],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "moBix TV - Modern Streaming Platform by Tobix Tech",
    description:
      "Discover moBix TV, a streaming platform built with cutting-edge technology by Tobix Tech and Ikeh Dominion.",
    images: ["https://tobixtech.publit.io/file/1763334604246.jpg"],
  },
  robots: {
    index: true,
    follow: true,
  },
}

export default function MoBixTVPage() {
  return (
    <div className="min-h-screen py-16 px-4 md:px-12 lg:px-24">
      <div className="max-w-6xl mx-auto">
        {/* Breadcrumb */}
        <div className="mb-8 flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
          <Link href="/projects" className="hover:text-blue-500">
            Projects
          </Link>
          <span>/</span>
          <span className="text-foreground font-medium">moBix TV</span>
        </div>

        {/* Header */}
        <div className="mb-12">
          <Badge className="mb-4 bg-blue-500">Streaming Platform</Badge>
          <h1 className="text-5xl md:text-6xl font-bold mb-6 text-balance">
            moBix <span className="text-blue-500">TV</span>
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-300 max-w-3xl text-balance">
            A modern movie and series streaming platform developed by{" "}
            <span className="font-semibold text-foreground">Tobix Tech</span>, the technology team behind innovative
            digital solutions led by <span className="font-semibold text-foreground">Ikeh Dominion</span>.
          </p>
        </div>

        {/* Main Image */}
        <div className="mb-12 rounded-xl overflow-hidden shadow-xl">
          <div className="relative h-96 md:h-96">
            <Image
              src="https://tobixtech.publit.io/file/1763334604246.jpg"
              alt="moBix TV - Modern Streaming Platform Interface"
              fill
              className="object-cover"
              priority
            />
          </div>
        </div>

        {/* Project Overview */}
        <section className="mb-16">
          <h2 className="text-3xl font-bold mb-6">Project Overview</h2>
          <div className="grid md:grid-cols-2 gap-8">
            <Card className="border border-gray-200 dark:border-gray-700">
              <CardContent className="pt-6">
                <h3 className="text-xl font-bold mb-3 flex items-center gap-2">
                  <Play className="h-5 w-5 text-blue-500" />
                  What is moBix TV?
                </h3>
                <p className="text-gray-600 dark:text-gray-300">
                  moBix TV is a comprehensive streaming platform designed for users to discover, watch, and enjoy a
                  curated collection of movies and television series. Built with modern web technologies, the platform
                  offers a seamless viewing experience across all devices.
                </p>
              </CardContent>
            </Card>

            <Card className="border border-gray-200 dark:border-gray-700">
              <CardContent className="pt-6">
                <h3 className="text-xl font-bold mb-3 flex items-center gap-2">
                  <Zap className="h-5 w-5 text-blue-500" />
                  Technology & Innovation
                </h3>
                <p className="text-gray-600 dark:text-gray-300">
                  Developed by Tobix Tech, moBix TV leverages cutting-edge streaming technology, responsive design, and
                  user-centric features. The platform is engineered to scale efficiently and provide high-quality
                  entertainment delivery.
                </p>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Key Features */}
        <section className="mb-16">
          <h2 className="text-3xl font-bold mb-6">Key Features</h2>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                title: "Vast Content Library",
                description: "Explore a diverse collection of movies and series across multiple genres.",
              },
              {
                title: "Responsive Design",
                description: "Optimized for desktop, tablet, and mobile devices for on-the-go entertainment.",
              },
              {
                title: "Modern Interface",
                description: "Intuitive user interface built with modern UI/UX principles for easy navigation.",
              },
              {
                title: "Quality Streaming",
                description: "High-quality video playback with adaptive bitrate technology.",
              },
              {
                title: "User Personalization",
                description: "Personalized recommendations and watchlist features for better user engagement.",
              },
              {
                title: "Performance Optimized",
                description: "Built on scalable infrastructure for reliable and fast content delivery.",
              },
            ].map((feature, index) => (
              <Card key={index} className="border border-gray-200 dark:border-gray-700">
                <CardContent className="pt-6">
                  <h3 className="font-bold mb-2">{feature.title}</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-300">{feature.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* Development & Team */}
        <section className="mb-16 bg-blue-50 dark:bg-slate-800 rounded-2xl p-8">
          <h2 className="text-3xl font-bold mb-6">Development & Team</h2>
          <div className="space-y-4 text-gray-700 dark:text-gray-300">
            <p>
              <span className="font-semibold text-foreground">Tobix Tech</span> is the development team responsible for
              building and maintaining moBix TV. Founded and led by <span className="font-semibold">Ikeh Dominion</span>
              , Tobix Tech specializes in creating innovative digital solutions that combine technology with user
              experience.
            </p>
            <p>
              The moBix TV platform showcases Tobix Tech's expertise in full-stack development, modern architecture
              patterns, and scalable streaming solutions. The team's commitment to quality and innovation has resulted
              in a platform that meets contemporary entertainment needs.
            </p>
          </div>
        </section>

        {/* Technology Stack */}
        <section className="mb-16">
          <h2 className="text-3xl font-bold mb-6">Technology Stack</h2>
          <div className="grid md:grid-cols-2 gap-8">
            <div>
              <h3 className="text-lg font-bold mb-4">Frontend Technologies</h3>
              <ul className="space-y-2">
                {["React", "Next.js", "TypeScript", "Tailwind CSS", "Responsive Design"].map((tech, index) => (
                  <li key={index} className="flex items-center gap-2 text-gray-600 dark:text-gray-300">
                    <span className="h-2 w-2 bg-blue-500 rounded-full"></span>
                    {tech}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="text-lg font-bold mb-4">Backend & Infrastructure</h3>
              <ul className="space-y-2">
                {[
                  "Video Streaming API",
                  "Content Management System",
                  "User Authentication",
                  "Database Optimization",
                  "CDN Integration",
                ].map((tech, index) => (
                  <li key={index} className="flex items-center gap-2 text-gray-600 dark:text-gray-300">
                    <span className="h-2 w-2 bg-blue-500 rounded-full"></span>
                    {tech}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Call to Action */}
        <section className="text-center mb-16">
          <h2 className="text-3xl font-bold mb-4">Experience moBix TV</h2>
          <p className="text-lg text-gray-600 dark:text-gray-300 mb-8 max-w-2xl mx-auto">
            Visit moBix TV today and discover quality entertainment. Experience the platform built by Tobix Tech to
            showcase innovation in streaming technology.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button asChild size="lg" className="bg-blue-500 hover:bg-blue-600">
              <Link href="https://mobixtv.online" target="_blank" rel="noopener noreferrer">
                <Globe className="h-5 w-5 mr-2" />
                Visit moBix TV
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/contact">Work with Tobix Tech</Link>
            </Button>
          </div>
        </section>

        {/* Related Projects CTA */}
        <section className="text-center bg-slate-100 dark:bg-slate-800 rounded-2xl p-8">
          <h2 className="text-2xl font-bold mb-4">Explore More Projects</h2>
          <p className="text-gray-600 dark:text-gray-300 mb-6">
            Discover other innovative projects from Tobix Tech and learn more about our development capabilities.
          </p>
          <Button asChild variant="default">
            <Link href="/projects">View All Projects</Link>
          </Button>
        </section>
      </div>
    </div>
  )
}
