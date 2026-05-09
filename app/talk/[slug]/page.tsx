import Link from "next/link"
import Image from "next/image"
import { notFound } from "next/navigation"
import type { Metadata } from "next"
import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"
import {
  ArrowLeft,
  MessageCircle,
  Heart,
  Eye,
  Pin,
  Calendar,
  Clock,
} from "lucide-react"
import { BreadcrumbLd } from "@/components/seo/json-ld"
import Script from "next/script"
import { CommentSection } from "@/components/talk/comment-section"
import { MarkThreadNotificationsRead } from "@/components/talk/mark-notifications-read"
import { ShareButton } from "@/components/talk/share-button"
import { RelatedPosts } from "@/components/talk/related-posts"
import { PostBody } from "@/components/talk/post-body"

const BASE_URL = "https://tobixfuoye.com.ng"

interface TalkPostRow {
  id: string
  slug: string
  title: string
  body: string
  category: string
  tags: string[]
  cover_image_url: string | null
  is_pinned: boolean
  views: number
  comment_count: number
  like_count: number
  created_at: string
  updated_at: string
}

interface TalkCommentRow {
  id: string
  post_id: string
  parent_comment_id: string | null
  user_id: string
  display_name: string
  body: string
  is_tobix_reply: boolean
  like_count: number
  created_at: string
}

const CATEGORY_META: Record<string, { label: string; color: string; bg: string; border: string }> = {
  admission:     { label: "Admission",     color: "text-sky-400",   bg: "bg-sky-400/10",   border: "border-sky-400/20"   },
  accommodation: { label: "Accommodation", color: "text-cyan-400",  bg: "bg-cyan-400/10",  border: "border-cyan-400/20"  },
  jamb:          { label: "JAMB",          color: "text-teal-400",  bg: "bg-teal-400/10",  border: "border-teal-400/20"  },
  career:        { label: "Career",        color: "text-amber-400", bg: "bg-amber-400/10", border: "border-amber-400/20" },
  campus:        { label: "Campus Life",   color: "text-green-400", bg: "bg-green-400/10", border: "border-green-400/20" },
  general:       { label: "General",       color: "text-slate-300", bg: "bg-slate-500/10", border: "border-slate-500/20" },
}

// Render this page on every request. We MUST be dynamic because we
// read auth cookies via createClient() to personalize comments and
// like-state. Mixing `revalidate` (which signals "static + ISR") with
// `cookies()` was the cause of the DYNAMIC_SERVER_USAGE crash that
// 500'd every Talk thread (e.g.
// /talk/fuoye-cut-off-mark-2026-2027-departments). Forcing dynamic
// also means new comments / likes appear instantly with no 30s stale
// window — the right tradeoff for a live forum.
export const dynamic = "force-dynamic"

// Build per-post metadata so each thread has its own crawlable title /
// description / canonical URL — the foundation of long-tail SEO.
export async function generateMetadata(
  { params }: { params: Promise<{ slug: string }> },
): Promise<Metadata> {
  const { slug } = await params
  const supabase = await createClient()
  const { data } = await supabase
    .from("talk_posts")
    .select("title, body, tags, category, cover_image_url, created_at, updated_at")
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle()

  if (!data) {
    return { title: "Post not found", robots: { index: false, follow: false } }
  }

  const description = data.body.slice(0, 160).replace(/\n+/g, " ")
  return {
    title: `${data.title} | Talk to Tobix`,
    description,
    keywords: [...(data.tags ?? []), "FUOYE", "Tobix", "FUOYE community", "FUOYE Q&A"],
    alternates: { canonical: `${BASE_URL}/talk/${slug}` },
    openGraph: {
      title: data.title,
      description,
      url: `${BASE_URL}/talk/${slug}`,
      type: "article",
      publishedTime: data.created_at,
      modifiedTime: data.updated_at,
      images: data.cover_image_url ? [{ url: data.cover_image_url }] : undefined,
    },
    twitter: { card: "summary_large_image", title: data.title, description },
    robots: { index: true, follow: true },
  }
}

// Pre-render all known posts at build/runtime.
export async function generateStaticParams() {
  try {
    const supabase = await createClient()
    const { data } = await supabase
      .from("talk_posts")
      .select("slug")
      .eq("is_published", true)
      .limit(200)
    return (data ?? []).map((p) => ({ slug: p.slug }))
  } catch {
    return []
  }
}

export default async function TalkPostPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params

  // Wrap the post fetch defensively. Any DB / network / env issue here
  // should surface as a clean 404 (with our branded not-found page) —
  // NEVER as a 500. This was the cause of the
  // /talk/cheapest-accommodation-near-fuoye-2026 → 500 incident: the
  // slug didn't exist but a downstream throw turned 404 into 500.
  let post: TalkPostRow | null = null
  try {
    const supabase = await createClient()
    const { data, error } = await supabase
      .from("talk_posts")
      .select(
        "id, slug, title, body, category, tags, cover_image_url, is_pinned, views, comment_count, like_count, created_at, updated_at",
      )
      .eq("slug", slug)
      .eq("is_published", true)
      .maybeSingle<TalkPostRow>()
    if (error) {
      console.log("[v0] talk slug fetch error:", error.message)
    }
    post = data ?? null
  } catch (e) {
    console.log("[v0] talk slug fetch threw:", (e as Error)?.message)
    post = null
  }

  if (!post) notFound()

  // From here on we have a non-null post. Re-create the request-scoped
  // supabase client for the remaining auth-aware reads.
  const supabase = await createClient()

  // Bump view counter (fire-and-forget, never block render). Service role
  // bypass RLS — view-counting is a low-trust write that just increments.
  try {
    const svc = createServiceClient()
    await svc.from("talk_posts").update({ views: post.views + 1 }).eq("id", post.id)
  } catch {
    // ignore — never block page render on a counter failure
  }

  // Comments are non-critical — if they fail, we still render the post
  // body. Empty array is the safe fallback.
  let comments: TalkCommentRow[] = []
  try {
    const { data: rawComments } = await supabase
      .from("talk_comments")
      .select(
        "id, post_id, parent_comment_id, user_id, display_name, body, is_tobix_reply, like_count, created_at",
      )
      .eq("post_id", post.id)
      .eq("is_hidden", false)
      .order("created_at", { ascending: true })
      .limit(500)
    comments = (rawComments ?? []) as TalkCommentRow[]
  } catch (e) {
    console.log("[v0] talk comments fetch threw:", (e as Error)?.message)
  }

  // Get current user (anonymous read is allowed) so we can pre-mark
  // their already-liked comments and post. Wrap in try/catch — auth
  // failures should never break a public read.
  let user: Awaited<ReturnType<typeof supabase.auth.getUser>>["data"]["user"] = null
  try {
    const { data } = await supabase.auth.getUser()
    user = data.user
  } catch {
    user = null
  }

  let likedPost = false
  const likedComments: string[] = []
  if (user) {
    try {
      const { data: likes } = await supabase
        .from("talk_likes")
        .select("post_id, comment_id")
        .eq("user_id", user.id)
      for (const l of likes ?? []) {
        if (l.post_id === post.id) likedPost = true
        if (l.comment_id) likedComments.push(l.comment_id)
      }
    } catch {
      // ignore — render without like state
    }
  }

  const meta = CATEGORY_META[post.category] ?? CATEGORY_META.general
  const publishedDate = new Date(post.created_at).toLocaleDateString("en-NG", {
    day: "numeric",
    month: "long",
    year: "numeric",
  })
  // Reading time: avg adult reads ~225 wpm; we round up to give an
  // honest "you'll spend ~3 min here" cue without underselling.
  const wordCount = post.body.trim().split(/\s+/).filter(Boolean).length
  const readingMinutes = Math.max(1, Math.ceil(wordCount / 225))
  const shareUrl = `${BASE_URL}/talk/${post.slug}`

  return (
    <>
      <BreadcrumbLd
        items={[
          { name: "Home", url: BASE_URL },
          { name: "Talk to Tobix", url: `${BASE_URL}/talk` },
          { name: post.title, url: `${BASE_URL}/talk/${post.slug}` },
        ]}
      />

      {/* DiscussionForumPosting schema — Google's 2024 forum rich result.
          Each comment is a Comment entity with author + dateCreated. */}
      <Script
        id="schema-discussion"
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "DiscussionForumPosting",
            "@id": `${BASE_URL}/talk/${post.slug}#thread`,
            headline: post.title,
            articleBody: post.body,
            url: `${BASE_URL}/talk/${post.slug}`,
            datePublished: post.created_at,
            dateModified: post.updated_at,
            author: {
              "@type": "Person",
              name: "Ikeh Dominion (Tobix)",
              url: `${BASE_URL}/about`,
            },
            interactionStatistic: [
              {
                "@type": "InteractionCounter",
                interactionType: "https://schema.org/CommentAction",
                userInteractionCount: post.comment_count,
              },
              {
                "@type": "InteractionCounter",
                interactionType: "https://schema.org/LikeAction",
                userInteractionCount: post.like_count,
              },
              {
                "@type": "InteractionCounter",
                interactionType: "https://schema.org/ViewAction",
                userInteractionCount: post.views,
              },
            ],
            comment: comments.slice(0, 100).map((c) => ({
              "@type": "Comment",
              text: c.body,
              dateCreated: c.created_at,
              author: {
                "@type": "Person",
                name: c.is_tobix_reply ? "Ikeh Dominion (Tobix)" : c.display_name,
              },
            })),
          }),
        }}
      />

      <div className="min-h-screen bg-[#080d17] text-white pt-20">
        <article className="max-w-3xl mx-auto px-4 md:px-6 py-8 md:py-12">
          {/* Back link */}
          <Link
            href="/talk"
            className="inline-flex items-center gap-1.5 text-cyan-400 hover:text-cyan-300 text-sm font-medium mb-6"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Talk
          </Link>

          {/* Header */}
          <header className="space-y-4 mb-8">
            <div className="flex flex-wrap items-center gap-2">
              {post.is_pinned && (
                <span className="inline-flex items-center gap-1 text-amber-400 bg-amber-400/10 border border-amber-400/20 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full">
                  <Pin className="h-2.5 w-2.5" /> Pinned
                </span>
              )}
              <Link
                href={`/talk/category/${post.category}`}
                className={`${meta.bg} ${meta.color} border ${meta.border} text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full hover:brightness-125 transition-all`}
              >
                {meta.label}
              </Link>
            </div>

            <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold leading-tight text-pretty">
              {post.title}
            </h1>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-gray-500">
              <span className="flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5" />
                {publishedDate}
              </span>
              <span className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" />
                {readingMinutes} min read
              </span>
              <span className="flex items-center gap-1.5">
                <Eye className="h-3.5 w-3.5" />
                {(post.views + 1).toLocaleString()} views
              </span>
              <span className="flex items-center gap-1.5">
                <MessageCircle className="h-3.5 w-3.5" />
                {post.comment_count} replies
              </span>
              <span className="flex items-center gap-1.5">
                <Heart className="h-3.5 w-3.5" />
                {post.like_count} likes
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 pt-3 border-t border-white/5">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-full bg-cyan-400/10 border border-cyan-400/20 flex items-center justify-center shrink-0">
                  <span className="text-cyan-400 font-bold text-sm">T</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-white text-sm font-semibold truncate">Ikeh Dominion (Tobix)</p>
                  <p className="text-gray-500 text-xs truncate">
                    FUOYE Software Engineering · Founder, Tobix Tech
                  </p>
                </div>
              </div>
              {/* Share button — Web Share API on mobile, clipboard on desktop. */}
              <ShareButton title={post.title} url={shareUrl} />
            </div>
          </header>

          {/* Cover image hero — only when the post has one. We use a
              wide aspect ratio that crops nicely on every device and
              add a soft cyan glow so it feels like part of the page,
              not a generic stock-photo block. */}
          {post.cover_image_url && (
            <figure className="relative -mx-4 md:mx-0 mb-8 md:rounded-3xl overflow-hidden bg-[#0f1929] border-y md:border border-white/8">
              <div className="relative aspect-[16/9]">
                <Image
                  src={post.cover_image_url}
                  alt={post.title}
                  fill
                  sizes="(min-width: 768px) 768px, 100vw"
                  priority
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#080d17]/60 via-transparent to-transparent" />
              </div>
            </figure>
          )}

          {/* Body — rendered through PostBody so editorial Markdown
              (headings, bold, lists, internal links, blockquotes) gets
              real semantic HTML. This is critical for SEO: Google needs
              proper H2/H3 structure to surface featured snippets, and
              for accessibility (screen readers announce list/heading
              landmarks correctly). XSS-safe — never uses
              dangerouslySetInnerHTML. */}
          <div className="max-w-none mb-10 text-[15px] md:text-base">
            <PostBody body={post.body} />
          </div>

          {/* Tags */}
          {post.tags?.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mb-10 pb-8 border-b border-white/5">
              {post.tags.map((t) => (
                <span
                  key={t}
                  className="text-xs text-gray-400 bg-white/4 border border-white/8 px-2.5 py-1 rounded-full"
                >
                  #{t}
                </span>
              ))}
            </div>
          )}

          {/* Mark any "Tobix replied" notifications for this thread
              as read in the background (no-op for signed-out users). */}
          <MarkThreadNotificationsRead postId={post.id} />

          {/* Comments + likes (client) */}
          <CommentSection
            postId={post.id}
            postSlug={post.slug}
            initialComments={comments}
            initialLikedPost={likedPost}
            initialLikedComments={likedComments}
            initialPostLikeCount={post.like_count}
            currentUserId={user?.id ?? null}
            currentUserDisplayName={
              user?.user_metadata?.display_name ??
              user?.user_metadata?.full_name ??
              user?.email?.split("@")[0] ??
              null
            }
          />

          {/* Related threads — same category, excluding this one.
              Massive SEO win: internal linking between topically related
              pages tells Google we're an authority on FUOYE topics. */}
          <RelatedPosts
            currentPostId={post.id}
            category={post.category}
            categoryLabel={meta.label}
          />
        </article>
      </div>
    </>
  )
}
