"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ExternalLink } from "lucide-react"
import Link from "next/link"
import Image from "next/image"

export default function HomePage() {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) {
    return null
  }

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section id="home" className="min-h-screen flex items-center py-16 px-4 md:px-12 lg:px-24">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
          <div className="space-y-6">
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold fade-in">
              Hi, I'm <span className="text-blue-500">Ikeh Dominion</span>
            </h1>
            <h2 className="text-2xl md:text-3xl text-gray-600 dark:text-gray-300 fade-in delay-1">
              Web Developer & Digital Marketing Expert
            </h2>
            <p className="text-lg text-gray-600 dark:text-gray-300 max-w-lg fade-in delay-2">
              I create beautiful, functional websites and web applications with clean code and modern technologies. I
              also help businesses grow through strategic digital marketing and Facebook advertising.
            </p>
            <div className="flex space-x-4 fade-in delay-3">
              <Link href="/projects">
                <Button className="px-6 py-3 bg-blue-500 text-white hover:bg-blue-600">View My Work</Button>
              </Link>
              <Link href="/contact">
                <Button
                  variant="outline"
                  className="px-6 py-3 border-2 border-blue-500 text-blue-500 hover:bg-blue-500 hover:text-white bg-transparent"
                >
                  Contact Me
                </Button>
              </Link>
            </div>
          </div>
          <div className="relative">
            <div className="relative w-full max-w-md mx-auto aspect-square rounded-full overflow-hidden border-8 border-blue-500 fade-in">
              <Image
                src="/placeholder-user.jpg"
                alt="Ikeh Dominion - Professional Web Developer and Digital Marketing Expert"
                fill
                className="object-cover"
                priority
              />
            </div>
          </div>
        </div>
      </section>

      {/* Featured Projects Section */}
      <section className="py-16 px-4 md:px-12 lg:px-24 bg-gray-50 dark:bg-slate-800">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-12">
            Featured <span className="text-blue-500">Projects</span>
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {/* Project 1 */}
            <Card className="project-card overflow-hidden">
              <div className="h-48 overflow-hidden">
                <Image
                  src="/placeholder.jpg"
                  alt="E-commerce Platform - Full-stack solution with React and Node.js"
                  width={400}
                  height={200}
                  className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                />
              </div>
              <CardContent className="p-6">
                <h3 className="text-xl font-bold mb-2">E-commerce Platform</h3>
                <p className="text-gray-600 dark:text-gray-300 mb-4">
                  A full-stack e-commerce solution with React, Node.js, and MongoDB featuring payment integration and
                  admin dashboard.
                </p>
                <div className="flex flex-wrap gap-2 mb-4">
                  <Badge variant="secondary">React</Badge>
                  <Badge variant="secondary">Node.js</Badge>
                  <Badge variant="secondary">MongoDB</Badge>
                </div>
                <Button variant="link" className="p-0 text-blue-500">
                  View Project <ExternalLink className="ml-1 h-4 w-4" />
                </Button>
              </CardContent>
            </Card>

            {/* Project 2 */}
            <Card className="project-card overflow-hidden">
              <div className="h-48 overflow-hidden">
                <Image
                  src="/placeholder.jpg"
                  alt="Digital Marketing Dashboard - Analytics and campaign management"
                  width={400}
                  height={200}
                  className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                />
              </div>
              <CardContent className="p-6">
                <h3 className="text-xl font-bold mb-2">Marketing Dashboard</h3>
                <p className="text-gray-600 dark:text-gray-300 mb-4">
                  Comprehensive digital marketing dashboard with Facebook Ads integration and real-time analytics.
                </p>
                <div className="flex flex-wrap gap-2 mb-4">
                  <Badge variant="secondary">Next.js</Badge>
                  <Badge variant="secondary">Facebook API</Badge>
                  <Badge variant="secondary">Analytics</Badge>
                </div>
                <Button variant="link" className="p-0 text-blue-500">
                  View Project <ExternalLink className="ml-1 h-4 w-4" />
                </Button>
              </CardContent>
            </Card>

            {/* Project 3 */}
            <Card className="project-card overflow-hidden">
              <div className="h-48 overflow-hidden">
                <Image
                  src="/placeholder.jpg"
                  alt="Business Website - Modern responsive design"
                  width={400}
                  height={200}
                  className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                />
              </div>
              <CardContent className="p-6">
                <h3 className="text-xl font-bold mb-2">Business Website</h3>
                <p className="text-gray-600 dark:text-gray-300 mb-4">
                  Modern, responsive business website with SEO optimization and lead generation features.
                </p>
                <div className="flex flex-wrap gap-2 mb-4">
                  <Badge variant="secondary">React</Badge>
                  <Badge variant="secondary">Tailwind</Badge>
                  <Badge variant="secondary">SEO</Badge>
                </div>
                <Button variant="link" className="p-0 text-blue-500">
                  View Project <ExternalLink className="ml-1 h-4 w-4" />
                </Button>
              </CardContent>
            </Card>
          </div>
          <div className="text-center mt-8">
            <Link href="/projects">
              <Button variant="outline" size="lg">
                View All Projects
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Skills Overview */}
      <section className="py-16 px-4 md:px-12 lg:px-24">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-12">
            My <span className="text-blue-500">Expertise</span>
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <Card className="text-center p-6">
              <div className="w-16 h-16 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-blue-500" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zM3 10a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H4a1 1 0 01-1-1v-6zM14 9a1 1 0 00-1 1v6a1 1 0 001 1h2a1 1 0 001-1v-6a1 1 0 00-1-1h-2z" />
                </svg>
              </div>
              <h3 className="text-xl font-bold mb-2">Web Development</h3>
              <p className="text-gray-600 dark:text-gray-300">
                Modern, responsive websites and web applications using React, Next.js, and cutting-edge technologies.
              </p>
            </Card>

            <Card className="text-center p-6">
              <div className="w-16 h-16 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-blue-500" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="text-xl font-bold mb-2">Digital Marketing</h3>
              <p className="text-gray-600 dark:text-gray-300">
                Strategic digital marketing campaigns, Facebook advertising, and social media management for business
                growth.
              </p>
            </Card>

            <Card className="text-center p-6">
              <div className="w-16 h-16 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-blue-500" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v3h8v-3z" />
                </svg>
              </div>
              <h3 className="text-xl font-bold mb-2">Consulting</h3>
              <p className="text-gray-600 dark:text-gray-300">
                Technical consulting and training to help businesses leverage technology for growth and efficiency.
              </p>
            </Card>
          </div>
          <div className="text-center mt-8">
            <Link href="/skills">
              <Button variant="outline" size="lg">
                View All Skills
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 px-4 md:px-12 lg:px-24 bg-blue-500 text-white">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold mb-4">Ready to Start Your Project?</h2>
          <p className="text-xl mb-8 opacity-90">
            Let's work together to bring your ideas to life with modern web development and effective digital marketing.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/contact">
              <Button size="lg" variant="secondary" className="bg-white text-blue-500 hover:bg-gray-100">
                Get In Touch
              </Button>
            </Link>
            <Link href="/courses">
              <Button
                size="lg"
                variant="outline"
                className="border-white text-white hover:bg-white hover:text-blue-500 bg-transparent"
              >
                View Courses
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
