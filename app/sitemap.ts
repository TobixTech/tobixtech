import type { MetadataRoute } from "next"
import { createClient } from "@/lib/supabase/server"
import { listPublishedExams } from "@/lib/exam-practice"
import { loadCbtCatalog } from "@/lib/cbt/catalog"

const BASE = "https://tobixfuoye.com.ng"

// Photo of Ikeh Dominion — same-origin asset that we want indexed as an
// image in Google. Listing it on the three pages it actually appears on
// (About, About Authority, TobixAI) tells Google Image Search the photo
// is used in three distinct contexts, which is what we need for it to
// surface as multiple results across image search.
const IKEH_PHOTO = `${BASE}/ikeh-dominion.jpg`
const TOBIX_LOGO = `${BASE}/icon.svg?v=3`

export const revalidate = 300

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const supabase = await createClient()

  // Fetch published blog posts, courses, AND Talk-to-Tobix threads.
  // Every published Talk post becomes its own indexable URL, so we want
  // Googlebot to discover them within hours of publishing.
  const [{ data: posts }, { data: courses }, { data: talkPosts }] = await Promise.all([
    supabase.from("blog_posts").select("id, slug, created_at, updated_at").eq("published", true),
    supabase.from("courses").select("slug, created_at, updated_at").eq("is_published", true),
    supabase
      .from("talk_posts")
      .select("slug, created_at, updated_at")
      .eq("is_published", true),
  ])

  const NOW = new Date()
  const staticRoutes: MetadataRoute.Sitemap = [
    // Highest priority — FUOYE pages (most searched)
    // Include Ikeh's photo on the homepage too so it shows up alongside
    // branded "Tobix Technology" queries in Google Images.
    { url: BASE, changeFrequency: "daily", priority: 1.0, images: [IKEH_PHOTO, TOBIX_LOGO] },
    { url: `${BASE}/accommodation`, changeFrequency: "daily", priority: 0.99 },
    { url: `${BASE}/admission`, changeFrequency: "weekly", priority: 0.98 },
    { url: `${BASE}/jamb-guide`, changeFrequency: "weekly", priority: 0.97 },
    // Personal brand & authority — include Ikeh's photo as a sitemap image
    // so Google picks it up as the feature image of each of these pages.
    { url: `${BASE}/about`, changeFrequency: "monthly", priority: 0.9, images: [IKEH_PHOTO] },
    { url: `${BASE}/about-authority`, changeFrequency: "monthly", priority: 0.95, images: [IKEH_PHOTO] },
    { url: `${BASE}/projects`, changeFrequency: "monthly", priority: 0.85 },
    { url: `${BASE}/projects/frixtalk`, changeFrequency: "monthly", priority: 0.9 },
    { url: `${BASE}/projects/mobix-tv`, changeFrequency: "monthly", priority: 0.9 },
    { url: `${BASE}/skills`, changeFrequency: "monthly", priority: 0.8 },
    // Courses (monetization)
    { url: `${BASE}/courses`, changeFrequency: "weekly", priority: 0.95 },
    { url: `${BASE}/courses/google-ads-mastery`, changeFrequency: "monthly", priority: 0.85 },
    { url: `${BASE}/courses/meta-facebook-ads`, changeFrequency: "monthly", priority: 0.85 },
    { url: `${BASE}/courses/tiktok-ads-mastery`, changeFrequency: "monthly", priority: 0.85 },
    { url: `${BASE}/courses/pinterest-ads-pro`, changeFrequency: "monthly", priority: 0.82 },
    { url: `${BASE}/courses/snapchat-ads-advanced`, changeFrequency: "monthly", priority: 0.82 },
    { url: `${BASE}/courses/react-nextjs-bootcamp`, changeFrequency: "monthly", priority: 0.85 },
    { url: `${BASE}/courses/web-development-fundamentals`, changeFrequency: "monthly", priority: 0.85 },
    // Community / FUOYE tools
    { url: `${BASE}/community`, changeFrequency: "weekly", priority: 0.85 },
    { url: `${BASE}/exam-practice`, changeFrequency: "daily", priority: 0.9 },
    { url: `${BASE}/study-resources`, changeFrequency: "daily", priority: 0.9 },
    { url: `${BASE}/student-tools`, changeFrequency: "monthly", priority: 0.75 },
    // Talk to Tobix — community board index page. Individual threads are
    // appended below as dynamic entries.
    { url: `${BASE}/talk`, changeFrequency: "hourly", priority: 0.95 },
    // Talk-to-Tobix category landing pages — each one is its own indexable
    // hub for the long-tail query "FUOYE <topic>" (e.g. "FUOYE admission",
    // "FUOYE accommodation"). Keeping them at high priority so Google
    // indexes them ahead of individual threads.
    { url: `${BASE}/talk/category/admission`, changeFrequency: "daily", priority: 0.9 },
    { url: `${BASE}/talk/category/accommodation`, changeFrequency: "daily", priority: 0.9 },
    { url: `${BASE}/talk/category/jamb`, changeFrequency: "daily", priority: 0.9 },
    { url: `${BASE}/talk/category/courses`, changeFrequency: "daily", priority: 0.88 },
    { url: `${BASE}/talk/category/student-life`, changeFrequency: "daily", priority: 0.88 },
    { url: `${BASE}/talk/category/general`, changeFrequency: "daily", priority: 0.85 },
    // FAQ — high-leverage rich-result page for long-tail student queries.
    { url: `${BASE}/faq`, changeFrequency: "weekly", priority: 0.92 },
    { url: `${BASE}/tobix-ai`, changeFrequency: "monthly", priority: 0.8, images: [IKEH_PHOTO, TOBIX_LOGO] },
    { url: `${BASE}/blog`, changeFrequency: "daily", priority: 0.88 },
    { url: `${BASE}/contact`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE}/become-tutor`, changeFrequency: "monthly", priority: 0.7 },
    // Human-readable HTML sitemap page — helps crawlers & users alike
    { url: `${BASE}/sitemap`, changeFrequency: "weekly", priority: 0.75 },
    // Legal — required for Meta Live mode, Paystack onboarding, and NDPR/GDPR compliance
    { url: `${BASE}/privacy`, changeFrequency: "yearly", priority: 0.6 },
    { url: `${BASE}/data-deletion`, changeFrequency: "yearly", priority: 0.55 },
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

  // Crawlable exam INFO pages only. Never expose actual exam sessions,
  // answer sheets, drafts or zero-question sets to search engines.
  // Frozen published exams remain discoverable as an honest semester archive.
  const [classicResult,catalogResult]=await Promise.allSettled([
    listPublishedExams(),loadCbtCatalog(),
  ])
  if(classicResult.status==="rejected")console.error("[sitemap] Classic exam listings unavailable",classicResult.reason)
  if(catalogResult.status==="rejected")console.error("[sitemap] CBT course listings unavailable",catalogResult.reason)

  const classicExamRoutes:MetadataRoute.Sitemap=(classicResult.status==="fulfilled"?classicResult.value:[])
    .map(exam=>({
      url:`${BASE}/exam-practice/exams/${exam.id}`,
      changeFrequency:"weekly" as const,
      priority:0.79,
    }))
  const catalog=catalogResult.status==="fulfilled"?catalogResult.value:null
  const studyCourseRoutes:MetadataRoute.Sitemap=(catalog?.courses??[])
    .filter(course=>course.sets.some(set=>set.question_count>0))
    .map(course=>({
      url:`${BASE}/exam-practice/course/${course.id}`,
      changeFrequency:"weekly" as const,
      priority:0.8,
    }))
  const setRoutes:MetadataRoute.Sitemap=(catalog?.mode==="cbt"?catalog.courses:[])
    .flatMap(course=>course.sets.filter(set=>!set.legacy && set.question_count>0).map(set=>({
      url:`${BASE}/exam-practice/sets/${set.id}`,
      changeFrequency:"weekly" as const,
      priority:0.78,
    })))
  return [...staticRoutes,...blogRoutes,...courseRoutes,...talkRoutes,
    ...classicExamRoutes,...studyCourseRoutes,...setRoutes]
}
