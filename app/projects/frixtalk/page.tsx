import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Heart, MessageCircle, Users, Zap, Shield, Globe } from "lucide-react"

export const metadata: Metadata = {
  title: "FrixTalk - Mental Wellness Communication Platform by Tobix Tech",
  description:
    "FrixTalk is a mental health and wellness communication app developed by Tobix Tech. Pour your heart out, be heard, feel lighter. A safe space for emotional expression and support. Visit frixtalk.space.",
  keywords: [
    "FrixTalk",
    "mental health",
    "wellness",
    "communication",
    "emotional support",
    "Tobix Tech",
    "Ikeh Dominion",
    "mental wellness app",
    "safe space",
    "emotional expression",
    "frixtalk.space",
  ],
  authors: [{ name: "Ikeh Dominion", url: "https://tobixfuoye.com.ng" }],
  openGraph: {
    title: "FrixTalk - Mental Wellness Communication Platform",
    description: "A safe space to pour your heart out, be heard, and feel lighter with FrixTalk at frixtalk.space.",
    url: "https://tobixfuoye.com.ng/projects/frixtalk",
    siteName: "Tobix Tech",
    images: [
      {
        url: "https://qostiwggpzrf0n5i.public.blob.vercel-storage.com/1002834394-dmIxWDzCRXfYkPAI0aJxHDDrEtbN24.jpg",
        width: 1200,
        height: 630,
        alt: "FrixTalk - Mental Wellness Platform",
      },
    ],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "FrixTalk - Mental Wellness Communication Platform",
    description: "Pour your heart out. Be heard. Feel lighter. Visit frixtalk.space.",
    images: ["https://qostiwggpzrf0n5i.public.blob.vercel-storage.com/1002834394-dmIxWDzCRXfYkPAI0aJxHDDrEtbN24.jpg"],
  },
  alternates: {
    canonical: "https://frixtalk.space",
  },
  robots: {
    index: true,
    follow: true,
  },
}

export default function FrixTalkPage() {
  return (
    <div className="min-h-screen py-16 px-4 md:px-12 lg:px-24">
      <div className="max-w-6xl mx-auto">
        {/* Breadcrumb */}
        <div className="mb-8 flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
          <Link href="/projects" className="hover:text-blue-500">
            Projects
          </Link>
          <span>/</span>
          <span className="text-foreground font-medium">FrixTalk Platform</span>
        </div>

        {/* Header */}
        <div className="mb-12">
          <Badge className="mb-4 bg-pink-500">Mental Wellness Project</Badge>
          <h1 className="text-5xl md:text-6xl font-bold mb-6 text-balance">
            FrixTalk <span className="text-pink-500">Wellness Platform</span>
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-300 max-w-3xl text-balance">
            A revolutionary mental health and wellness communication platform by{" "}
            <span className="font-semibold text-foreground">Tobix Tech</span>, led by{" "}
            <span className="font-semibold text-foreground">Ikeh Dominion</span>. Pour your heart out, be heard, and
            feel lighter.
          </p>
        </div>

        {/* Main Image */}
        <div className="mb-12 rounded-xl overflow-hidden shadow-xl">
          <div className="relative h-96 md:h-96 bg-gradient-to-r from-pink-100 to-purple-100 dark:from-pink-900/20 dark:to-purple-900/20 flex items-center justify-center">
            <Heart className="h-24 w-24 text-pink-400 opacity-50" />
          </div>
        </div>

        {/* Mission Section */}
        <section className="mb-16 bg-gradient-to-r from-pink-50 to-purple-50 dark:from-slate-800 dark:to-slate-700 rounded-2xl p-8">
          <h2 className="text-3xl font-bold mb-6">Our Mission</h2>
          <div className="grid md:grid-cols-2 gap-8">
            <div>
              <h3 className="text-xl font-bold mb-3 flex items-center gap-2">
                <Heart className="h-5 w-5 text-pink-500" />
                What is FrixTalk?
              </h3>
              <p className="text-gray-600 dark:text-gray-300">
                FrixTalk is more than just an app—it's a safe space where you can express yourself freely. Our platform
                connects people through genuine conversation, providing emotional support and fostering meaningful human
                connection. Whether you're dealing with stress, anxiety, or simply need someone to talk to, FrixTalk is
                here to listen and support you.
              </p>
            </div>

            <div>
              <h3 className="text-xl font-bold mb-3 flex items-center gap-2">
                <Zap className="h-5 w-5 text-pink-500" />
                Powered by Tobix Tech
              </h3>
              <p className="text-gray-600 dark:text-gray-300">
                Built with cutting-edge technology and a human-first approach, FrixTalk combines mental health awareness
                with innovative communication features. Tobix Tech ensures the platform is secure, reliable, and
                continuously improved to meet the evolving needs of our wellness-focused community.
              </p>
            </div>
          </div>
        </section>

        {/* Core Features */}
        <section className="mb-16">
          <h2 className="text-3xl font-bold mb-6">Core Features</h2>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                icon: "💬",
                title: "Safe Expression",
                description: "Share your thoughts and feelings in a judgment-free, secure environment",
              },
              {
                icon: "🤝",
                title: "Community Support",
                description: "Connect with others, build meaningful relationships, and find support",
              },
              {
                icon: "🎯",
                title: "Wellness Tools",
                description: "Access guided conversations, journals, and wellness resources",
              },
              {
                icon: "🔒",
                title: "Privacy First",
                description: "Enterprise-grade security and privacy protection for all conversations",
              },
              {
                icon: "📱",
                title: "Anywhere Access",
                description: "Seamless experience across all devices—web and mobile",
              },
              {
                icon: "⚡",
                title: "Real-Time Support",
                description: "Instant notifications and real-time connection with your support network",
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

        {/* Why FrixTalk */}
        <section className="mb-16 bg-blue-50 dark:bg-slate-800 rounded-2xl p-8">
          <h2 className="text-3xl font-bold mb-6">Why FrixTalk Matters</h2>
          <div className="grid md:grid-cols-2 gap-8">
            <div>
              <h3 className="text-xl font-bold mb-3 flex items-center gap-2">
                <Users className="h-5 w-5 text-pink-500" />
                Mental Health Crisis
              </h3>
              <p className="text-gray-600 dark:text-gray-300 mb-3">
                Mental health challenges are on the rise globally. Many people lack access to affordable support or safe
                spaces to express themselves. FrixTalk bridges this gap by providing accessible, stigma-free mental
                wellness support to anyone who needs it.
              </p>
            </div>
            <div>
              <h3 className="text-xl font-bold mb-3 flex items-center gap-2">
                <MessageCircle className="h-5 w-5 text-pink-500" />
                Connection Over Isolation
              </h3>
              <p className="text-gray-600 dark:text-gray-300 mb-3">
                We believe that human connection is healing. FrixTalk enables meaningful conversations, allowing people
                to feel heard, understood, and supported. By fostering community, we help reduce feelings of isolation
                and create spaces where everyone belongs.
              </p>
            </div>
          </div>
        </section>

        {/* Technology Stack */}
        <section className="mb-16">
          <h2 className="text-3xl font-bold mb-6">Technology Stack</h2>
          <div className="grid md:grid-cols-2 gap-8">
            <div>
              <h3 className="text-lg font-bold mb-4">Frontend & UX</h3>
              <ul className="space-y-2">
                {[
                  "React & React Native",
                  "TypeScript",
                  "Responsive Design",
                  "Real-time UI Updates",
                  "Accessibility First",
                ].map((tech, index) => (
                  <li key={index} className="flex items-center gap-2 text-gray-600 dark:text-gray-300">
                    <span className="h-2 w-2 bg-pink-500 rounded-full"></span>
                    {tech}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="text-lg font-bold mb-4">Backend & Security</h3>
              <ul className="space-y-2">
                {[
                  "End-to-End Encryption",
                  "Secure Authentication",
                  "Data Privacy Compliance",
                  "Real-time Communication",
                  "Scalable Infrastructure",
                ].map((tech, index) => (
                  <li key={index} className="flex items-center gap-2 text-gray-600 dark:text-gray-300">
                    <span className="h-2 w-2 bg-pink-500 rounded-full"></span>
                    {tech}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Call to Action */}
        <section className="text-center mb-16">
          <h2 className="text-3xl font-bold mb-4">Begin Your Wellness Journey</h2>
          <p className="text-lg text-gray-600 dark:text-gray-300 mb-8 max-w-2xl mx-auto">
            Pour your heart out. Be heard. Feel lighter. Join FrixTalk today and discover a community that cares about
            your mental wellness.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button asChild size="lg" className="bg-pink-500 hover:bg-pink-600">
              <Link href="https://frixtalk.space" target="_blank" rel="noopener noreferrer">
                <Globe className="h-5 w-5 mr-2" />
                Visit FrixTalk
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/contact">Partner With Us</Link>
            </Button>
          </div>
        </section>

        {/* Final CTA */}
        <section className="text-center bg-slate-100 dark:bg-slate-800 rounded-2xl p-8">
          <h2 className="text-2xl font-bold mb-4">Want to Collaborate?</h2>
          <p className="text-gray-600 dark:text-gray-300 mb-6">
            Interested in partnering with Tobix Tech on FrixTalk or similar wellness projects? Let's build something
            meaningful together.
          </p>
          <Button asChild variant="default" size="lg">
            <Link href="/contact">Get In Touch</Link>
          </Button>
        </section>
      </div>
    </div>
  )
}
