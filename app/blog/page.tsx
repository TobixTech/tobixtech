import Link from "next/link"
import { createClient } from "@/lib/supabase/server"
import { Calendar, BookOpen, ArrowRight, Tag } from "lucide-react"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Blog — Web Development, FUOYE Student Life & Digital Marketing | Tobix Technology",
  description:
    "Read articles on web development, FUOYE student life, digital marketing, and tech from Ikeh Dominion — FUOYE Software Engineering student and founder of Tobix Technology.",
  keywords: [
    "Tobix Technology blog",
    "web development articles Nigeria",
    "FUOYE student blog",
    "digital marketing tips Nigeria",
    "Ikeh Dominion blog",
    "React Next.js tutorials Nigeria",
    "Nigerian developer blog",
  ],
  alternates: { canonical: "https://tobixtech.name.ng/blog" },
  openGraph: {
    type: "website",
    locale: "en_NG",
    url: "https://tobixtech.name.ng/blog",
    siteName: "Tobix Technology",
    title: "Blog — Tobix Technology | Web Dev, FUOYE Life & Digital Marketing",
    description: "Articles on web development, FUOYE student life, digital marketing and more by Ikeh Dominion.",
    images: [{ url: "https://qostiwggpzrf0n5i.public.blob.vercel-storage.com/IMG-20251227-WA0017-5jdzyH4gZ4KQVUzTWq6VB3HXTyHtbN.jpg", width: 1200, height: 630 }],
  },
  twitter: { card: "summary_large_image", title: "Tobix Technology Blog", description: "Articles on web development, FUOYE life, and digital marketing by Ikeh Dominion.", creator: "@tobixtechnology" },
  robots: { index: true, follow: true },
}

interface BlogPost {
  id: string
  title: string
  slug: string
  excerpt: string
  content: string
  cover_image_url: string
  tags: string[]
  published: boolean
  views: number
  created_at: string
}

export const revalidate = 60

export default async function BlogPage() {
  const supabase = await createClient()
  const { data: posts } = await supabase
    .from("blog_posts")
    .select("*")
    .eq("published", true)
    .order("created_at", { ascending: false })

  const blogPosts: BlogPost[] = posts || []

  return (
    <div className="min-h-screen bg-[#080d17] text-white">
      {/* Hero */}
      <section className="relative pt-24 pb-12 px-4 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-cyan-950/20 to-transparent pointer-events-none" />
        <div className="max-w-4xl mx-auto relative text-center">
          <div className="inline-flex items-center gap-2 bg-cyan-400/10 border border-cyan-400/20 text-cyan-400 text-xs font-medium px-3 py-1.5 rounded-full mb-5">
            <BookOpen size={12} />
            Tobix Tech Blog
          </div>
          <h1 className="text-3xl md:text-4xl font-bold text-white mb-3 text-balance">
            Insights, Guides & <span className="text-cyan-400">Student Life</span>
          </h1>
          <p className="text-slate-400 max-w-lg mx-auto text-sm leading-relaxed">
            Articles on web development, FUOYE life, digital skills, and everything built by Tobix Tech.
          </p>
        </div>
      </section>

      {/* Posts */}
      <section className="max-w-5xl mx-auto px-4 pb-24">
        {blogPosts.length === 0 ? (
          <div className="text-center py-20 text-slate-500">
            <BookOpen size={40} className="mx-auto mb-3 opacity-30" />
            <p>No blog posts yet. Check back soon.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {blogPosts.map((post) => (
              <Link
                key={post.id}
                href={`/blog/${post.id}`}
                className="group bg-slate-900/60 border border-slate-700/50 hover:border-cyan-400/30 rounded-2xl overflow-hidden transition-all duration-300 flex flex-col"
              >
                {post.cover_image_url ? (
                  <div className="h-44 overflow-hidden">
                    <img
                      src={post.cover_image_url}
                      alt={post.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                ) : (
                  <div className="h-44 bg-gradient-to-br from-slate-800 to-slate-900 flex items-center justify-center">
                    <BookOpen size={36} className="text-slate-700" />
                  </div>
                )}

                <div className="p-5 flex flex-col flex-1">
                  {post.tags && post.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-3">
                      {post.tags.slice(0, 3).map((tag) => (
                        <span
                          key={tag}
                          className="flex items-center gap-1 text-xs bg-cyan-400/10 text-cyan-400 px-2 py-0.5 rounded-full"
                        >
                          <Tag size={9} />
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}

                  <h2 className="font-bold text-white text-sm leading-snug mb-2 group-hover:text-cyan-400 transition-colors line-clamp-2">
                    {post.title}
                  </h2>

                  {post.excerpt && (
                    <p className="text-slate-400 text-xs leading-relaxed line-clamp-3 flex-1 mb-3">
                      {post.excerpt}
                    </p>
                  )}

                  <div className="flex items-center justify-between mt-auto pt-3 border-t border-slate-700/40">
                    <div className="flex items-center gap-1.5 text-slate-500 text-xs">
                      <Calendar size={11} />
                      {new Date(post.created_at).toLocaleDateString("en-NG", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </div>
                    <span className="flex items-center gap-1 text-xs text-cyan-400 group-hover:gap-2 transition-all">
                      Read <ArrowRight size={12} />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
