import type { MetadataRoute } from "next"
import { createClient } from "@/lib/supabase/server"

const BASE = "https://tobixtech.name.ng"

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
    { url: BASE, lastModified: NOW, changeFrequency: "daily", priority: 1.0 },
    { url: `${BASE}/accommodation`, lastModified: NOW, changeFrequency: "daily", priority: 0.99 },
    { url: `${BASE}/admission`, lastModified: NOW, changeFrequency: "weekly", priority: 0.98 },
    { url: `${BASE}/jamb-guide`, lastModified: NOW, changeFrequency: "weekly", priority: 0.97 },
    // Personal brand & authority
    { url: `${BASE}/about`, lastModified: NOW, changeFrequency: "monthly", priority: 0.9 },
    { url: `${BASE}/about-authority`, lastModified: NOW, changeFrequency: "monthly", priority: 0.95 },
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
    { url: `${BASE}/tobix-ai`, lastModified: NOW, changeFrequency: "monthly", priority: 0.8 },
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
