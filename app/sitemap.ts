import type { MetadataRoute } from "next"
import { createClient } from "@/lib/supabase/server"

const BASE = "https://tobixtech.name.ng"

// Photo of Ikeh Dominion — same-origin asset that we want indexed as an
// image in Google. Listing it on the three pages it actually appears on
// (About, About Authority, TobixAI) tells Google Image Search the photo
// is used in three distinct contexts, which is what we need for it to
// surface as multiple results across image search.
const IKEH_PHOTO = `${BASE}/ikeh-dominion.jpg`
const TOBIX_LOGO = `${BASE}/icon.svg?v=3`

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const supabase = await createClient()

  // Fetch published blog posts and courses for dynamic entries
  const [{ data: posts }, { data: courses }] = await Promise.all([
    supabase.from("blog_posts").select("id, created_at, updated_at").eq("published", true),
    supabase.from("courses").select("slug, created_at, updated_at").eq("is_published", true),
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
    { url: `${BASE}/about-authority`, lastModified: NOW, changeFrequency: "monthly", priority: 0.95, images: [IKEH_PHOTO] },
    { url: `${BASE}/projects`, lastModified: NOW, changeFrequency: "monthly", priority: 0.85 },
    { url: `${BASE}/projects/frixtalk`, lastModified: NOW, changeFrequency: "monthly", priority: 0.9 },
    { url: `${BASE}/projects/mobix-tv`, lastModified: NOW, changeFrequency: "monthly", priority: 0.9 },
    { url: `${BASE}/skills`, lastModified: NOW, changeFrequency: "monthly", priority: 0.8 },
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
    { url: `${BASE}/tobix-ai`, lastModified: NOW, changeFrequency: "monthly", priority: 0.8, images: [IKEH_PHOTO, TOBIX_LOGO] },
    { url: `${BASE}/blog`, lastModified: NOW, changeFrequency: "daily", priority: 0.88 },
    { url: `${BASE}/contact`, lastModified: NOW, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE}/become-tutor`, lastModified: NOW, changeFrequency: "monthly", priority: 0.7 },
    // Human-readable HTML sitemap page — helps crawlers & users alike
    { url: `${BASE}/sitemap`, lastModified: NOW, changeFrequency: "weekly", priority: 0.75 },
    // Legal — required for Meta Live mode, Paystack onboarding, and NDPR/GDPR compliance
    { url: `${BASE}/privacy`, lastModified: NOW, changeFrequency: "yearly", priority: 0.6 },
    { url: `${BASE}/data-deletion`, lastModified: NOW, changeFrequency: "yearly", priority: 0.55 },
  ]

  // Dynamic blog posts
  const blogRoutes: MetadataRoute.Sitemap = (posts ?? []).map((post) => ({
    url: `${BASE}/blog/${post.id}`,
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

  return [...staticRoutes, ...blogRoutes, ...courseRoutes]
}
