import Link from "next/link"
import { createClient } from "@/lib/supabase/server"
import IkehAdBanner from "@/components/ikeh-ad-banner"
import type { Metadata } from "next"
import {
  BookOpen,
  Clock,
  MonitorPlay,
  Star,
  Users,
  ArrowRight,
  MessageCircle,
} from "lucide-react"

export const metadata: Metadata = {
  title: "Online Courses — Web Development & Digital Marketing | Tobix Technology",
  description:
    "Learn web development (React, Next.js) and digital marketing (Google Ads, Facebook Ads, TikTok Ads, Pinterest Ads, Snapchat Ads) with practical courses by Ikeh Dominion at Tobix Technology. Available to Nigerian students and professionals.",
  keywords: [
    "web development course Nigeria",
    "digital marketing course Nigeria",
    "Google Ads course Nigeria",
    "Facebook Ads course Nigeria",
    "TikTok Ads course",
    "Pinterest Ads course",
    "Snapchat Ads training",
    "React Next.js course Nigeria",
    "online courses for Nigerian students",
    "Tobix Technology courses",
    "Ikeh Dominion courses",
    "FUOYE student online courses",
    "affordable tech courses Nigeria",
  ],
  alternates: { canonical: "https://tobixtech.name.ng/courses" },
  openGraph: {
    type: "website",
    locale: "en_NG",
    url: "https://tobixtech.name.ng/courses",
    siteName: "Tobix Technology",
    title: "Online Courses — Web Development & Digital Marketing | Tobix Technology",
    description: "Practical web development and digital marketing courses by Ikeh Dominion. Learn Google Ads, Facebook Ads, TikTok Ads, React, Next.js and more.",
    images: [{ url: "https://qostiwggpzrf0n5i.public.blob.vercel-storage.com/IMG-20251227-WA0017-5jdzyH4gZ4KQVUzTWq6VB3HXTyHtbN.jpg", width: 1200, height: 630 }],
  },
  twitter: { card: "summary_large_image", title: "Tobix Technology Courses", description: "Web development and digital marketing courses by Ikeh Dominion.", creator: "@tobixtechnology" },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } },
}

interface Course {
  id: string
  title: string
  slug: string
  description: string
  price: number
  duration: string
  level: string
  category: string
  cover_image_url: string
  whatsapp_link: string
  is_published: boolean
  is_featured: boolean
}

export const revalidate = 60

export default async function CoursesPage() {
  const supabase = await createClient()
  const { data: courses } = await supabase
    .from("courses")
    .select("*")
    .eq("is_published", true)
    .order("is_featured", { ascending: false })
    .order("created_at", { ascending: false })

  const allCourses: Course[] = courses || []
  const featured = allCourses.filter((c) => c.is_featured)
  const rest = allCourses.filter((c) => !c.is_featured)

  const levelColor: Record<string, string> = {
    Beginner: "bg-cyan-400/10 text-cyan-400",
    Intermediate: "bg-amber-400/10 text-amber-400",
    Advanced: "bg-rose-400/10 text-rose-400",
  }

  function CourseCard({ course }: { course: Course }) {
    return (
      <div className="bg-slate-900/60 border border-slate-700/50 hover:border-cyan-400/30 rounded-2xl overflow-hidden flex flex-col transition-all duration-300 group">
        {course.cover_image_url ? (
          <div className="h-44 overflow-hidden">
            <img
              src={course.cover_image_url}
              alt={course.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
          </div>
        ) : (
          <div className="h-44 bg-gradient-to-br from-slate-800 to-slate-900 flex items-center justify-center">
            <MonitorPlay size={36} className="text-slate-700" />
          </div>
        )}

        <div className="p-5 flex flex-col flex-1">
          <div className="flex items-center gap-2 mb-3 flex-wrap">
            {course.is_featured && (
              <span className="flex items-center gap-1 text-xs bg-yellow-400/10 text-yellow-400 px-2 py-0.5 rounded-full font-medium">
                <Star size={9} /> Featured
              </span>
            )}
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${levelColor[course.level] ?? "bg-slate-700 text-slate-300"}`}>
              {course.level}
            </span>
            {course.category && (
              <span className="text-xs text-slate-500">{course.category}</span>
            )}
          </div>

          <h2 className="font-bold text-white text-sm leading-snug mb-2 group-hover:text-cyan-400 transition-colors">
            {course.title}
          </h2>

          {course.description && (
            <p className="text-slate-400 text-xs leading-relaxed line-clamp-3 flex-1 mb-4">
              {course.description}
            </p>
          )}

          <div className="flex items-center gap-3 text-slate-500 text-xs mb-4">
            {course.duration && (
              <span className="flex items-center gap-1">
                <Clock size={11} /> {course.duration}
              </span>
            )}
          </div>

          <div className="flex items-center justify-between mt-auto pt-3 border-t border-slate-700/40">
            <span className="text-cyan-400 font-bold text-base">
              {course.price === 0 ? "Free" : `₦${course.price.toLocaleString()}`}
            </span>
            {course.whatsapp_link ? (
              <a
                href={course.whatsapp_link}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 bg-cyan-500 hover:bg-cyan-400 text-slate-900 font-semibold text-xs px-3.5 py-2 rounded-xl transition-colors"
              >
                <MessageCircle size={13} /> Enroll
              </a>
            ) : (
              <Link
                href={`/courses/${course.slug}`}
                className="flex items-center gap-1.5 text-xs text-cyan-400 hover:gap-2.5 transition-all"
              >
                Learn more <ArrowRight size={12} />
              </Link>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#080d17] text-white">
      {/* Top banner ad */}
      <IkehAdBanner variant="banner" adIndex={2} dismissKey="courses-banner-ad" />

      {/* Hero */}
      <section className="relative pt-24 pb-12 px-4 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-cyan-950/20 to-transparent pointer-events-none" />
        <div className="max-w-4xl mx-auto relative text-center">
          <div className="inline-flex items-center gap-2 bg-cyan-400/10 border border-cyan-400/20 text-cyan-400 text-xs font-medium px-3 py-1.5 rounded-full mb-5">
            <MonitorPlay size={12} />
            Tobix Tech Courses
          </div>
          <h1 className="text-3xl md:text-4xl font-bold text-white mb-3 text-balance">
            Level Up Your <span className="text-cyan-400">Skills</span>
          </h1>
          <p className="text-slate-400 max-w-lg mx-auto text-sm leading-relaxed">
            Practical courses in web development and digital marketing — built by Tobix Tech for students and professionals.
          </p>
        </div>
      </section>

      {/* Stats */}
      <section className="max-w-5xl mx-auto px-4 mb-10">
        <div className="grid grid-cols-3 gap-4">
          {[
            { icon: <BookOpen size={18} />, value: `${allCourses.length}`, label: "Courses" },
            { icon: <Users size={18} />, value: "500+", label: "Students" },
            { icon: <Star size={18} />, value: `${featured.length}`, label: "Featured" },
          ].map((stat) => (
            <div key={stat.label} className="bg-slate-900/60 border border-slate-700/40 rounded-2xl p-5 text-center">
              <div className="text-cyan-400 flex justify-center mb-2">{stat.icon}</div>
              <p className="text-white font-bold text-xl">{stat.value}</p>
              <p className="text-slate-500 text-xs mt-0.5">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Courses */}
      <section className="max-w-5xl mx-auto px-4 pb-24 space-y-10">
        {allCourses.length === 0 ? (
          <div className="text-center py-20 text-slate-500">
            <MonitorPlay size={40} className="mx-auto mb-3 opacity-30" />
            <p>No courses available yet. Check back soon.</p>
          </div>
        ) : (
          <>
            {featured.length > 0 && (
              <div>
                <h2 className="text-base font-bold text-white mb-4 flex items-center gap-2">
                  <Star size={15} className="text-yellow-400" /> Featured Courses
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {featured.map((c) => <CourseCard key={c.id} course={c} />)}
                </div>
              </div>
            )}
            {rest.length > 0 && (
              <div>
                <h2 className="text-base font-bold text-white mb-4">All Courses</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {rest.map((c) => <CourseCard key={c.id} course={c} />)}
                </div>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  )
}
