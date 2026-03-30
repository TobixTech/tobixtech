import Image from "next/image"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ExternalLink, Globe, Briefcase } from "lucide-react"

const projects = [
  {
    id: 0,
    title: "FrixTalk",
    subtitle: "Mental Wellness Platform",
    description:
      "A revolutionary mental health and wellness communication platform built by Tobix Tech. FrixTalk enables people to pour their hearts out, be heard, and feel lighter through safe expression and community support. Powered by innovative technology and genuine human connection.",
    image: "https://qostiwggpzrf0n5i.public.blob.vercel-storage.com/1002834394-dmIxWDzCRXfYkPAI0aJxHDDrEtbN24.jpg",
    technologies: ["React", "Real-time Messaging", "Security", "Mental Wellness"],
    liveUrl: "/projects/frixtalk",
    highlighted: true,
    featured: true,
  },
  {
    id: 1,
    title: "moBix TV",
    subtitle: "Streaming Partnership",
    description:
      "A strategic partnership showcasing moBix TV - a premium streaming platform built on cutting-edge technology. As the development team behind moBix TV, Tobix Tech provides the technical infrastructure for seamless movie streaming and content delivery.",
    image: "https://tobixtech.publit.io/file/1763334604246.jpg",
    technologies: ["Next.js", "TypeScript", "Streaming", "Cloud Infrastructure"],
    liveUrl: "/projects/mobix-tv",
    highlighted: true,
    featured: true,
  },
]

export default function ProjectsPage() {
  return (
    <div className="min-h-screen py-16 px-4 md:px-12 lg:px-24">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-16">
          <h1 className="text-4xl md:text-5xl font-bold mb-6">
            My <span className="text-blue-500">Projects & Gigs</span>
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-300 max-w-3xl mx-auto">
            Showcasing my strategic partnerships, innovative projects, and high-impact work. From building scalable
            platforms to creating digital solutions that drive real business results.
          </p>
        </div>

        {/* Featured Projects */}
        <section className="mb-16">
          <h2 className="text-2xl font-bold mb-8">Featured Partnership</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {projects.map((project) => (
              <Link key={project.id} href={project.liveUrl}>
                <Card className="overflow-hidden hover:shadow-2xl transition-all duration-300 hover:scale-105 cursor-pointer h-full">
                  <CardHeader className="p-0">
                    <div className="relative h-64 overflow-hidden">
                      <Image
                        src={project.image || "/placeholder.svg"}
                        alt={project.title}
                        fill
                        className="object-cover transition-transform hover:scale-110"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                      <div className="absolute bottom-0 left-0 right-0 p-4">
                        <h3 className="text-2xl font-bold text-white">{project.title}</h3>
                        <p className="text-blue-300 flex items-center gap-2">
                          <Briefcase className="h-4 w-4" />
                          {project.subtitle}
                        </p>
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent className="p-6">
                    <p className="text-gray-600 dark:text-gray-300 mb-4">{project.description}</p>

                    <div className="flex flex-wrap gap-2">
                      {project.technologies.map((tech) => (
                        <Badge key={tech} variant="secondary" className="text-xs">
                          {tech}
                        </Badge>
                      ))}
                    </div>
                  </CardContent>

                  <CardFooter className="p-6 pt-0">
                    <Button
                      size="sm"
                      className="w-full bg-blue-500 hover:bg-blue-600 flex items-center justify-center gap-2"
                    >
                      <Globe className="h-4 w-4" />
                      View Full Project Details
                      <ExternalLink className="h-4 w-4" />
                    </Button>
                  </CardFooter>
                </Card>
              </Link>
            ))}
          </div>
        </section>

        {/* Project Overview */}
        <section className="mb-16 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-slate-800 dark:to-slate-700 rounded-2xl p-8">
          <h2 className="text-3xl font-bold mb-6">What I Do: Goals & Ideas</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div>
              <div className="text-4xl mb-3">🎯</div>
              <h3 className="text-xl font-bold mb-2">Strategic Partnerships</h3>
              <p className="text-gray-600 dark:text-gray-300">
                Building meaningful collaborations that combine technology expertise with innovative business ideas. I
                partner with visionary founders to bring their digital dreams to reality.
              </p>
            </div>
            <div>
              <div className="text-4xl mb-3">💡</div>
              <h3 className="text-xl font-bold mb-2">Digital Solutions</h3>
              <p className="text-gray-600 dark:text-gray-300">
                From concept to launch, I develop comprehensive solutions using modern tech stacks. Whether it's web
                apps, streaming platforms, or SaaS products - innovation is at the core.
              </p>
            </div>
            <div>
              <div className="text-4xl mb-3">🚀</div>
              <h3 className="text-xl font-bold mb-2">Growth & Impact</h3>
              <p className="text-gray-600 dark:text-gray-300">
                Focusing on projects that create measurable impact. Every gig is an opportunity to deliver exceptional
                value and help businesses scale their operations.
              </p>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="text-center bg-blue-50 dark:bg-slate-800 rounded-2xl p-8">
          <h2 className="text-2xl font-bold mb-4">Have a Project or Partnership in Mind?</h2>
          <p className="text-gray-600 dark:text-gray-300 mb-6 max-w-2xl mx-auto">
            Let's collaborate to bring innovative ideas to life with cutting-edge technology and strategic vision.
          </p>
          <Button asChild size="lg" className="bg-blue-500 hover:bg-blue-600">
            <Link href="/contact">Start a Gig Together</Link>
          </Button>
        </section>
      </div>
    </div>
  )
}
