import Link from "next/link"
import { createClient } from "@/lib/supabase/server"
import { notFound } from "next/navigation"
import { ArrowLeft, Calendar, Tag, Eye } from "lucide-react"
import type { Metadata } from "next"

export const revalidate = 60

const BASE_URL = "https://tobixfuoye.com.ng"
type BlogParams = { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: BlogParams): Promise<Metadata> {
  const { id } = await params
  const supabase = await createClient()
  const { data: post } = await supabase
    .from("blog_posts")
    .select("id, slug, title, excerpt, cover_image_url, published, created_at, updated_at")
    .eq(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id) ? "id" : "slug", id)
    .eq("published", true)
    .maybeSingle()

  if (!post) {
    return { title: "Article not found", robots: { index: false, follow: false } }
  }

  const canonical = `${BASE_URL}/blog/${post.slug || post.id}`
  const description = (post.excerpt || `Read ${post.title} on TobixFuoye, the digital companion for FUOYE students and aspirants.`).slice(0, 160)
  const image = post.cover_image_url || `${BASE_URL}/tbxfuoye.png`

  return {
    title: post.title,
    description,
    alternates: { canonical },
    openGraph: {
      type: "article",
      url: canonical,
      siteName: "TobixFuoye",
      title: post.title,
      description,
      publishedTime: post.created_at,
      modifiedTime: post.updated_at || post.created_at,
      images: [{ url: image, alt: post.title }],
    },
    twitter: { card: "summary_large_image", title: post.title, description, images: [image] },
    robots: { index: true, follow: true },
  }
}

export default async function BlogPostPage({ params }: BlogParams) {
  const { id } = await params
  const supabase = await createClient()

  const { data: post } = await supabase
    .from("blog_posts")
    .select("*")
    .eq(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id) ? "id" : "slug", id)
    .eq("published", true)
    .maybeSingle()

  if (!post) notFound()

  // Increment views (fire and forget)
  supabase
    .from("blog_posts")
    .update({ views: (post.views || 0) + 1 })
    .eq("id", post.id)
    .then(() => {})

  return (
    <div className="min-h-screen bg-[#080d17] text-white">
      <div className="max-w-3xl mx-auto px-4 pt-24 pb-24">
        {/* Back */}
        <Link
          href="/blog"
          className="inline-flex items-center gap-2 text-slate-400 hover:text-white text-sm mb-8 transition-colors"
        >
          <ArrowLeft size={15} /> Back to Blog
        </Link>

        {/* Cover */}
        {post.cover_image_url && (
          <div className="rounded-2xl overflow-hidden mb-8 h-64 md:h-80">
            <img src={post.cover_image_url} alt={post.title} className="w-full h-full object-cover" />
          </div>
        )}

        {/* Tags */}
        {post.tags && post.tags.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-4">
            {post.tags.map((tag: string) => (
              <span key={tag} className="flex items-center gap-1 text-xs bg-cyan-400/10 text-cyan-400 px-2.5 py-1 rounded-full">
                <Tag size={10} /> {tag}
              </span>
            ))}
          </div>
        )}

        {/* Title */}
        <h1 className="text-2xl md:text-3xl font-bold text-white leading-snug mb-4 text-balance">
          {post.title}
        </h1>

        {/* Meta */}
        <div className="flex items-center gap-4 text-slate-500 text-xs mb-8 pb-8 border-b border-slate-700/40">
          <span className="flex items-center gap-1.5">
            <Calendar size={12} />
            {new Date(post.created_at).toLocaleDateString("en-NG", { dateStyle: "long" })}
          </span>
          <span className="flex items-center gap-1.5">
            <Eye size={12} />
            {(post.views || 0).toLocaleString()} views
          </span>
        </div>

        {/* Content */}
        <div className="prose prose-invert prose-sm max-w-none text-slate-300 leading-relaxed space-y-4">
          {post.content.split("\n").map((paragraph: string, i: number) => {
            if (!paragraph.trim()) return null
            return (
              <p key={i} className="text-slate-300 text-sm leading-7">
                {paragraph}
              </p>
            )
          })}
        </div>

        {/* Footer */}
        <div className="mt-12 pt-8 border-t border-slate-700/40">
          <p className="text-slate-500 text-xs text-center">
            Written by{" "}
            <span className="text-cyan-400 font-medium">Tobix Tech</span> — Built by Ikeh Dominion
          </p>
          <div className="flex justify-center mt-4">
            <Link
              href="/blog"
              className="flex items-center gap-2 text-sm text-slate-400 hover:text-white transition-colors"
            >
              <ArrowLeft size={14} /> More articles
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
