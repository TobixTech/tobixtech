/**
 * Related Talk-to-Tobix threads (server component).
 *
 * Renders 3-4 other published posts in the same category, excluding
 * the current one. This is a *huge* SEO multiplier:
 *  1. Google sees internal links between topically-related pages,
 *     which is the strongest signal that the site is a topical
 *     authority on FUOYE student questions.
 *  2. Students who land on one thread from search are one tap away
 *     from another related thread — better dwell time, better rankings.
 *
 * Reads via the request-scoped Supabase server client so RLS applies.
 */

import Link from "next/link"
import { createClient } from "@/lib/supabase/server"
import { MessageCircle, Heart, ArrowRight } from "lucide-react"

interface RelatedPostsProps {
  currentPostId: string
  category: string
  /**
   * Friendly label for the category (e.g. "Accommodation"). Used in
   * the section heading so it reads naturally.
   */
  categoryLabel: string
}

interface Row {
  slug: string
  title: string
  body: string
  comment_count: number
  like_count: number
}

export async function RelatedPosts({
  currentPostId,
  category,
  categoryLabel,
}: RelatedPostsProps) {
  let rows: Row[] = []
  try {
    const supabase = await createClient()
    const { data } = await supabase
      .from("talk_posts")
      .select("slug, title, body, comment_count, like_count")
      .eq("is_published", true)
      .eq("category", category)
      .neq("id", currentPostId)
      .order("created_at", { ascending: false })
      .limit(4)
    rows = (data ?? []) as Row[]
  } catch {
    // Silent — related posts are nice-to-have. Never break the page.
    rows = []
  }

  if (rows.length === 0) return null

  return (
    <section
      aria-labelledby="related-heading"
      className="mt-12 pt-8 border-t border-white/5"
    >
      <div className="flex items-center justify-between gap-3 mb-5">
        <h2
          id="related-heading"
          className="text-base md:text-lg font-bold text-white"
        >
          More on {categoryLabel}
        </h2>
        <Link
          href={`/talk/category/${category}`}
          className="inline-flex items-center gap-1 text-xs font-medium text-cyan-400 hover:text-cyan-300"
        >
          See all <ArrowRight className="h-3 w-3" />
        </Link>
      </div>

      <ul className="grid gap-3 sm:grid-cols-2">
        {rows.map((p) => (
          <li key={p.slug}>
            <Link
              href={`/talk/${p.slug}`}
              className="block bg-[#0f1929] hover:bg-[#13203a] border border-white/8 hover:border-cyan-400/30 rounded-2xl p-4 transition-colors group"
            >
              <h3 className="text-sm font-semibold text-white group-hover:text-cyan-300 leading-snug line-clamp-2 mb-2 text-pretty">
                {p.title}
              </h3>
              <p className="text-xs text-gray-500 leading-relaxed line-clamp-2 mb-3">
                {p.body.slice(0, 140).replace(/\n+/g, " ")}
              </p>
              <div className="flex items-center gap-3 text-[11px] text-gray-500">
                <span className="flex items-center gap-1">
                  <MessageCircle className="h-3 w-3" />
                  {p.comment_count}
                </span>
                <span className="flex items-center gap-1">
                  <Heart className="h-3 w-3" />
                  {p.like_count}
                </span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
