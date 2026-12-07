import type { MetadataRoute } from "next"
import { studentGuides } from "@/lib/student-guides"
import { createClient } from "@/lib/supabase/server"
import { loadCourseDirectory } from "@/lib/cbt/course-directory"

const BASE = "https://tobixfuoye.com.ng"

// Photo of Ikeh Dominion — same-origin asset that we want indexed as an
// image in Google. Listing it on the three pages it actually appears on
// (About, About Authority, TobixAI) tells Google Image Search the photo
// is used in three distinct contexts, which is what we need for it to
// surface as multiple results across image search.
const IKEH_PHOTO = `${BASE}/ikeh-dominion.jpg`
const TOBIX_LOGO = `${BASE}/icon.svg?v=3`

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const supabase = await createClient()

  // Fetch published blog posts, courses, AND Talk-to-Tobix threads.
  // Every published Talk post becomes its own indexable URL, so we want
  // Googlebot to discover them within hours of publishing.
  const [{ data: posts }, { data: courses }, { data: talkPosts }, { data: practiceExams }, { data: cbtSets }, fuoyeCourses] = await Promise.all([
    supabase.from("blog_posts").select("id, slug, created_at, updated_at").eq("published", true),
    supabase.from("courses").select("slug, created_at, updated_at").eq("is_published", true),
    supabase
      .from("talk_posts")
      .select("slug, created_at, updated_at")
      .eq("is_published", true),
    supabase.from("practice_exams").select("id,created_at").eq("published",true),
    supabase.from("cbt_exam_sets").select("id,created_at").eq("publish_status","published"),
    loadCourseDirectory().then(directory => directory.fuoyeCourses).catch(() => []),
  ])

  const NOW = new Date()
  const staticRoutes: MetadataRoute.Sitemap = [
    // Highest priority — FUOYE pages (most searched)
    // Include Ikeh's photo on the homepage too so it shows up alongside
    // branded "Tobix Technology" queries in Google Images.
    { url: BASE, lastModified: NOW, changeFrequency: "daily", priority: 1.0, images: [IKEH_PHOTO, TOBIX_LOGO] },
    { url: `${BASE}/accommodation`, lastModified: NOW, changeFrequency: "daily", priority: 0.99 },
    { url: `${BASE}/admission`, lastModified: NOW, changeFrequency: "weekly", priority: 0.98 },
    { url: `${BASE}/jamb-guide`, lastModified: NOW, changeFrequency: "weekly", priority: 0.97 },
    // Personal brand & authority — include Ikeh's photo as a sitemap image
    // so Google picks it up as the feature image of each of these pages.
    { url: `${BASE}/about`, lastModified: NOW, changeFrequency: "monthly", priority: 0.9, images: [IKEH_PHOTO] },
    // Courses (monetization)
    { url: `${BASE}/courses`, lastModified: NOW, changeFrequency: "weekly", priority: 0.95 },
    { url: `${BASE}/courses/google-ads-mastery`, lastModified: NOW, changeFrequency: "monthly", priority: 0.85 },
    { url: `${BASE}/courses/meta-facebook-ads`, lastModified: NOW, changeFrequency: "monthly", priority: 0.85 },
    { url: `${BASE}/courses/tiktok-ads-mastery`, lastModified: NOW, changeFrequency: "monthly", priority: 0.85 },
    { url: `${BASE}/courses/pinterest-ads-pro`, lastModified: NOW, changeFrequency: "monthly", priority: 0.82 },
    { url: `${BASE}/courses/snapchat-ads-advanced`, lastModified: NOW, changeFrequency: "monthly", priority: 0.82 },
    { url: `${BASE}/courses/react-nextjs-bootcamp`, lastModified: NOW, changeFrequency: "monthly", priority: 0.85 },
    { url: `${BASE}/courses/web-development-fundamentals`, lastModified: NOW, changeFrequency: "monthly", priority: 0.85 },
    // Community / FUOYE tools
    { url: `${BASE}/community`, lastModified: NOW, changeFrequency: "weekly", priority: 0.85 },
    { url: `${BASE}/exam-practice`, lastModified: NOW, changeFrequency: "daily", priority: 0.9 },
    { url: `${BASE}/unibix`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${BASE}/review-support`, changeFrequency: "monthly", priority: 0.65 },
    { url: `${BASE}/advertise`, lastModified: NOW, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE}/study-resources`, lastModified: NOW, changeFrequency: "daily", priority: 0.9 },
    // Talk to Tobix — community board index page. Individual threads are
    // appended below as dynamic entries.
    { url: `${BASE}/talk`, lastModified: NOW, changeFrequency: "hourly", priority: 0.95 },
    // Talk-to-Tobix category landing pages — each one is its own indexable
    // hub for the long-tail query "FUOYE <topic>" (e.g. "FUOYE admission",
    // "FUOYE accommodation"). Keeping them at high priority so Google
    // indexes them ahead of individual threads.
    { url: `${BASE}/talk/category/admission`, lastModified: NOW, changeFrequency: "daily", priority: 0.9 },
    { url: `${BASE}/talk/category/accommodation`, lastModified: NOW, changeFrequency: "daily", priority: 0.9 },
    { url: `${BASE}/talk/category/jamb`, lastModified: NOW, changeFrequency: "daily", priority: 0.9 },
    { url: `${BASE}/talk/category/courses`, lastModified: NOW, changeFrequency: "daily", priority: 0.88 },
    { url: `${BASE}/talk/category/student-life`, lastModified: NOW, changeFrequency: "daily", priority: 0.88 },
    { url: `${BASE}/talk/category/general`, lastModified: NOW, changeFrequency: "daily", priority: 0.85 },
    // FAQ — high-leverage rich-result page for long-tail student queries.
    { url: `${BASE}/faq`, lastModified: NOW, changeFrequency: "weekly", priority: 0.92 },
    { url: `${BASE}/tobix-ai`, lastModified: NOW, changeFrequency: "monthly", priority: 0.8, images: [IKEH_PHOTO, TOBIX_LOGO] },
    { url: `${BASE}/blog`, lastModified: NOW, changeFrequency: "daily", priority: 0.88 },
    { url: `${BASE}/contact`, lastModified: NOW, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE}/become-tutor`, lastModified: NOW, changeFrequency: "monthly", priority: 0.7 },
    // Human-readable HTML sitemap page — helps crawlers & users alike
    { url: `${BASE}/sitemap`, lastModified: NOW, changeFrequency: "weekly", priority: 0.75 },
    // Legal — required for Meta Live mode, Paystack onboarding, and NDPR/GDPR compliance
    { url: `${BASE}/guides`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${BASE}/terms`, changeFrequency: "yearly", priority: 0.6 },
    { url: `${BASE}/disclaimer`, changeFrequency: "yearly", priority: 0.6 },
    { url: `${BASE}/editorial-policy`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${BASE}/privacy`, lastModified: NOW, changeFrequency: "yearly", priority: 0.6 },
    { url: `${BASE}/data-deletion`, lastModified: NOW, changeFrequency: "yearly", priority: 0.55 },
  ]

  // Dynamic blog posts
  const blogRoutes: MetadataRoute.Sitemap = (posts ?? []).map((post) => ({
    url: `${BASE}/blog/${post.slug || post.id}`,
    lastModified: new Date(post.updated_at ?? post.created_at),
    changeFrequency: "weekly" as const,
    priority: 0.82,
  }))

  // Dynamic courses from DB
  const courseRoutes: MetadataRoute.Sitemap = (courses ?? [])
    .filter((c) => c.slug)
    .map((course) => ({
      url: `${BASE}/courses/${course.slug}`,
      lastModified: new Date(course.updated_at ?? course.created_at),
      changeFrequency: "monthly" as const,
      priority: 0.8,
    }))

  // Dynamic Talk-to-Tobix threads. High `changeFrequency` because every
  // new comment updates the thread and we want Google to recrawl daily.
  const talkRoutes: MetadataRoute.Sitemap = (talkPosts ?? [])
    .filter((p) => p.slug)
    .map((post) => ({
      url: `${BASE}/talk/${post.slug}`,
      lastModified: new Date(post.updated_at ?? post.created_at),
      changeFrequency: "daily" as const,
      priority: 0.86,
    }))

  // Only canonical public exam description pages are indexed. The actual test/session routes stay private.
  const examIds = new Set<string>()
  const examRoutes: MetadataRoute.Sitemap = [...(practiceExams ?? []), ...(cbtSets ?? [])].flatMap(exam => {
    if (examIds.has(exam.id)) return []
    examIds.add(exam.id)
    return [{ url: `${BASE}/exam-practice/exams/${exam.id}`, lastModified: new Date(exam.created_at), changeFrequency: "weekly" as const, priority: 0.79 }]
  })
  const guideRoutes: MetadataRoute.Sitemap = studentGuides.map(g=>({url:`${BASE}/guides/${g.slug}`,changeFrequency:"monthly",priority:0.8}))
  const practiceCourseRoutes: MetadataRoute.Sitemap = fuoyeCourses.map(({ slug }) => ({
    url: `${BASE}/exam-practice/course/${slug}`,
    changeFrequency: "weekly",
  }))
  return [...staticRoutes, ...guideRoutes, ...blogRoutes, ...courseRoutes, ...talkRoutes, ...practiceCourseRoutes, ...examRoutes]
}
