import { createClient } from "@/lib/supabase/server"
import { createClient as createPublicClient } from "@supabase/supabase-js"
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import Link from "next/link"
import Script from "next/script"
import { ArrowRight, GraduationCap, BookOpen, Briefcase, Clock, CheckCircle2, ArrowLeft } from "lucide-react"
import { getSiteConfig } from "@/lib/site-config"
import { getDepartmentAcademicJourney } from "@/lib/academic-journey"
import { DepartmentAcademicJourney } from "@/components/department-academic-journey"

const BASE_URL = "https://tobixfuoye.com.ng"

interface Department {
  id: string
  name: string
  description: string | null
  jamb_cutoff: number | null
  post_utme: number | null
  duration: string | null
  careers: string | null
  faculty_id: string
}

interface Faculty {
  id: string
  name: string
  color_class: string
  bg_class: string
  border_class: string
}

// Enumerate public slugs at build time with the same RLS boundary as public pages.
export async function generateStaticParams() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) return []
  const supabase = createPublicClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  })
  const { data: departments, error } = await supabase.from("departments").select("name")
  // Slugs remain available on demand if the public catalogue is temporarily unavailable at build time.
  if (error) {
    console.warn("Admissions catalogue unavailable during prebuild; rendering departments on demand.")
    return []
  }

  return (departments ?? []).map((d) => ({
    slug: d.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-+$/, ""),
  }))
}

// Dynamic metadata
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const supabase = await createClient()
  
  // Find department by slug
  const { data: departments } = await supabase.from("departments").select("*")
  const dept = departments?.find(
    (d) => d.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-+$/, "") === slug
  )
  
  if (!dept) {
    return { title: "Department Not Found" }
  }

  const { academicYear } = await getSiteConfig()
  const deptName = dept.name
  const pageUrl = `${BASE_URL}/admission/department/${slug}`

  return {
    title: `${deptName} at FUOYE ${academicYear} | Cut-off Mark, Requirements & Careers | Tobix`,
    description: `Everything about ${deptName} at Federal University Oye-Ekiti (FUOYE) for ${academicYear}. JAMB cut-off mark: ${dept.jamb_cutoff ?? "TBA"}, Post-UTME: ${dept.post_utme ?? "TBA"}, duration: ${dept.duration ?? "4-5 years"}. Career paths, requirements, and how to gain admission.`,
    keywords: [
      `FUOYE ${deptName}`,
      `${deptName} cut-off mark FUOYE`,
      `${deptName} JAMB score FUOYE`,
      `how to study ${deptName} at FUOYE`,
      `${deptName} admission requirements FUOYE`,
      `FUOYE ${deptName} ${academicYear.split("/")[0]}`,
      `${deptName} career opportunities`,
      `Federal University Oye-Ekiti ${deptName}`,
    ],
    alternates: { canonical: pageUrl },
    openGraph: {
      type: "article",
      locale: "en_NG",
      url: pageUrl,
      siteName: "Tobix Technology",
      title: `${deptName} at FUOYE — Complete Guide ${academicYear}`,
      description: `JAMB cut-off: ${dept.jamb_cutoff ?? "TBA"}, Post-UTME: ${dept.post_utme ?? "TBA"}. Learn about admission requirements, career paths, and student life in ${deptName} at FUOYE.`,
    },
    robots: { index: true, follow: true },
  }
}

export default async function DepartmentPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const supabase = await createClient()

  // Fetch all departments and faculties
  const [{ data: departments }, { data: faculties }, { academicYear }] = await Promise.all([
    supabase.from("departments").select("*"),
    supabase.from("faculties").select("*"),
    getSiteConfig(),
  ])

  // Find department by slug
  const dept = departments?.find(
    (d) => d.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-+$/, "") === slug
  ) as Department | undefined

  if (!dept) {
    notFound()
  }

  const academicJourney = await getDepartmentAcademicJourney(dept.id)
  const faculty = faculties?.find((f) => f.id === dept.faculty_id) as Faculty | undefined

  // Related departments (same faculty)
  const relatedDepts = departments
    ?.filter((d) => d.faculty_id === dept.faculty_id && d.id !== dept.id)
    .slice(0, 4) as Department[]

  // Careers list
  const careers = dept.careers?.split(",").map((c) => c.trim()).filter(Boolean) ?? []

  // Schema
  const courseSchema = {
    "@context": "https://schema.org",
    "@type": "Course",
    name: dept.name,
    description: dept.description ?? `${dept.name} degree program at Federal University Oye-Ekiti`,
    provider: {
      "@type": "CollegeOrUniversity",
      name: "Federal University Oye-Ekiti",
      sameAs: "https://fuoye.edu.ng",
    },
    timeRequired: dept.duration ?? "P4Y",
    educationalLevel: "Bachelor's Degree",
    occupationalCredentialAwarded: `Bachelor's Degree in ${dept.name}`,
    hasCourseInstance: {
      "@type": "CourseInstance",
      courseMode: "full-time",
      courseSchedule: {
        "@type": "Schedule",
        duration: dept.duration ?? "4 years",
      },
    },
  }

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: `What is the cut-off mark for ${dept.name} at FUOYE?`,
        acceptedAnswer: {
          "@type": "Answer",
          text: dept.jamb_cutoff
            ? `The JAMB cut-off mark for ${dept.name} at FUOYE is ${dept.jamb_cutoff} for the ${academicYear} session. Post-UTME requirement is ${dept.post_utme ?? "to be announced"}.`
            : `The cut-off mark for ${dept.name} at FUOYE for ${academicYear} is yet to be officially announced. Check back at tobixfuoye.com.ng for updates.`,
        },
      },
      {
        "@type": "Question",
        name: `How long is the ${dept.name} program at FUOYE?`,
        acceptedAnswer: {
          "@type": "Answer",
          text: `The ${dept.name} program at FUOYE typically takes ${dept.duration ?? "4-5 years"} to complete, depending on the specific curriculum.`,
        },
      },
      {
        "@type": "Question",
        name: `What jobs can I get with a ${dept.name} degree from FUOYE?`,
        acceptedAnswer: {
          "@type": "Answer",
          text: careers.length > 0
            ? `Graduates of ${dept.name} from FUOYE can pursue careers such as: ${careers.join(", ")}.`
            : `${dept.name} graduates can work in various sectors related to their field of study. Visit tobixfuoye.com.ng for more career guidance.`,
        },
      },
    ],
  }

  return (
    <>
      <Script id="schema-course" type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(courseSchema) }} />
      <Script id="schema-faq" type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />

      <div className="min-h-screen bg-[#080d17] text-white pt-20">
        {/* Hero */}
        <section className="relative px-4 md:px-12 lg:px-24 py-14 md:py-20 overflow-hidden border-b border-white/5">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-cyan-500/5 rounded-full blur-[120px] pointer-events-none" />
          <div className="max-w-5xl mx-auto relative">
            <Link
              href="/admission"
              className="inline-flex items-center gap-2 text-slate-400 hover:text-white text-sm mb-6 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              All Departments
            </Link>

            {faculty && (
              <div className="flex items-center gap-2 mb-4">
                <span className={`${faculty.bg_class} ${faculty.color_class} border ${faculty.border_class} text-xs font-medium px-3 py-1 rounded-full`}>
                  {faculty.name}
                </span>
              </div>
            )}

            <h1 className="text-3xl md:text-5xl font-bold leading-tight tracking-tight text-pretty mb-4">
              {dept.name}
              <span className="block text-lg md:text-xl font-normal text-slate-400 mt-2">
                at Federal University Oye-Ekiti (FUOYE)
              </span>
            </h1>

            {dept.description && (
              <p className="text-gray-400 text-sm md:text-base leading-relaxed max-w-3xl">
                {dept.description}
              </p>
            )}
          </div>
        </section>

        {/* Key Stats */}
        <section className="px-4 md:px-12 lg:px-24 py-10">
          <div className="max-w-5xl mx-auto">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-[#0f1929] border border-white/8 rounded-2xl p-5">
                <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-400/20 flex items-center justify-center mb-3">
                  <GraduationCap className="w-5 h-5 text-cyan-400" />
                </div>
                <p className="text-slate-500 text-xs mb-1">JAMB Cut-off</p>
                <p className="text-2xl font-bold text-white">
                  {dept.jamb_cutoff ?? <span className="text-slate-500 text-base">TBA</span>}
                </p>
              </div>

              <div className="bg-[#0f1929] border border-white/8 rounded-2xl p-5">
                <div className="w-10 h-10 rounded-xl bg-teal-500/10 border border-teal-400/20 flex items-center justify-center mb-3">
                  <BookOpen className="w-5 h-5 text-teal-400" />
                </div>
                <p className="text-slate-500 text-xs mb-1">Post-UTME</p>
                <p className="text-2xl font-bold text-white">
                  {dept.post_utme ?? <span className="text-slate-500 text-base">TBA</span>}
                </p>
              </div>

              <div className="bg-[#0f1929] border border-white/8 rounded-2xl p-5">
                <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-400/20 flex items-center justify-center mb-3">
                  <Clock className="w-5 h-5 text-sky-400" />
                </div>
                <p className="text-slate-500 text-xs mb-1">Duration</p>
                <p className="text-2xl font-bold text-white">
                  {dept.duration ?? <span className="text-slate-500 text-base">4-5 years</span>}
                </p>
              </div>

              <div className="bg-[#0f1929] border border-white/8 rounded-2xl p-5">
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-400/20 flex items-center justify-center mb-3">
                  <Briefcase className="w-5 h-5 text-amber-400" />
                </div>
                <p className="text-slate-500 text-xs mb-1">Session</p>
                <p className="text-lg font-bold text-white">{academicYear}</p>
              </div>
            </div>
          </div>
        </section>

        <DepartmentAcademicJourney offerings={academicJourney.offerings} configured={academicJourney.configured} />

        {/* Career Paths */}
        {careers.length > 0 && (
          <section className="px-4 md:px-12 lg:px-24 py-10">
            <div className="max-w-5xl mx-auto">
              <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
                <Briefcase className="w-5 h-5 text-cyan-400" />
                Career Opportunities
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {careers.map((career, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-3 bg-[#0f1929] border border-white/8 rounded-xl p-4"
                  >
                    <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />
                    <span className="text-sm text-slate-300">{career}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Related Departments */}
        {relatedDepts.length > 0 && (
          <section className="px-4 md:px-12 lg:px-24 py-10 border-t border-white/5">
            <div className="max-w-5xl mx-auto">
              <h2 className="text-xl font-bold mb-6">Other Departments in {faculty?.name}</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {relatedDepts.map((d) => {
                  const deptSlug = d.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-+$/, "")
                  return (
                    <Link
                      key={d.id}
                      href={`/admission/department/${deptSlug}`}
                      className="group flex items-center justify-between bg-[#0f1929] hover:bg-[#121e30] border border-white/8 hover:border-cyan-400/30 rounded-xl p-4 transition-all"
                    >
                      <div>
                        <p className="text-white font-medium text-sm group-hover:text-cyan-400 transition-colors">
                          {d.name}
                        </p>
                        <p className="text-slate-500 text-xs">
                          Cut-off: {d.jamb_cutoff ?? "TBA"}
                        </p>
                      </div>
                      <ArrowRight className="w-4 h-4 text-slate-600 group-hover:text-cyan-400 transition-colors" />
                    </Link>
                  )
                })}
              </div>
            </div>
          </section>
        )}

        {/* CTA */}
        <section className="px-4 md:px-12 lg:px-24 py-12 border-t border-white/5">
          <div className="max-w-3xl mx-auto text-center space-y-4">
            <h3 className="text-xl md:text-2xl font-bold">Need help with your admission?</h3>
            <p className="text-gray-400 text-sm">
              Ask Tobix anything about {dept.name} admission, or browse{" "}
              <Link href="/talk" className="text-cyan-400 hover:underline">
                community Q&amp;A
              </Link>{" "}
              for more answers.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link
                href="/tobix-ai"
                className="inline-flex items-center gap-2 bg-gradient-to-r from-cyan-500 to-teal-500 hover:from-cyan-400 hover:to-teal-400 text-white font-bold px-5 py-2.5 rounded-xl transition-all"
              >
                Ask TTXF <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/admission"
                className="inline-flex items-center gap-2 bg-white/5 hover:bg-white/10 border border-white/10 text-white font-medium px-5 py-2.5 rounded-xl transition-colors"
              >
                View All Departments
              </Link>
            </div>
          </div>
        </section>
      </div>
    </>
  )
}
