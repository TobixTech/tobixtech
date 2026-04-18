"use client"

import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ArrowRight, Award, Users, Code, TrendingUp, BookOpen, Briefcase } from "lucide-react"

export default function AuthorityClientPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-slate-900 dark:to-slate-800 py-12">
      <div className="max-w-5xl mx-auto px-4 md:px-12">
        {/* Header */}
        <section className="mb-12 text-center">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">
            <span className="text-blue-500">Ikeh Dominion</span> - Digital Authority
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-300 mb-6">
            Founder of Tobix Technology | Web Developer | Digital Marketing Expert | Online Educator
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Badge className="bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">Expertise Verified</Badge>
            <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">Industry Leader</Badge>
            <Badge className="bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200">
              Entrepreneur
            </Badge>
          </div>
        </section>

        {/* EEAT Section */}
        <section className="grid md:grid-cols-2 gap-8 mb-12">
          <Card className="border-0 shadow-lg">
            <CardHeader>
              <Award className="h-8 w-8 text-blue-500 mb-2" />
              <CardTitle>Experience</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p>
                With <strong>5+ years of professional experience</strong> in web development and digital marketing, Ikeh
                Dominion has built a proven track record of delivering high-quality projects and results-driven
                marketing campaigns.
              </p>
              <ul className="space-y-2 text-sm">
                <li>✓ 50+ successful web development projects</li>
                <li>✓ 100+ satisfied clients worldwide</li>
                <li>✓ Expert in React, Next.js, Node.js, and modern web technologies</li>
                <li>✓ Certified in Google Ads and Facebook Ads management</li>
              </ul>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg">
            <CardHeader>
              <Users className="h-8 w-8 text-green-500 mb-2" />
              <CardTitle>Expertise</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p>
                Specialized expertise across multiple domains with a focus on practical, results-driven solutions for
                businesses of all sizes.
              </p>
              <ul className="space-y-2 text-sm">
                <li>✓ Full-Stack Web Development (Frontend & Backend)</li>
                <li>✓ Digital Marketing & Paid Advertising</li>
                <li>✓ Google Ads, Facebook Ads, TikTok Ads Management</li>
                <li>✓ Online Course Development & Education</li>
                <li>✓ Strategic Business Consulting</li>
              </ul>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg">
            <CardHeader>
              <Briefcase className="h-8 w-8 text-purple-500 mb-2" />
              <CardTitle>Authoritativeness</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p>
                Recognized authority in digital marketing and web development with publications, speaking engagements,
                and industry recognition.
              </p>
              <ul className="space-y-2 text-sm">
                <li>✓ Founder of Tobix Technology</li>
                <li>✓ Developer of moBix TV streaming platform</li>
                <li>✓ Published online courses (8+ courses)</li>
                <li>✓ Regular contributor to tech discussions</li>
              </ul>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg">
            <CardHeader>
              <TrendingUp className="h-8 w-8 text-orange-500 mb-2" />
              <CardTitle>Trustworthiness</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p>
                Committed to transparent, ethical practices and delivering measurable results for every client and
                student.
              </p>
              <ul className="space-y-2 text-sm">
                <li>✓ Verified Google Site Verification</li>
                <li>✓ Secure, SSL-enabled website</li>
                <li>✓ Clear pricing and transparent process</li>
                <li>✓ 100% customer satisfaction focus</li>
              </ul>
            </CardContent>
          </Card>
        </section>

        {/* Services Overview */}
        <section className="mb-12">
          <h2 className="text-3xl font-bold mb-8 text-center">
            Core <span className="text-blue-500">Services</span>
          </h2>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                icon: Code,
                title: "Web Development",
                description:
                  "Custom-built websites and web applications using React, Next.js, and modern technologies. From concept to deployment, we create high-performance, SEO-friendly web solutions.",
                services: [
                  "Full-stack development",
                  "React & Next.js applications",
                  "E-commerce platforms",
                  "Progressive Web Apps (PWAs)",
                ],
              },
              {
                icon: TrendingUp,
                title: "Digital Marketing",
                description:
                  "Data-driven marketing strategies that deliver real ROI. Specializing in paid advertising, lead generation, and conversion optimization across all major platforms.",
                services: [
                  "Google Ads management",
                  "Facebook & Instagram Ads",
                  "TikTok & Pinterest Ads",
                  "Snapchat Ads campaigns",
                ],
              },
              {
                icon: BookOpen,
                title: "Online Education",
                description:
                  "Comprehensive courses teaching web development, digital marketing, and modern technologies. Thousands of students have benefited from our structured, practical curriculum.",
                services: [
                  "Web development bootcamp",
                  "Digital marketing courses",
                  "Google Ads mastery",
                  "Advanced platform training",
                ],
              },
            ].map((service, index) => {
              const Icon = service.icon
              return (
                <Card key={index} className="border-0 shadow-lg hover:shadow-xl transition-shadow">
                  <CardHeader>
                    <Icon className="h-8 w-8 text-blue-500 mb-2" />
                    <CardTitle>{service.title}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="text-gray-600 dark:text-gray-300">{service.description}</p>
                    <ul className="space-y-1 text-sm">
                      {service.services.map((item, i) => (
                        <li key={i} className="flex items-center">
                          <span className="w-2 h-2 bg-blue-500 rounded-full mr-2" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </section>

        {/* Notable Work */}
        <section className="mb-12">
          <h2 className="text-3xl font-bold mb-8 text-center">
            Notable <span className="text-blue-500">Projects</span>
          </h2>
          <div className="grid md:grid-cols-2 gap-8">
            <Card className="border-0 shadow-lg">
              <CardHeader>
                <CardTitle>moBix TV - Streaming Platform</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p>
                  A modern streaming platform built with cutting-edge web technologies. Demonstrates full-stack
                  capabilities from architecture to deployment.
                </p>
                <p className="text-sm">
                  <strong>Technologies:</strong> Next.js, React, TypeScript, PostgreSQL, WebRTC
                </p>
                <Button asChild variant="outline" className="btn-hover bg-transparent">
                  <Link href="/projects/mobix-tv">
                    Learn More <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-lg">
              <CardHeader>
                <CardTitle>Tobix Technology - Corporate Platform</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p>
                  Comprehensive platform hosting 8+ professional online courses with integrated payment systems, course
                  management, and student tracking.
                </p>
                <p className="text-sm">
                  <strong>Technologies:</strong> Next.js, Paystack Integration, PostgreSQL, AI SDK
                </p>
                <Button asChild variant="outline" className="btn-hover bg-transparent">
                  <Link href="/courses">
                    View Courses <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* CTA */}
        <section className="text-center bg-blue-500 rounded-lg p-8 text-white">
          <h2 className="text-3xl font-bold mb-4">Ready to Work Together?</h2>
          <p className="mb-6 text-lg opacity-90">Let's discuss your project or how we can help your business grow</p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button asChild size="lg" variant="secondary" className="btn-hover">
              <Link href="/contact">Get In Touch</Link>
            </Button>
            <Button asChild size="lg" className="btn-hover bg-white text-blue-500 hover:bg-gray-100">
              <Link href="/projects">View Portfolio</Link>
            </Button>
          </div>
        </section>
      </div>

      {/* JSON-LD Schema for Authority */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "ProfilePage",
            name: "Ikeh Dominion - Digital Authority",
            url: "https://tobixtech.name.ng/about-authority",
            mainEntity: {
              "@type": "Person",
              name: "Ikeh Dominion",
              jobTitle: "Full-Stack Developer & Digital Marketing Expert",
              description:
                "Founder of Tobix Technology with 5+ years of experience in web development and digital marketing",
              image: {
                "@type": "ImageObject",
                contentUrl: "https://tobixtech.name.ng/ikeh-dominion.jpg",
                url: "https://tobixtech.name.ng/ikeh-dominion.jpg",
                caption: "Ikeh Dominion — Founder of Tobix Technology",
                width: 1200,
                height: 1500,
                representativeOfPage: true,
              },
              workLocation: {
                "@type": "Place",
                name: "Nigeria",
              },
              url: "https://tobixtech.name.ng",
            },
          }),
        }}
      />
    </div>
  )
}
