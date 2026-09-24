import type { Metadata } from "next"
import Script from "next/script"
import Image from "next/image"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Download, MapPin, Calendar, Award, ArrowRight, ExternalLink } from "lucide-react"

const projects = [
  { name: "FrixTalk", desc: "Mental wellness communication platform — pour your heart out and feel lighter.", url: "https://frixtalk.space", tag: "Live", accent: "blue" },
  { name: "moBix TV", desc: "Premium streaming entertainment platform for African audiences.", url: "https://mobixtv.online", tag: "Live", accent: "indigo" },
  { name: "FUOYE Student Hub", desc: "Accommodation finder, cut-off marks, JAMB guide, and campus resources for FUOYE students.", url: "/admission", tag: "Ongoing", accent: "green", internal: true },
  { name: "Digital Courses", desc: "Web development and digital marketing courses built for Nigerian students and professionals.", url: "/courses", tag: "New", accent: "purple", internal: true },
]

const PAGE_URL = "https://tobixfuoye.com.ng/about"
// Same-origin image so Google's image crawler indexes it reliably.
const OG_IMAGE = "https://tobixfuoye.com.ng/tbxfuoye.png"

export const metadata: Metadata = {
  title: "About Ikeh Dominion — FUOYE Student, Full-Stack Developer & Founder of Tobix Technology",
  description:
    "Ikeh Dominion is a Software Engineering student at Federal University Oye-Ekiti (FUOYE), full-stack web developer, digital marketing expert, and founder of Tobix Technology. He builds free AI-powered tools for FUOYE students including an accommodation finder, JAMB cut-off marks database, and admission guide.",
  keywords: [
    "Ikeh Dominion",
    "Ikeh Dominion FUOYE",
    "Ikeh Dominion Tobix Technology",
    "Ikeh Dominion developer Nigeria",
    "Tobix Technology founder",
    "FUOYE Software Engineering student",
    "web developer Nigeria",
    "digital marketing expert Nigeria",
    "full stack developer Ekiti",
    "Ikeh Dominion about",
    "who is Ikeh Dominion",
  ],
  alternates: { canonical: PAGE_URL },
  openGraph: {
    type: "profile",
    url: PAGE_URL,
    title: "About Ikeh Dominion — FUOYE Student, Developer & Founder of Tobix Technology",
    description:
      "Software Engineering student at FUOYE, full-stack developer, digital marketing expert. Founder of Tobix Technology — building free tools for Nigerian students.",
    images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: "Ikeh Dominion — Tobix Technology" }],
    siteName: "Tobix Technology",
  },
  twitter: {
    card: "summary_large_image",
    title: "About Ikeh Dominion — FUOYE Student & Tobix Technology Founder",
    description: "Software Engineering student at FUOYE. Full-stack developer & digital marketing expert. Founder of Tobix Technology.",
    images: [OG_IMAGE],
  },
}

export default function AboutPage() {
  return (
    <>
      {/* ImageObject specifically for this page — makes the About page itself
          a subjectOf the photo in Google's eyes, which is a separate indexing
          signal from the global layout schema. The more pages mention the same
          contentUrl with good context, the more likely the image surfaces
          multiple times in search. */}
      <Script id="schema-about-image" type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "ImageObject",
        "@id": `${PAGE_URL}#photo`,
        contentUrl: OG_IMAGE,
        url: OG_IMAGE,
        name: "Ikeh Dominion — About page photo",
        caption: "Ikeh Dominion, FUOYE Software Engineering student and founder of Tobix Technology",
        description: "Profile photo of Ikeh Dominion on the About page of Tobix Technology.",
        width: 1200,
        height: 1500,
        encodingFormat: "image/jpeg",
        creditText: "Tobix Technology",
        license: "https://tobixfuoye.com.ng/privacy",
        acquireLicensePage: "https://tobixfuoye.com.ng/contact",
        representativeOfPage: true,
        about: { "@type": "Person", name: "Ikeh Dominion", url: PAGE_URL },
      })}} />
      <Script id="schema-about-person" type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "Person",
        name: "Ikeh Dominion",
        url: PAGE_URL,
        image: { "@id": `${PAGE_URL}#photo` },
        description: "Ikeh Dominion is a Software Engineering student at Federal University Oye-Ekiti (FUOYE) and founder of Tobix Technology. He builds free AI-powered tools for FUOYE students including an accommodation finder, JAMB cut-off marks database, and step-by-step admission guide.",
        jobTitle: "Full-Stack Developer & Digital Marketing Expert",
        alumniOf: { "@type": "CollegeOrUniversity", name: "Federal University Oye-Ekiti", alternateName: "FUOYE", url: "https://fuoye.edu.ng" },
        worksFor: { "@type": "Organization", name: "Tobix Technology", url: "https://tobixfuoye.com.ng" },
        knowsAbout: ["Web Development", "React.js", "Next.js", "Digital Marketing", "Google Ads", "Facebook Ads", "TikTok Ads", "FUOYE student resources", "JAMB admissions Nigeria"],
        sameAs: ["https://linkedin.com/in/ikeh-dominion", "https://github.com/TobixTech", "https://x.com/tobixtechnology"],
      })}} />
    <div className="min-h-screen py-16 px-4 md:px-12 lg:px-24">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-16">
          <h1 className="text-4xl md:text-5xl font-bold mb-6">
            About <span className="text-blue-500">Me</span>
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-300 max-w-3xl mx-auto">
            Passionate web developer and digital marketing expert dedicated to creating exceptional digital experiences
            and helping businesses grow online.
          </p>
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center mb-16">
          <div className="space-y-6">
            <div>
              <h2 className="text-3xl font-bold mb-4">Hi, I'm Ikeh Dominion</h2>
              <p className="text-gray-600 dark:text-gray-300 mb-4">
                I'm a passionate web developer with over 5 years of experience in creating modern, responsive, and
                user-friendly websites and applications. My journey in web development began when I built my first
                website in high school, and since then I've been constantly learning and growing in this ever-evolving
                field.
              </p>
              <p className="text-gray-600 dark:text-gray-300 mb-4">
                Beyond web development, I specialize in digital marketing, particularly Facebook advertising. I help
                businesses reach their target audience and achieve their marketing goals through strategic ad campaigns
                and data-driven optimization.
              </p>
              <p className="text-gray-600 dark:text-gray-300">
                When I'm not coding or managing ad campaigns, you can find me exploring new technologies, reading tech
                blogs, or sharing my knowledge through online courses and tutorials.
              </p>
            </div>

            <div className="flex flex-wrap gap-4">
              <div className="flex items-center text-gray-600 dark:text-gray-300">
                <MapPin className="h-4 w-4 mr-2" />
                <span>Nigeria</span>
              </div>
              <div className="flex items-center text-gray-600 dark:text-gray-300">
                <Calendar className="h-4 w-4 mr-2" />
                <span>5+ Years Experience</span>
              </div>
              <div className="flex items-center text-gray-600 dark:text-gray-300">
                <Award className="h-4 w-4 mr-2" />
                <span>50+ Projects Completed</span>
              </div>
            </div>

            <div className="pt-4">
              <Button className="bg-blue-500 hover:bg-blue-600 mr-4">
                <Download className="h-4 w-4 mr-2" />
                Download Resume
              </Button>
              <Button variant="outline" asChild>
                <Link href="/contact">Get In Touch</Link>
              </Button>
            </div>
          </div>

          <div className="relative">
            <div className="relative w-full max-w-md mx-auto">
              {/* Hero photo of Ikeh Dominion — served from our own domain for
                  reliable Google image indexing. priority + fetchPriority="high"
                  tell both Next.js and the browser to fetch it on initial paint,
                  which helps LCP and also signals importance to crawlers. */}
              <Image
                src="/ikeh-dominion.jpg"
                alt="Ikeh Dominion — Founder of Tobix Technology and FUOYE Software Engineering student"
                width={1200}
                height={1500}
                sizes="(max-width: 768px) 90vw, 400px"
                priority
                fetchPriority="high"
                className="rounded-xl shadow-xl w-full h-auto"
              />
              <figcaption className="mt-3 text-sm text-gray-500 dark:text-gray-400 text-center">
                Ikeh Dominion — Founder of Tobix Technology, FUOYE Software Engineering student
              </figcaption>
            </div>
          </div>
        </div>

        {/* Values & Approach */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900 rounded-lg flex items-center justify-center mr-3">
                  <span className="text-blue-500 font-bold">1</span>
                </div>
                Quality First
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600 dark:text-gray-300">
                I believe in delivering high-quality work that exceeds expectations. Every project is crafted with
                attention to detail and best practices.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900 rounded-lg flex items-center justify-center mr-3">
                  <span className="text-blue-500 font-bold">2</span>
                </div>
                Continuous Learning
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600 dark:text-gray-300">
                Technology evolves rapidly, and I stay updated with the latest trends, tools, and best practices to
                provide cutting-edge solutions.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900 rounded-lg flex items-center justify-center mr-3">
                  <span className="text-blue-500 font-bold">3</span>
                </div>
                Client Success
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600 dark:text-gray-300">
                Your success is my success. I work closely with clients to understand their goals and deliver solutions
                that drive real business results.
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Services */}
        <Card className="mb-16">
          <CardHeader>
            <CardTitle className="text-2xl">What I Do</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div>
                <h3 className="text-lg font-semibold mb-3">Web Development</h3>
                <ul className="space-y-2 text-gray-600 dark:text-gray-300">
                  <li>• Custom website development</li>
                  <li>• E-commerce solutions</li>
                  <li>• Web application development</li>
                  <li>• API development and integration</li>
                  <li>• Performance optimization</li>
                  <li>• Maintenance and support</li>
                </ul>
              </div>
              <div>
                <h3 className="text-lg font-semibold mb-3">Digital Marketing</h3>
                <ul className="space-y-2 text-gray-600 dark:text-gray-300">
                  <li>• Facebook & Instagram advertising</li>
                  <li>• Campaign strategy and optimization</li>
                  <li>• Audience research and targeting</li>
                  <li>• Ad creative development</li>
                  <li>• Analytics and reporting</li>
                  <li>• Marketing consultation</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* What I've Built */}
        <section className="mb-16" aria-labelledby="projects-heading">
          <div className="mb-6">
            <p className="text-sm font-semibold uppercase tracking-widest text-blue-500 mb-2">What I&apos;ve Built</p>
            <div className="flex items-end justify-between gap-4">
              <h2 id="projects-heading" className="text-2xl font-bold">Projects</h2>
              <Link href="/projects" className="text-sm text-blue-500 hover:text-blue-600 inline-flex items-center gap-1">
                View all <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {projects.map((project) => (
              <Card key={project.name} className="h-full transition-shadow hover:shadow-md">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between gap-3">
                    <CardTitle className="text-lg">{project.name}</CardTitle>
                    <span className="text-xs rounded-full bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-300 px-2 py-1">
                      {project.tag}
                    </span>
                  </div>
                </CardHeader>
                <CardContent className="flex flex-col gap-4">
                  <p className="text-sm leading-relaxed text-gray-600 dark:text-gray-300">{project.desc}</p>
                  {project.internal ? (
                    <Link href={project.url} className="text-sm font-semibold text-blue-500 hover:text-blue-600 inline-flex items-center gap-1">
                      Visit <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  ) : (
                    <a href={project.url} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-blue-500 hover:text-blue-600 inline-flex items-center gap-1">
                      Visit <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* Fun Facts */}
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">Fun Facts About Me</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="text-center">
                <div className="text-2xl mb-2">☕</div>
                <div className="font-semibold">Coffee Lover</div>
                <div className="text-sm text-gray-600 dark:text-gray-300">5+ cups per day</div>
              </div>
              <div className="text-center">
                <div className="text-2xl mb-2">🌙</div>
                <div className="font-semibold">Night Owl</div>
                <div className="text-sm text-gray-600 dark:text-gray-300">Best code at midnight</div>
              </div>
              <div className="text-center">
                <div className="text-2xl mb-2">📚</div>
                <div className="font-semibold">Lifelong Learner</div>
                <div className="text-sm text-gray-600 dark:text-gray-300">Always exploring</div>
              </div>
              <div className="text-center">
                <div className="text-2xl mb-2">🎮</div>
                <div className="font-semibold">Gamer</div>
                <div className="text-sm text-gray-600 dark:text-gray-300">Strategy games fan</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
    </>
  )
}
