"use client"

/**
 * Talk-to-Tobix comment thread.
 *
 * - Reads are SSR'd into `initialComments` so Google sees every word.
 * - Writes (post comment, reply, like, delete) require a logged-in
 *   Supabase auth user. Unauthenticated users see a "Sign in to reply"
 *   CTA that routes through /auth/login → /auth/sign-up.
 * - All counters update optimistically; server is the source of truth.
 *
 * Replies are one level deep (parent_comment_id). Anything more nested
 * looks broken on mobile and adds complexity for marginal value.
 */

import { useState, useTransition, useMemo } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  MessageCircle,
  Heart,
  Send,
  Trash2,
  Reply,
  Loader2,
  ShieldCheck,
  LogIn,
  X,
} from "lucide-react"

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

interface CommentSectionProps {
  postId: string
  postSlug: string
  initialComments: TalkCommentRow[]
  initialLikedPost: boolean
  initialLikedComments: string[]
  initialPostLikeCount: number
  currentUserId: string | null
  currentUserDisplayName: string | null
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
  currentUserId,
  currentUserDisplayName,
}: CommentSectionProps) {
  const router = useRouter()
  const [comments, setComments] = useState<TalkCommentRow[]>(initialComments)
  const [likedPost, setLikedPost] = useState(initialLikedPost)
  const [postLikeCount, setPostLikeCount] = useState(initialPostLikeCount)
  const [likedComments, setLikedComments] = useState<Set<string>>(
    new Set(initialLikedComments),
  )
  const [body, setBody] = useState("")
  const [displayName, setDisplayName] = useState(currentUserDisplayName ?? "")
  const [replyTo, setReplyTo] = useState<TalkCommentRow | null>(null)
  const [error, setError] = useState("")
  const [isPending, startTransition] = useTransition()
  const [authPromptOpen, setAuthPromptOpen] = useState(false)

  // Group comments: top-level + replies-by-parent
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
    return { topLevel: top, repliesByParent: byParent }
  }, [comments])

  function requireAuth(): boolean {
    if (!currentUserId) {
      setAuthPromptOpen(true)
      return false
    }
    return true
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError("")
    if (!requireAuth()) return
    if (!body.trim()) return setError("Write something first.")
    if (!displayName.trim()) return setError("Add a display name.")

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
          }),
        })
        const json = await res.json()
        if (!res.ok || !json?.comment) {
          throw new Error(json?.error ?? "Failed to post comment")
        }
        setComments((prev) => [...prev, json.comment])
        setBody("")
        setReplyTo(null)
        // refresh route so SSR + sitemap see the new content quickly
        router.refresh()
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to post comment")
      }
    })
  }

  async function togglePostLike() {
    if (!requireAuth()) return
    const wasLiked = likedPost
    // optimistic
    setLikedPost(!wasLiked)
    setPostLikeCount((c) => c + (wasLiked ? -1 : 1))
    try {
      const res = await fetch("/api/talk/likes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ post_id: postId }),
      })
      if (!res.ok) throw new Error()
    } catch {
      // rollback
      setLikedPost(wasLiked)
      setPostLikeCount((c) => c + (wasLiked ? 1 : -1))
    }
  }

  async function toggleCommentLike(commentId: string) {
    if (!requireAuth()) return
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
        body: JSON.stringify({ comment_id: commentId }),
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

  async function deleteComment(commentId: string) {
    if (!confirm("Delete this comment?")) return
    try {
      const res = await fetch(`/api/talk/comments/${commentId}`, { method: "DELETE" })
      if (!res.ok) throw new Error()
      setComments((prev) => prev.filter((c) => c.id !== commentId && c.parent_comment_id !== commentId))
    } catch {
      alert("Could not delete comment.")
    }
  }

  const composerLabel = replyTo
    ? `Replying to ${replyTo.is_tobix_reply ? "Tobix" : replyTo.display_name}`
    : "Share your thoughts, ask a question, or drop your JAMB score"

  return (
    <section className="space-y-6">
      {/* ── Engagement bar ── */}
      <div className="flex items-center justify-between gap-3 bg-[#0f1929] border border-white/8 rounded-2xl px-5 py-3">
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
      </div>

      {/* ── Composer ── */}
      <form
        onSubmit={handleSubmit}
        className="bg-[#0f1929] border border-white/8 rounded-2xl p-4 md:p-5 space-y-3"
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
          <label className="block text-gray-500 text-[11px] uppercase tracking-widest mb-1.5">
            Display name
          </label>
          <input
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="e.g. Tunde A. — JAMB candidate"
            maxLength={60}
            disabled={!currentUserId}
            className="w-full bg-slate-800/60 border border-white/8 text-white placeholder-slate-500 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:border-cyan-400/60 disabled:opacity-60"
          />
        </div>

        <div>
          <label className="block text-gray-500 text-[11px] uppercase tracking-widest mb-1.5">
            {composerLabel}
          </label>
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder={
              replyTo
                ? `Reply to ${replyTo.display_name}...`
                : "I scored 245 in JAMB. Can I get Software Engineering at FUOYE?"
            }
            rows={4}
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
            {currentUserId ? (
              <>Replies are public and indexed. Be respectful.</>
            ) : (
              <>You can read freely — sign in to reply.</>
            )}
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
                <Send className="h-3.5 w-3.5" /> {currentUserId ? "Post reply" : "Sign in to reply"}
              </>
            )}
          </button>
        </div>
      </form>

      {/* ── Auth prompt modal ── */}
      {authPromptOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm px-4"
          onClick={() => setAuthPromptOpen(false)}
        >
          <div
            className="bg-[#0f1929] border border-cyan-400/20 rounded-2xl p-6 max-w-sm w-full space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-10 rounded-xl bg-cyan-400/10 border border-cyan-400/20 flex items-center justify-center">
              <LogIn className="h-5 w-5 text-cyan-400" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-white font-bold text-base">Sign in to join the conversation</h3>
              <p className="text-gray-400 text-xs leading-relaxed">
                Reading is free for everyone — but to comment or like, we need a quick account so
                Tobix can reply to you and other students can vouch for your advice.
              </p>
            </div>
            <div className="flex flex-col gap-2">
              <Link
                href={`/auth/sign-up?next=/talk/${postSlug}`}
                className="bg-cyan-400 hover:bg-cyan-300 text-[#080d17] font-bold text-sm px-4 py-2.5 rounded-xl text-center transition-colors"
              >
                Create free account
              </Link>
              <Link
                href={`/auth/login?next=/talk/${postSlug}`}
                className="border border-white/15 hover:bg-white/5 text-white text-sm px-4 py-2.5 rounded-xl text-center transition-colors"
              >
                I already have one
              </Link>
              <button
                onClick={() => setAuthPromptOpen(false)}
                className="text-gray-500 hover:text-white text-xs mt-1"
              >
                Maybe later
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Comments list ── */}
      <ul className="space-y-3">
        {topLevel.length === 0 && (
          <li className="text-center text-gray-500 text-sm py-8 bg-[#0f1929]/50 border border-dashed border-white/8 rounded-2xl">
            No replies yet. Be the first to comment.
          </li>
        )}
        {topLevel.map((c) => (
          <CommentItem
            key={c.id}
            comment={c}
            replies={repliesByParent[c.id] ?? []}
            currentUserId={currentUserId}
            isLiked={likedComments.has(c.id)}
            likedComments={likedComments}
            onLike={toggleCommentLike}
            onReply={(target) => {
              setReplyTo(target)
              setTimeout(() => {
                document
                  .querySelector("textarea")
                  ?.scrollIntoView({ behavior: "smooth", block: "center" })
              }, 50)
            }}
            onDelete={deleteComment}
          />
        ))}
      </ul>
    </section>
  )
}

// =====================================================================
// Single comment + its first-level replies
// =====================================================================
function CommentItem({
  comment,
  replies,
  currentUserId,
  isLiked,
  likedComments,
  onLike,
  onReply,
  onDelete,
}: {
  comment: TalkCommentRow
  replies: TalkCommentRow[]
  currentUserId: string | null
  isLiked: boolean
  likedComments: Set<string>
  onLike: (id: string) => void
  onReply: (target: TalkCommentRow) => void
  onDelete: (id: string) => void
}) {
  const isOwner = currentUserId === comment.user_id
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
              {isOwner && (
                <button
                  onClick={() => onDelete(comment.id)}
                  className="flex items-center gap-1 text-xs text-gray-500 hover:text-rose-400 transition-colors ml-auto"
                  aria-label="Delete comment"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Replies (1-level deep) */}
      {replies.length > 0 && (
        <ul className="mt-2 ml-6 md:ml-12 space-y-2 border-l-2 border-white/5 pl-3 md:pl-4">
          {replies.map((r) => (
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
                      {currentUserId === r.user_id && (
                        <button
                          onClick={() => onDelete(r.id)}
                          className="text-[10px] text-gray-500 hover:text-rose-400 ml-auto"
                          aria-label="Delete reply"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </li>
  )
}
