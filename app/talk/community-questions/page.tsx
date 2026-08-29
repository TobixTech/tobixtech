import Link from "next/link"
import type { Metadata } from "next"
import { createClient } from "@/lib/supabase/server"
import { MessageCircle, ArrowRight, Sparkles, Users, Star } from "lucide-react"

const BASE_URL = "https://tobixfuoye.com.ng"

export const metadata: Metadata = {
  title: "Community Questions — Real Student Questions Answered by Tobix",
  description:
    "Browse popular questions from FUOYE students that Tobix has turned into full posts. Get answers about admission, cut-off marks, accommodation, and campus life.",
  alternates: { canonical: `${BASE_URL}/talk/community-questions` },
}

export const dynamic = "force-dynamic"

interface FeaturedComment {
  id: string
  body: string
  display_name: string
  like_count: number
  created_at: string
  featured_at: string
  is_tobix_reply: boolean
  post_id: string
  talk_posts: {
    id: string
    slug: string
    title: string
    category: string
  } | null
}

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime()
  const m = Math.floor(diff / 60_000)
  if (m < 1) return "just now"
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  const d = Math.floor(h / 24)
  if (d < 7) return `${d}d ago`
  return new Date(iso).toLocaleDateString("en-NG", { day: "numeric", month: "short" })
}

export default async function CommunityQuestionsPage() {
  const supabase = await createClient()

  const { data: featuredComments } = await supabase
    .from("talk_comments")
    .select(`
      id,
      body,
      display_name,
      like_count,
      created_at,
      featured_at,
      is_tobix_reply,
      post_id,
      talk_posts (
        id,
        slug,
        title,
        category
      )
    `)
    .eq("is_featured", true)
    .order("featured_at", { ascending: false })
    .limit(50)

  const comments = (featuredComments ?? []) as unknown as FeaturedComment[]

  return (
    <div className="min-h-screen bg-[#080d17] text-white pt-20">
      {/* Hero */}
      <section className="relative px-4 md:px-12 lg:px-24 py-14 md:py-20 overflow-hidden border-b border-white/5">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-amber-500/5 rounded-full blur-[120px] pointer-events-none" />
        <div className="max-w-5xl mx-auto relative">
          <Link
            href="/talk"
            className="inline-flex items-center gap-2 text-slate-400 hover:text-white text-sm mb-6 transition-colors"
          >
            <ArrowRight className="w-4 h-4 rotate-180" />
            Back to Talk
          </Link>

          <div className="flex items-center gap-3 mb-5">
            <div className="h-px w-10 bg-amber-400" />
            <span className="text-amber-400 text-xs font-semibold tracking-widest uppercase">
              Featured by Tobix
            </span>
          </div>
          <h1 className="text-3xl md:text-5xl font-bold leading-tight tracking-tight text-pretty mb-5">
            Community{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-orange-400">
              Questions
            </span>
          </h1>
          <p className="text-gray-400 text-sm md:text-base leading-relaxed max-w-2xl">
            These are real questions from FUOYE students that Tobix found helpful and
            featured. Each question links to a full post with a detailed answer.
          </p>
        </div>
      </section>

      {/* Questions list */}
      <section className="px-4 md:px-12 lg:px-24 py-10 md:py-14">
        <div className="max-w-5xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg md:text-xl font-bold flex items-center gap-2">
              <Users className="h-4 w-4 text-amber-400" />
              {comments.length} featured {comments.length === 1 ? "question" : "questions"}
            </h2>
          </div>

          {comments.length === 0 ? (
            <div className="bg-[#0f1929] border border-white/8 rounded-2xl p-12 text-center">
              <Star className="w-10 h-10 text-slate-600 mx-auto mb-3" />
              <p className="text-gray-400 text-sm mb-2">No featured questions yet</p>
              <p className="text-gray-500 text-xs">
                When Tobix features a helpful comment, it will appear here.
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {comments.map((comment) => (
                <li key={comment.id}>
                  <Link
                    href={comment.talk_posts ? `/talk/${comment.talk_posts.slug}` : "/talk"}
                    className="group block bg-[#0f1929] hover:bg-[#121e30] border border-white/8 hover:border-amber-400/30 rounded-2xl p-5 md:p-6 transition-all"
                  >
                    <div className="flex items-start gap-4">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-500/20 to-orange-500/20 border border-amber-400/30 flex items-center justify-center shrink-0">
                        <MessageCircle className="w-4 h-4 text-amber-400" />
                      </div>
                      <div className="flex-1 min-w-0 space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1 text-amber-400 bg-amber-400/10 border border-amber-400/20 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full">
                            <Star className="h-2.5 w-2.5" /> Featured
                          </span>
                          <span className="text-gray-600 text-xs">
                            Asked by {comment.display_name || "Anonymous"} · {timeAgo(comment.created_at)}
                          </span>
                        </div>

                        <p className="text-white text-sm md:text-base leading-relaxed">
                          {comment.body}
                        </p>

                        {comment.talk_posts && (
                          <div className="flex items-center gap-2 pt-1">
                            <span className="text-xs text-slate-500">Answered in:</span>
                            <span className="text-cyan-400 text-xs font-medium group-hover:underline">
                              {comment.talk_posts.title}
                            </span>
                            <ArrowRight className="w-3 h-3 text-cyan-400" />
                          </div>
                        )}

                        <div className="flex items-center gap-4 pt-1 text-xs text-gray-500">
                          <span>{comment.like_count} likes</span>
                          {comment.featured_at && (
                            <span>Featured {timeAgo(comment.featured_at)}</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* CTA */}
      <section className="px-4 md:px-12 lg:px-24 py-12 border-t border-white/5">
        <div className="max-w-3xl mx-auto text-center space-y-4">
          <h3 className="text-xl md:text-2xl font-bold">Have a question?</h3>
          <p className="text-gray-400 text-sm">
            Drop your question as a comment on any{" "}
            <Link href="/talk" className="text-cyan-400 hover:underline">
              Talk post
            </Link>
            . If it&apos;s helpful, Tobix might feature it here!
          </p>
        </div>
      </section>
    </div>
  )
}
