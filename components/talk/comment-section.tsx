"use client"

/**
 * Talk-to-Tobix comment thread.
 *
 * - Reads are SSR'd into `initialComments` so Google sees every word.
 * - Writes (post comment, reply, like) are ANONYMOUS - no auth required.
 *   Uses a visitor_id stored in localStorage for tracking.
 * - All counters update optimistically; server is the source of truth.
 *
 * Replies are one level deep (parent_comment_id). Anything more nested
 * looks broken on mobile and adds complexity for marginal value.
 */

import { useState, useTransition, useMemo, useEffect, useId, useRef } from "react"
import { useRouter } from "next/navigation"
import {
  MessageCircle,
  Heart,
  Send,
  Reply,
  Loader2,
  ShieldCheck,
  X,
  ChevronDown,
  Flame,
  Clock,
} from "lucide-react"

// Generate a unique visitor ID for anonymous tracking
function getVisitorId(): string {
  if (typeof window === "undefined") return ""
  let id = localStorage.getItem("tobix_visitor_id")
  if (!id) {
    id = `v_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`
    localStorage.setItem("tobix_visitor_id", id)
  }
  return id
}

// How many top-level comments to render before showing "Load more".
// Mobile-first: 12 fits roughly two screen heights, enough to feel
// active without dumping 100+ comments into the DOM at once.
const INITIAL_TOP_LEVEL = 12
const TOP_LEVEL_INCREMENT = 12

// How many replies to show under each top-level comment by default.
// Anything beyond this is hidden behind a "View N more replies"
// disclosure so threads with 30+ replies don't visually drown the
// rest of the conversation.
const INITIAL_REPLIES = 2

interface TalkCommentRow {
  id: string
  post_id: string
  parent_comment_id: string | null
  visitor_id?: string
  display_name: string
  body: string
  is_tobix_reply: boolean
  like_count: number
  created_at: string
}

interface CommentSectionProps {
  postId: string
  postSlug: string
  initialComments: TalkCommentRow[]
  initialLikedPost: boolean
  initialLikedComments: string[]
  initialPostLikeCount: number
  variant?: "page" | "sheet"
  onCommentPosted?: () => void
}

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime()
  const m = Math.floor(diff / 60_000)
  if (m < 1) return "just now"
  if (m < 60) return `${m}m`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h`
  const d = Math.floor(h / 24)
  if (d < 7) return `${d}d`
  return new Date(iso).toLocaleDateString("en-NG", { day: "numeric", month: "short" })
}

export function CommentSection({
  postId,
  postSlug,
  initialComments,
  initialLikedPost,
  initialLikedComments,
  initialPostLikeCount,
  variant = "page",
  onCommentPosted,
}: CommentSectionProps) {
  const router = useRouter()
  const formId = useId()
  const editor = useRef<HTMLTextAreaElement>(null)
  const isSheet = variant === "sheet"
  const [visitorId, setVisitorId] = useState("")
  const [comments, setComments] = useState<TalkCommentRow[]>(initialComments)
  const [likedPost, setLikedPost] = useState(initialLikedPost)
  const [postLikeCount, setPostLikeCount] = useState(initialPostLikeCount)
  const [likedComments, setLikedComments] = useState<Set<string>>(
    new Set(initialLikedComments),
  )
  const [body, setBody] = useState("")
  const [displayName, setDisplayName] = useState("")
  const [replyTo, setReplyTo] = useState<TalkCommentRow | null>(null)
  const [error, setError] = useState("")
  const [isPending, startTransition] = useTransition()
  // Sorting + pagination state.
  const [sort, setSort] = useState<"top" | "newest">("top")
  const [visibleCount, setVisibleCount] = useState(INITIAL_TOP_LEVEL)
  // Set of top-level comment IDs whose full reply list is expanded.
  const [expandedReplies, setExpandedReplies] = useState<Set<string>>(new Set())

  // Initialize visitor ID and saved display name on mount
  useEffect(() => {
    const id = getVisitorId()
    setVisitorId(id)
    // Restore saved display name
    const savedName = localStorage.getItem("tobix_display_name")
    if (savedName) setDisplayName(savedName)
  }, [])

  // Group comments: top-level + replies-by-parent.
  // Pinned Tobix replies always float to the top (they're the
  // "answer" to the thread question and should be visible even when
  // sorted by Newest).
  const { topLevel, repliesByParent } = useMemo(() => {
    const top: TalkCommentRow[] = []
    const byParent: Record<string, TalkCommentRow[]> = {}
    for (const c of comments) {
      if (c.parent_comment_id) {
        ;(byParent[c.parent_comment_id] ??= []).push(c)
      } else {
        top.push(c)
      }
    }
    // Sort top-level: Tobix-pinned first, then by user choice.
    top.sort((a, b) => {
      if (a.is_tobix_reply !== b.is_tobix_reply) {
        return a.is_tobix_reply ? -1 : 1
      }
      if (sort === "top") {
        // Most-liked first; tiebreak by oldest (first author wins).
        if (b.like_count !== a.like_count) return b.like_count - a.like_count
        return new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      }
      // Newest first.
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    })
    // Replies always render oldest → newest (conversational flow).
    for (const id of Object.keys(byParent)) {
      byParent[id].sort(
        (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
      )
    }
    return { topLevel: top, repliesByParent: byParent }
  }, [comments, sort])

  const visibleTopLevel = topLevel.slice(0, visibleCount)
  const hiddenCount = Math.max(0, topLevel.length - visibleCount)

  function toggleRepliesExpanded(commentId: string) {
    setExpandedReplies((prev) => {
      const next = new Set(prev)
      if (next.has(commentId)) next.delete(commentId)
      else next.add(commentId)
      return next
    })
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError("")
    if (!body.trim()) return setError("Write something first.")
    if (!displayName.trim()) return setError("Add a display name.")
    if (!visitorId) return setError("Please refresh and try again.")

    // Save display name for next time
    localStorage.setItem("tobix_display_name", displayName.trim())

    startTransition(async () => {
      try {
        const res = await fetch("/api/talk/comments", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            post_id: postId,
            parent_comment_id: replyTo?.id ?? null,
            display_name: displayName.trim().slice(0, 60),
            body: body.trim().slice(0, 2000),
            visitor_id: visitorId,
          }),
        })
        const json = await res.json()
        if (!res.ok || !json?.comment) {
          throw new Error(json?.error ?? "Failed to post comment")
        }
        setComments((prev) => [...prev, json.comment])
        // If we just posted a reply, auto-expand its parent's thread
        // so the user immediately sees their reply land in context.
        if (json.comment.parent_comment_id) {
          setExpandedReplies((prev) => {
            const next = new Set(prev)
            next.add(json.comment.parent_comment_id)
            return next
          })
        }
        setBody("")
        setReplyTo(null)
        // refresh route so SSR + sitemap see the new content quickly
        if (isSheet) onCommentPosted?.()
        else router.refresh()
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to post comment")
      }
    })
  }

  async function togglePostLike() {
    if (!visitorId) return
    const wasLiked = likedPost
    // optimistic
    setLikedPost(!wasLiked)
    setPostLikeCount((c) => c + (wasLiked ? -1 : 1))
    try {
      const res = await fetch("/api/talk/likes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ post_id: postId, visitor_id: visitorId }),
      })
      if (!res.ok) throw new Error()
    } catch {
      // rollback
      setLikedPost(wasLiked)
      setPostLikeCount((c) => c + (wasLiked ? 1 : -1))
    }
  }

  async function toggleCommentLike(commentId: string) {
    if (!visitorId) return
    const wasLiked = likedComments.has(commentId)
    setLikedComments((prev) => {
      const next = new Set(prev)
      if (wasLiked) next.delete(commentId)
      else next.add(commentId)
      return next
    })
    setComments((prev) =>
      prev.map((c) =>
        c.id === commentId
          ? { ...c, like_count: c.like_count + (wasLiked ? -1 : 1) }
          : c,
      ),
    )
    try {
      const res = await fetch("/api/talk/likes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ comment_id: commentId, visitor_id: visitorId }),
      })
      if (!res.ok) throw new Error()
    } catch {
      // rollback
      setLikedComments((prev) => {
        const next = new Set(prev)
        if (wasLiked) next.add(commentId)
        else next.delete(commentId)
        return next
      })
      setComments((prev) =>
        prev.map((c) =>
          c.id === commentId
            ? { ...c, like_count: c.like_count + (wasLiked ? 1 : -1) }
            : c,
        ),
      )
    }
  }

  const composerLabel = replyTo
    ? `Replying to ${replyTo.is_tobix_reply ? "Tobix" : replyTo.display_name}`
    : "Share your thoughts, ask a question, or drop your JAMB score"

  const composer = (
      <form
        onSubmit={handleSubmit}
        className={isSheet ? "border-t border-slate-700 pt-3 space-y-2" : "bg-[#0f1929] border border-white/8 rounded-2xl p-4 md:p-5 space-y-3"}
      >
        {replyTo && (
          <div className="flex items-center justify-between bg-cyan-400/5 border border-cyan-400/20 rounded-xl px-3 py-2 text-xs">
            <span className="text-cyan-400">
              Replying to <span className="font-semibold">{replyTo.is_tobix_reply ? "Tobix" : replyTo.display_name}</span>
            </span>
            <button
              type="button"
              onClick={() => setReplyTo(null)}
              className="text-gray-500 hover:text-white"
              aria-label="Cancel reply"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        <div>
          <label htmlFor={`${formId}-name`} className="block text-gray-500 text-[11px] uppercase tracking-widest mb-1.5">
            Display name
          </label>
          <input
            id={`${formId}-name`}
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="e.g. Tunde A. — JAMB candidate"
            maxLength={60}
            className="w-full bg-slate-800/60 border border-white/8 text-white placeholder-slate-500 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:border-cyan-400/60"
          />
        </div>

        <div>
          <label htmlFor={`${formId}-reply`} className="block text-gray-500 text-[11px] uppercase tracking-widest mb-1.5">
            {composerLabel}
          </label>
          <textarea
            ref={editor}
            id={`${formId}-reply`}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder={
              replyTo
                ? `Reply to ${replyTo.display_name}...`
                : "I scored 245 in JAMB. Can I get Software Engineering at FUOYE?"
            }
            rows={isSheet ? 2 : 4}
            maxLength={2000}
            className="w-full bg-slate-800/60 border border-white/8 text-white placeholder-slate-500 rounded-xl px-3.5 py-3 text-sm focus:outline-none focus:border-cyan-400/60 resize-y"
          />
          <div className="flex justify-end text-[10px] text-gray-600 mt-1">{body.length}/2000</div>
        </div>

        {error && (
          <p className="text-rose-400 text-xs bg-rose-500/10 border border-rose-500/20 rounded-lg px-3 py-2">
            {error}
          </p>
        )}

        <div className="flex items-center justify-between gap-3">
          <p className="text-[11px] text-gray-600 leading-relaxed">
            Replies are public and indexed. Be respectful.
          </p>
          <button
            type="submit"
            disabled={isPending}
            className="inline-flex items-center gap-2 bg-cyan-400 hover:bg-cyan-300 disabled:bg-slate-700 disabled:text-slate-500 text-[#080d17] font-bold text-sm px-5 py-2 rounded-xl transition-colors"
          >
            {isPending ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Posting...
              </>
            ) : (
              <>
                <Send className="h-3.5 w-3.5" /> Post reply
              </>
            )}
          </button>
        </div>
      </form>
  )

  return (
    <section className={isSheet ? "space-y-4" : "space-y-6"}>
      {/* ── Engagement bar ── */}
      {!isSheet && <div className="flex items-center justify-between gap-3 bg-[#0f1929] border border-white/8 rounded-2xl px-5 py-3">
        <button
          onClick={togglePostLike}
          className={`flex items-center gap-2 text-sm font-medium transition-colors ${
            likedPost ? "text-pink-400" : "text-gray-400 hover:text-pink-400"
          }`}
          aria-pressed={likedPost}
          aria-label={likedPost ? "Unlike post" : "Like post"}
        >
          <Heart className={`h-4 w-4 ${likedPost ? "fill-current" : ""}`} />
          <span>{postLikeCount}</span>
          <span className="hidden sm:inline">{likedPost ? "Liked" : "Like this"}</span>
        </button>
        <span className="flex items-center gap-2 text-sm text-gray-400">
          <MessageCircle className="h-4 w-4" />
          {comments.length} {comments.length === 1 ? "reply" : "replies"}
        </span>
      </div>}

      {/* ── Composer ── */}
      {!isSheet && composer}

      {/* ── Sort + count bar ── */}
      {topLevel.length > 0 && (
        <div className="flex items-center justify-between gap-3 px-1">
          <h2 className="text-white text-sm font-bold">
            {topLevel.length} {topLevel.length === 1 ? "reply" : "replies"}
          </h2>
          <div
            role="tablist"
            aria-label="Sort comments"
            className="inline-flex items-center bg-[#0f1929] border border-white/8 rounded-full p-0.5 text-xs"
          >
            <button
              role="tab"
              aria-selected={sort === "top"}
              onClick={() => {
                setSort("top")
                setVisibleCount(INITIAL_TOP_LEVEL)
              }}
              className={`inline-flex items-center gap-1 px-3 py-1 rounded-full transition-colors ${
                sort === "top"
                  ? "bg-cyan-400 text-[#080d17] font-bold"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              <Flame className="h-3 w-3" /> Top
            </button>
            <button
              role="tab"
              aria-selected={sort === "newest"}
              onClick={() => {
                setSort("newest")
                setVisibleCount(INITIAL_TOP_LEVEL)
              }}
              className={`inline-flex items-center gap-1 px-3 py-1 rounded-full transition-colors ${
                sort === "newest"
                  ? "bg-cyan-400 text-[#080d17] font-bold"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              <Clock className="h-3 w-3" /> Newest
            </button>
          </div>
        </div>
      )}

      {/* ── Comments list ── */}
      <ul className="space-y-3">
        {topLevel.length === 0 && (
          <li className="text-center text-gray-500 text-sm py-10 bg-[#0f1929]/50 border border-dashed border-white/8 rounded-2xl">
            <MessageCircle className="h-6 w-6 text-gray-600 mx-auto mb-2" />
            <p>No replies yet. Be the first to comment.</p>
          </li>
        )}
        {visibleTopLevel.map((c) => {
          const allReplies = repliesByParent[c.id] ?? []
          return (
            <CommentItem
              key={c.id}
              comment={c}
              replies={allReplies}
              isExpanded={expandedReplies.has(c.id)}
              onToggleExpanded={() => toggleRepliesExpanded(c.id)}
              isLiked={likedComments.has(c.id)}
              likedComments={likedComments}
              onLike={toggleCommentLike}
              onReply={(target) => {
                setReplyTo(target)
                setTimeout(() => {
                  editor.current?.focus({ preventScroll: true })
                  editor.current?.scrollIntoView({ block: "nearest" })
                }, 50)
              }}
            />
          )
        })}
      </ul>

      {/* ── Load more top-level comments ── */}
      {hiddenCount > 0 && (
        <div className="flex justify-center pt-1">
          <button
            type="button"
            onClick={() =>
              setVisibleCount((c) => c + TOP_LEVEL_INCREMENT)
            }
            className="inline-flex items-center gap-2 bg-[#0f1929] hover:bg-[#13203a] border border-white/10 hover:border-cyan-400/30 text-gray-300 hover:text-cyan-300 text-sm font-medium px-5 py-2.5 rounded-full transition-colors"
          >
            <ChevronDown className="h-4 w-4" />
            Load {Math.min(hiddenCount, TOP_LEVEL_INCREMENT)} more{" "}
            {hiddenCount === 1 ? "reply" : "replies"}
            <span className="text-gray-500 text-xs">({hiddenCount} hidden)</span>
          </button>
        </div>
      )}
      {isSheet && composer}
    </section>
  )
}

// =====================================================================
// Single comment + its first-level replies
// =====================================================================
function CommentItem({
  comment,
  replies,
  isExpanded,
  onToggleExpanded,
  isLiked,
  likedComments,
  onLike,
  onReply,
}: {
  comment: TalkCommentRow
  replies: TalkCommentRow[]
  isExpanded: boolean
  onToggleExpanded: () => void
  isLiked: boolean
  likedComments: Set<string>
  onLike: (id: string) => void
  onReply: (target: TalkCommentRow) => void
}) {
  // Collapsed view: show only the first INITIAL_REPLIES, hide the rest
  // behind a disclosure button. Long threads (e.g. 30+ replies) stay
  // navigable on mobile this way.
  const visibleReplies = isExpanded ? replies : replies.slice(0, INITIAL_REPLIES)
  const hiddenReplyCount = Math.max(0, replies.length - visibleReplies.length)
  return (
    <li>
      <div
        className={`rounded-2xl p-4 md:p-5 border transition-colors ${
          comment.is_tobix_reply
            ? "bg-cyan-400/5 border-cyan-400/30"
            : "bg-[#0f1929] border-white/8 hover:border-white/15"
        }`}
      >
        <div className="flex items-start gap-3">
          <div
            className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 text-sm font-bold ${
              comment.is_tobix_reply
                ? "bg-cyan-400 text-[#080d17]"
                : "bg-white/8 text-gray-300"
            }`}
            aria-hidden="true"
          >
            {comment.is_tobix_reply ? "T" : (comment.display_name?.[0]?.toUpperCase() ?? "?")}
          </div>

          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-white text-sm font-semibold">
                {comment.is_tobix_reply ? "Ikeh Dominion" : comment.display_name}
              </span>
              {comment.is_tobix_reply && (
                <span className="inline-flex items-center gap-1 bg-cyan-400 text-[#080d17] text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full">
                  <ShieldCheck className="h-2.5 w-2.5" /> Tobix
                </span>
              )}
              <span className="text-gray-600 text-xs">{timeAgo(comment.created_at)}</span>
            </div>

            <p className="text-gray-300 text-sm leading-relaxed whitespace-pre-wrap break-words">
              {comment.body}
            </p>

            <div className="flex items-center gap-4 pt-1">
              <button
                onClick={() => onLike(comment.id)}
                className={`flex items-center gap-1 text-xs transition-colors ${
                  isLiked ? "text-pink-400" : "text-gray-500 hover:text-pink-400"
                }`}
                aria-pressed={isLiked}
              >
                <Heart className={`h-3.5 w-3.5 ${isLiked ? "fill-current" : ""}`} />
                {comment.like_count}
              </button>
              <button
                onClick={() => onReply(comment)}
                className="flex items-center gap-1 text-xs text-gray-500 hover:text-cyan-400 transition-colors"
              >
                <Reply className="h-3.5 w-3.5" /> Reply
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Replies (1-level deep) */}
      {replies.length > 0 && (
        <ul className="mt-2 ml-6 md:ml-12 space-y-2 border-l-2 border-white/5 pl-3 md:pl-4">
          {visibleReplies.map((r) => (
            <li key={r.id}>
              <div
                className={`rounded-xl p-3.5 border transition-colors ${
                  r.is_tobix_reply
                    ? "bg-cyan-400/5 border-cyan-400/30"
                    : "bg-[#0c1525] border-white/6"
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-xs font-bold ${
                      r.is_tobix_reply ? "bg-cyan-400 text-[#080d17]" : "bg-white/8 text-gray-300"
                    }`}
                    aria-hidden="true"
                  >
                    {r.is_tobix_reply ? "T" : (r.display_name?.[0]?.toUpperCase() ?? "?")}
                  </div>
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-white text-xs font-semibold">
                        {r.is_tobix_reply ? "Ikeh Dominion" : r.display_name}
                      </span>
                      {r.is_tobix_reply && (
                        <span className="inline-flex items-center gap-1 bg-cyan-400 text-[#080d17] text-[8px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full">
                          <ShieldCheck className="h-2 w-2" /> Tobix
                        </span>
                      )}
                      <span className="text-gray-600 text-[10px]">{timeAgo(r.created_at)}</span>
                    </div>
                    <p className="text-gray-300 text-xs leading-relaxed whitespace-pre-wrap break-words">
                      {r.body}
                    </p>
                    <div className="flex items-center gap-3 pt-0.5">
                      <button
                        onClick={() => onLike(r.id)}
                        className={`flex items-center gap-1 text-[10px] transition-colors ${
                          likedComments.has(r.id)
                            ? "text-pink-400"
                            : "text-gray-500 hover:text-pink-400"
                        }`}
                      >
                        <Heart
                          className={`h-3 w-3 ${likedComments.has(r.id) ? "fill-current" : ""}`}
                        />
                        {r.like_count}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* "View N more replies" / "Hide replies" disclosure.
          Only renders when there are more replies than INITIAL_REPLIES,
          OR when the user has expanded a thread (so they can collapse
          it back). Indented to align under the parent comment. */}
      {(hiddenReplyCount > 0 || (isExpanded && replies.length > INITIAL_REPLIES)) && (
        <div className="ml-6 md:ml-12 pl-3 md:pl-4 mt-2">
          <button
            type="button"
            onClick={onToggleExpanded}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-400 hover:text-cyan-300 bg-cyan-400/5 hover:bg-cyan-400/10 border border-cyan-400/20 px-3 py-1.5 rounded-full transition-colors"
            aria-expanded={isExpanded}
          >
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform ${isExpanded ? "rotate-180" : ""}`}
            />
            {isExpanded
              ? "Hide replies"
              : `View ${hiddenReplyCount} more ${hiddenReplyCount === 1 ? "reply" : "replies"}`}
          </button>
        </div>
      )}
    </li>
  )
}
