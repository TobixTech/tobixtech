import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Play, Zap, Globe, Star, Users } from "lucide-react"

export const metadata: Metadata = {
  title: "moBix TV - Streaming Platform Partnership by Tobix Tech | Ikeh Dominion",
  description:
    "moBix TV is a modern movie and series streaming platform developed by Tobix Tech. Discover our partnership and how we built a powerful streaming solution.",
  keywords: [
    "moBix TV",
    "streaming platform",
    "partnership",
    "Tobix Tech",
    "Ikeh Dominion",
    "video streaming",
    "moBix",
    "tobix",
    "tech",
    "dominion",
    "ikeh",
  ],
  authors: [{ name: "Ikeh Dominion", url: "https://tobixtech.name.ng" }],
  openGraph: {
    title: "moBix TV - Strategic Streaming Partnership",
    description: "Experience moBix TV, a cutting-edge streaming platform built by Tobix Tech and Ikeh Dominion.",
    url: "https://tobixtech.name.ng/projects/mobix-tv",
    siteName: "Tobix Tech",
    images: [
      {
        url: "https://tobixtech.publit.io/file/1763334604246.jpg",
        width: 1200,
        height: 630,
        alt: "moBix TV - Streaming Partnership",
      },
    ],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "moBix TV - Streaming Partnership by Tobix Tech",
    description: "Discover moBix TV, a streaming platform built with cutting-edge technology.",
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
          <span className="text-foreground font-medium">moBix TV Partnership</span>
        </div>

        {/* Header */}
        <div className="mb-12">
          <Badge className="mb-4 bg-blue-500">Strategic Partnership</Badge>
          <h1 className="text-5xl md:text-6xl font-bold mb-6 text-balance">
            moBix <span className="text-blue-500">TV Partnership</span>
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-300 max-w-3xl text-balance">
            A premier collaboration between <span className="font-semibold text-foreground">Tobix Tech</span> and{" "}
            <span className="font-semibold text-foreground">moBix TV</span>. Led by{" "}
            <span className="font-semibold text-foreground">Ikeh Dominion</span>, we've built a world-class streaming
            platform powered by modern technology.
          </p>
        </div>

        {/* Main Image */}
        <div className="mb-12 rounded-xl overflow-hidden shadow-xl">
          <div className="relative h-96 md:h-96">
            <Image
              src="https://tobixtech.publit.io/file/1763334604246.jpg"
              alt="moBix TV - Modern Streaming Platform"
              fill
              className="object-cover"
              priority
            />
          </div>
        </div>

        {/* Partnership Section */}
        <section className="mb-16 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-slate-800 dark:to-slate-700 rounded-2xl p-8">
          <h2 className="text-3xl font-bold mb-6">The Partnership</h2>
          <div className="grid md:grid-cols-2 gap-8">
            <div>
              <h3 className="text-xl font-bold mb-3 flex items-center gap-2">
                <Play className="h-5 w-5 text-blue-500" />
                About moBix TV
              </h3>
              <p className="text-gray-600 dark:text-gray-300">
                moBix TV is a comprehensive streaming platform designed for entertainment enthusiasts. With a curated
                collection of movies and series, it offers seamless viewing across all devices with professional-grade
                infrastructure.
              </p>
            </div>

            <div>
              <h3 className="text-xl font-bold mb-3 flex items-center gap-2">
                <Zap className="h-5 w-5 text-blue-500" />
                Tobix Tech Role
              </h3>
              <p className="text-gray-600 dark:text-gray-300">
                Tobix Tech, led by Ikeh Dominion, serves as the technological backbone. We provide full-stack
                development, infrastructure management, platform optimization, and continuous innovation to ensure a
                premium user experience.
              </p>
            </div>
          </div>
        </section>

        {/* Key Features */}
        <section className="mb-16">
          <h2 className="text-3xl font-bold mb-6">Platform Highlights</h2>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                icon: "📺",
                title: "Vast Content Library",
                description: "Diverse collection across genres with regular updates and new content",
              },
              {
                icon: "📱",
                title: "Responsive Design",
                description: "Optimized for desktop, tablet, and mobile with seamless experience",
              },
              {
                icon: "⚡",
                title: "High Performance",
                description: "Lightning-fast streaming with adaptive bitrate technology",
              },
              {
                icon: "🎨",
                title: "Modern Interface",
                description: "Intuitive UI/UX with smooth navigation and personalization",
              },
              {
                icon: "🔒",
                title: "Secure Platform",
                description: "Enterprise-grade security with user data protection",
              },
              {
                icon: "🌍",
                title: "Global Scale",
                description: "CDN infrastructure for reliable delivery worldwide",
              },
            ].map((feature, index) => (
              <Card key={index} className="border border-gray-200 dark:border-gray-700">
                <CardContent className="pt-6">
                  <div className="text-3xl mb-3">{feature.icon}</div>
                  <h3 className="font-bold mb-2">{feature.title}</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-300">{feature.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* Team & Vision */}
        <section className="mb-16 bg-blue-50 dark:bg-slate-800 rounded-2xl p-8">
          <h2 className="text-3xl font-bold mb-6">Our Vision & Team</h2>
          <div className="grid md:grid-cols-2 gap-8">
            <div>
              <h3 className="text-xl font-bold mb-3 flex items-center gap-2">
                <Users className="h-5 w-5 text-blue-500" />
                Leadership
              </h3>
              <p className="text-gray-600 dark:text-gray-300 mb-3">
                <span className="font-semibold text-foreground">Ikeh Dominion</span> leads Tobix Tech with a vision to
                create innovative digital solutions that transform industries. With expertise in full-stack development
                and digital strategy, Ikeh drives the technical excellence behind moBix TV.
              </p>
            </div>
            <div>
              <h3 className="text-xl font-bold mb-3 flex items-center gap-2">
                <Star className="h-5 w-5 text-blue-500" />
                Our Commitment
              </h3>
              <p className="text-gray-600 dark:text-gray-300">
                We're committed to delivering world-class entertainment technology. Every update, every feature, and
                every improvement is designed to exceed user expectations and push the boundaries of what streaming
                platforms can achieve.
              </p>
            </div>
          </div>
        </section>

        {/* Technology Stack */}
        <section className="mb-16">
          <h2 className="text-3xl font-bold mb-6">Technology Stack</h2>
          <div className="grid md:grid-cols-2 gap-8">
            <div>
              <h3 className="text-lg font-bold mb-4">Frontend</h3>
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
                  "Video Streaming Infrastructure",
                  "Content Management",
                  "User Authentication & Security",
                  "Database Optimization",
                  "CDN & Edge Computing",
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
          <h2 className="text-3xl font-bold mb-4">Experience moBix TV Today</h2>
          <p className="text-lg text-gray-600 dark:text-gray-300 mb-8 max-w-2xl mx-auto">
            Visit moBix TV and discover premium streaming entertainment. Experience the platform built by Tobix Tech
            under the leadership of Ikeh Dominion.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button asChild size="lg" className="bg-blue-500 hover:bg-blue-600">
              <Link href="https://mobixtv.online" target="_blank" rel="noopener noreferrer">
                <Globe className="h-5 w-5 mr-2" />
                Visit moBix TV
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/contact">Discuss Partnership</Link>
            </Button>
          </div>
        </section>

        {/* CTA */}
        <section className="text-center bg-slate-100 dark:bg-slate-800 rounded-2xl p-8">
          <h2 className="text-2xl font-bold mb-4">Ready to Partner with Tobix Tech?</h2>
          <p className="text-gray-600 dark:text-gray-300 mb-6">
            Let's build something extraordinary together. Contact Ikeh Dominion and the Tobix Tech team.
          </p>
          <Button asChild variant="default" size="lg">
            <Link href="/contact">Get In Touch</Link>
          </Button>
        </section>
      </div>
    </div>
  )
}
