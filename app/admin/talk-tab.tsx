"use client"

/**
 * Admin tab for "Talk to Tobix" — lets the admin:
 *   1. Create / edit / publish / delete posts (the SEO content)
 *   2. View every comment across all posts
 *   3. Reply to any comment as Tobix (gets the verified Tobix badge)
 *   4. Hide / unhide / delete comments for moderation
 *
 * Uses the same Supabase client pattern as other tabs in /admin. Posts
 * are managed through direct Supabase calls (RLS permits authenticated
 * users), and admin replies go through /api/admin/talk/reply which
 * force-sets `is_tobix_reply = true`.
 */

import { useEffect, useMemo, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import {
  Plus,
  Pencil,
  Trash2,
  Pin,
  PinOff,
  Eye,
  EyeOff,
  Send,
  MessageCircle,
  Heart,
  RefreshCw,
  Search,
  ShieldCheck,
  Loader2,
  Check,
  X,
  ExternalLink,
  Filter,
  Mail,
} from "lucide-react"

interface TalkPost {
  id: string
  slug: string
  title: string
  body: string
  category: string
  tags: string[]
  cover_image_url: string | null
  is_pinned: boolean
  is_published: boolean
  views: number
  comment_count: number
  like_count: number
  created_at: string
  updated_at: string
}

interface TalkComment {
  id: string
  post_id: string
  parent_comment_id: string | null
  user_id: string
  display_name: string
  body: string
  is_tobix_reply: boolean
  is_hidden: boolean
  like_count: number
  created_at: string
}

const CATEGORIES = [
  "general",
  "admission",
  "accommodation",
  "jamb",
  "career",
  "campus",
] as const

function slugify(s: string) {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 96)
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

export function TalkTab() {
  const supabase = createClient()
  const [view, setView] = useState<"posts" | "comments">("posts")
  const [posts, setPosts] = useState<TalkPost[]>([])
  const [comments, setComments] = useState<TalkComment[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [editing, setEditing] = useState<Partial<TalkPost> | null>(null)
  const [search, setSearch] = useState("")
  const [showHidden, setShowHidden] = useState(false)
  const [replyTarget, setReplyTarget] = useState<TalkComment | null>(null)
  const [replyBody, setReplyBody] = useState("")
  const [flash, setFlash] = useState("")
  const [emailingPostId, setEmailingPostId] = useState<string | null>(null)

  function showFlash(msg: string) {
    setFlash(msg)
    setTimeout(() => setFlash(""), 3000)
  }

  async function loadAll() {
    setLoading(true)
    const [{ data: postRows }, { data: commentRows }] = await Promise.all([
      supabase
        .from("talk_posts")
        .select("*")
        .order("is_pinned", { ascending: false })
        .order("created_at", { ascending: false }),
      supabase
        .from("talk_comments")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(500),
    ])
    setPosts((postRows as TalkPost[]) ?? [])
    setComments((commentRows as TalkComment[]) ?? [])
    setLoading(false)
  }

  useEffect(() => {
    loadAll()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // ── POSTS ────────────────────────────────────────────────────────
  async function savePost() {
    if (!editing) return
    if (!editing.title?.trim() || !editing.body?.trim()) {
      showFlash("Title and body are required.")
      return
    }
    setSaving(true)
    const slug = (editing.slug && editing.slug.trim()) || slugify(editing.title)
    const payload = {
      slug,
      title: editing.title.trim(),
      body: editing.body.trim(),
      category: editing.category ?? "general",
      tags: editing.tags ?? [],
      cover_image_url: editing.cover_image_url ?? null,
      is_pinned: editing.is_pinned ?? false,
      is_published: editing.is_published ?? true,
      updated_at: new Date().toISOString(),
    }
    let error
    if (editing.id) {
      const res = await supabase.from("talk_posts").update(payload).eq("id", editing.id)
      error = res.error
    } else {
      const res = await supabase.from("talk_posts").insert(payload)
      error = res.error
    }
    setSaving(false)
    if (error) {
      showFlash(`Error: ${error.message}`)
      return
    }
    // Fire-and-forget IndexNow ping so search engines pick up the new
    // /talk/[slug] URL within minutes instead of days. We don't await
    // so the UI stays snappy if the ping is slow.
    if (payload.is_published) {
      void fetch("/api/admin/talk/indexnow", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug }),
      }).catch(() => {})
    }
    setEditing(null)
    await loadAll()
    showFlash("Saved.")
  }

  async function deletePost(post: TalkPost) {
    if (!confirm(`Delete "${post.title}"? All comments will also be removed.`)) return
    const { error } = await supabase.from("talk_posts").delete().eq("id", post.id)
    if (error) return showFlash(`Error: ${error.message}`)
    await loadAll()
    showFlash("Post deleted.")
  }

  async function togglePinned(post: TalkPost) {
    const { error } = await supabase
      .from("talk_posts")
      .update({ is_pinned: !post.is_pinned, updated_at: new Date().toISOString() })
      .eq("id", post.id)
    if (error) return showFlash(`Error: ${error.message}`)
    await loadAll()
  }

  async function togglePublished(post: TalkPost) {
    const { error } = await supabase
      .from("talk_posts")
      .update({ is_published: !post.is_published, updated_at: new Date().toISOString() })
      .eq("id", post.id)
    if (error) return showFlash(`Error: ${error.message}`)
    await loadAll()
  }

  // ── COMMENTS ─────────────────────────────────────────────────────
  async function toggleHideComment(c: TalkComment) {
    const { error } = await supabase
      .from("talk_comments")
      .update({ is_hidden: !c.is_hidden, updated_at: new Date().toISOString() })
      .eq("id", c.id)
    if (error) return showFlash(`Error: ${error.message}`)
    await loadAll()
  }

  async function deleteComment(c: TalkComment) {
    if (!confirm("Delete this comment permanently?")) return
    const res = await fetch(`/api/talk/comments/${c.id}`, { method: "DELETE" })
    if (!res.ok) {
      const j = await res.json().catch(() => ({}))
      return showFlash(`Error: ${j.error ?? "Delete failed"}`)
    }
    await loadAll()
    showFlash("Comment deleted.")
  }

  async function submitReply() {
    if (!replyTarget) return
    if (!replyBody.trim()) return showFlash("Write a reply first.")
    setSaving(true)
    const res = await fetch("/api/admin/talk/reply", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        post_id: replyTarget.post_id,
        parent_comment_id: replyTarget.id,
        body: replyBody.trim(),
      }),
    })
    setSaving(false)
    const json = await res.json().catch(() => ({}))
    if (!res.ok) return showFlash(`Error: ${json.error ?? "Reply failed"}`)
    setReplyTarget(null)
    setReplyBody("")
    await loadAll()
    showFlash("Reply posted as Tobix.")
  }

  async function sendPostEmail(post: TalkPost) {
    if (!post.is_published) {
      showFlash("Cannot email about unpublished posts.")
      return
    }
    if (!confirm(`Send email notification about "${post.title}" to all users with emails?`)) return
    
    setEmailingPostId(post.id)
    try {
      const res = await fetch("/api/admin/talk/email-post", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "x-admin-password": localStorage.getItem("admin_password") ?? "",
        },
        body: JSON.stringify({ 
          postId: post.id,
          recipients: "all",
        }),
      })
      const json = await res.json().catch(() => ({}))
      
      if (!res.ok) {
        showFlash(`Error: ${json.error ?? "Failed to send emails"}`)
        return
      }
      
      showFlash(`Email sent to ${json.sent} users! (${json.failed} failed)`)
    } catch (err) {
      showFlash(`Error: ${err instanceof Error ? err.message : "Failed to send"}`)
    } finally {
      setEmailingPostId(null)
    }
  }

  // ── derived ──────────────────────────────────────────────────────
  const filteredPosts = useMemo(() => {
    const q = search.toLowerCase().trim()
    if (!q) return posts
    return posts.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.body.toLowerCase().includes(q) ||
        p.tags.join(",").toLowerCase().includes(q),
    )
  }, [posts, search])

  const filteredComments = useMemo(() => {
    let list = comments
    if (!showHidden) list = list.filter((c) => !c.is_hidden)
    const q = search.toLowerCase().trim()
    if (q) {
      list = list.filter(
        (c) =>
          c.body.toLowerCase().includes(q) ||
          c.display_name.toLowerCase().includes(q),
      )
    }
    return list
  }, [comments, search, showHidden])

  const postById = useMemo(() => {
    const m: Record<string, TalkPost> = {}
    for (const p of posts) m[p.id] = p
    return m
  }, [posts])

  // =================================================================
  // Render
  // =================================================================
  return (
    <div className="space-y-5">
      {flash && (
        <div className="bg-cyan-500 text-slate-900 font-semibold text-sm px-4 py-2 rounded-xl inline-block">
          {flash}
        </div>
      )}

      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-lg font-bold">Talk to Tobix</h2>
          <p className="text-slate-500 text-xs mt-0.5">
            Create SEO-friendly Q&amp;A posts, moderate comments, and reply as Tobix.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={loadAll}
            className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs px-3 py-1.5 rounded-lg"
          >
            <RefreshCw size={12} /> Refresh
          </button>
          {view === "posts" && (
            <button
              onClick={() =>
                setEditing({
                  title: "",
                  body: "",
                  category: "general",
                  tags: [],
                  is_pinned: false,
                  is_published: true,
                })
              }
              className="flex items-center gap-1.5 bg-cyan-500 hover:bg-cyan-400 text-slate-900 font-semibold text-xs px-3 py-1.5 rounded-lg"
            >
              <Plus size={12} /> New post
            </button>
          )}
        </div>
      </div>

      {/* View switcher */}
      <div className="flex items-center gap-2 border-b border-slate-800">
        {(["posts", "comments"] as const).map((v) => (
          <button
            key={v}
            onClick={() => setView(v)}
            className={`px-4 py-2 text-xs font-semibold capitalize border-b-2 transition-colors ${
              view === v
                ? "border-cyan-400 text-cyan-400"
                : "border-transparent text-slate-500 hover:text-slate-300"
            }`}
          >
            {v} ({v === "posts" ? posts.length : comments.length})
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="flex items-center gap-2 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={view === "posts" ? "Search posts by title, body, or tag..." : "Search comments..."}
            className="w-full pl-9 pr-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:border-cyan-400/60"
          />
        </div>
        {view === "comments" && (
          <button
            onClick={() => setShowHidden((s) => !s)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition-colors ${
              showHidden
                ? "bg-amber-500/15 border border-amber-500/30 text-amber-400"
                : "bg-slate-800 border border-slate-700 text-slate-400"
            }`}
          >
            <Filter size={12} /> {showHidden ? "Showing hidden" : "Show hidden"}
          </button>
        )}
      </div>

      {loading ? (
        <div className="flex items-center gap-3 text-slate-400 text-sm py-12 justify-center">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading...
        </div>
      ) : view === "posts" ? (
        // ============================================================
        // POSTS LIST
        // ============================================================
        <div className="space-y-3">
          {filteredPosts.length === 0 && (
            <p className="text-slate-500 text-sm text-center py-8">No posts found.</p>
          )}
          {filteredPosts.map((p) => (
            <div
              key={p.id}
              className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    {p.is_pinned && (
                      <span className="inline-flex items-center gap-1 text-amber-400 bg-amber-400/10 border border-amber-400/20 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full">
                        <Pin className="h-2.5 w-2.5" /> Pinned
                      </span>
                    )}
                    <span className="text-[10px] uppercase tracking-wider text-cyan-400 bg-cyan-400/10 border border-cyan-400/20 px-2 py-0.5 rounded-full">
                      {p.category}
                    </span>
                    {!p.is_published && (
                      <span className="text-[10px] uppercase tracking-wider text-rose-400 bg-rose-400/10 border border-rose-400/20 px-2 py-0.5 rounded-full">
                        Draft
                      </span>
                    )}
                    <span className="text-slate-600 text-xs">{timeAgo(p.created_at)}</span>
                  </div>
                  <h3 className="text-white font-bold text-sm leading-snug">{p.title}</h3>
                  <p className="text-slate-500 text-[11px] font-mono break-all">/talk/{p.slug}</p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <a
                    href={`/talk/${p.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400"
                    title="View live"
                  >
                    <ExternalLink size={13} />
                  </a>
                  <button
                    onClick={() => togglePinned(p)}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400"
                    title={p.is_pinned ? "Unpin" : "Pin"}
                  >
                    {p.is_pinned ? <PinOff size={13} /> : <Pin size={13} />}
                  </button>
                  <button
                    onClick={() => togglePublished(p)}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400"
                    title={p.is_published ? "Unpublish" : "Publish"}
                  >
                    {p.is_published ? <Eye size={13} /> : <EyeOff size={13} />}
                  </button>
                  <button
                    onClick={() => setEditing(p)}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-400"
                  >
                    <Pencil size={13} />
                  </button>
                  <button
                    onClick={() => sendPostEmail(p)}
                    disabled={emailingPostId === p.id || !p.is_published}
                    className={`p-1.5 rounded-lg bg-slate-800 hover:bg-emerald-500/20 ${
                      p.is_published ? "text-emerald-400" : "text-slate-600 cursor-not-allowed"
                    }`}
                    title={p.is_published ? "Email to all users" : "Publish first to email"}
                  >
                    {emailingPostId === p.id ? (
                      <Loader2 size={13} className="animate-spin" />
                    ) : (
                      <Mail size={13} />
                    )}
                  </button>
                  <button
                    onClick={() => deletePost(p)}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-500/20 text-rose-400"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
              <div className="flex items-center gap-4 text-xs text-slate-500">
                <span className="flex items-center gap-1">
                  <Eye className="h-3 w-3" /> {p.views}
                </span>
                <span className="flex items-center gap-1">
                  <MessageCircle className="h-3 w-3" /> {p.comment_count}
                </span>
                <span className="flex items-center gap-1">
                  <Heart className="h-3 w-3" /> {p.like_count}
                </span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        // ============================================================
        // COMMENTS LIST
        // ============================================================
        <div className="space-y-2">
          {filteredComments.length === 0 && (
            <p className="text-slate-500 text-sm text-center py-8">No comments to moderate.</p>
          )}
          {filteredComments.map((c) => {
            const post = postById[c.post_id]
            return (
              <div
                key={c.id}
                className={`rounded-xl p-4 border ${
                  c.is_hidden
                    ? "bg-rose-500/5 border-rose-500/20"
                    : c.is_tobix_reply
                    ? "bg-cyan-400/5 border-cyan-400/20"
                    : "bg-slate-900/60 border-slate-800"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-white text-sm font-semibold">{c.display_name}</span>
                      {c.is_tobix_reply && (
                        <span className="inline-flex items-center gap-1 bg-cyan-400 text-slate-900 text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full">
                          <ShieldCheck className="h-2.5 w-2.5" /> Tobix
                        </span>
                      )}
                      {c.is_hidden && (
                        <span className="text-[10px] uppercase tracking-wider text-rose-400 bg-rose-400/10 border border-rose-400/20 px-2 py-0.5 rounded-full">
                          Hidden
                        </span>
                      )}
                      <span className="text-slate-600 text-xs">{timeAgo(c.created_at)}</span>
                    </div>
                    <p className="text-slate-300 text-sm leading-relaxed whitespace-pre-wrap break-words">
                      {c.body}
                    </p>
                    {post && (
                      <a
                        href={`/talk/${post.slug}#${c.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-cyan-400"
                      >
                        On: {post.title.slice(0, 60)}
                        {post.title.length > 60 ? "..." : ""}{" "}
                        <ExternalLink className="h-2.5 w-2.5" />
                      </a>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {!c.is_tobix_reply && (
                      <button
                        onClick={() => {
                          setReplyTarget(c)
                          setReplyBody("")
                        }}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-400"
                        title="Reply as Tobix"
                      >
                        <Send size={13} />
                      </button>
                    )}
                    <button
                      onClick={() => toggleHideComment(c)}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-400"
                      title={c.is_hidden ? "Unhide" : "Hide"}
                    >
                      {c.is_hidden ? <Eye size={13} /> : <EyeOff size={13} />}
                    </button>
                    <button
                      onClick={() => deleteComment(c)}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-500/20 text-rose-400"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* ── EDIT POST MODAL ── */}
      {editing && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setEditing(null)}
        >
          <div
            className="bg-slate-900 border border-slate-700 rounded-2xl p-6 max-w-2xl w-full my-8 space-y-4 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-white font-bold text-base">
                {editing.id ? "Edit Talk Post" : "New Talk Post"}
              </h3>
              <button onClick={() => setEditing(null)} className="text-slate-500 hover:text-white">
                <X size={16} />
              </button>
            </div>

            <div>
              <label className="block text-slate-400 text-xs mb-1">Title (becomes the page heading + Google snippet)</label>
              <input
                value={editing.title ?? ""}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                placeholder="What is your JAMB score and your preferred FUOYE course?"
                className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-cyan-400/60"
              />
            </div>

            <div>
              <label className="block text-slate-400 text-xs mb-1">
                Slug <span className="text-slate-600">(auto-generated from title)</span>
              </label>
              <input
                value={editing.slug ?? (editing.title ? slugify(editing.title) : "")}
                onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                placeholder="fuoye-cut-off-mark-2026"
                className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl px-3 py-2 text-sm font-mono focus:outline-none focus:border-cyan-400/60"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-400 text-xs mb-1">Category</label>
                <select
                  value={editing.category ?? "general"}
                  onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-cyan-400/60"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-slate-400 text-xs mb-1">Tags (comma-separated)</label>
                <input
                  value={(editing.tags ?? []).join(", ")}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      tags: e.target.value
                        .split(",")
                        .map((t) => t.trim())
                        .filter(Boolean),
                    })
                  }
                  placeholder="JAMB 2026, FUOYE cut off, post UTME"
                  className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-cyan-400/60"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-400 text-xs mb-1">
                Body (use 2 newlines to separate paragraphs)
              </label>
              <textarea
                value={editing.body ?? ""}
                onChange={(e) => setEditing({ ...editing, body: e.target.value })}
                rows={10}
                placeholder="Drop your JAMB score and your preferred FUOYE course in the comments..."
                className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-cyan-400/60 resize-y"
              />
            </div>

            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2 text-sm text-slate-300">
                <input
                  type="checkbox"
                  checked={editing.is_pinned ?? false}
                  onChange={(e) => setEditing({ ...editing, is_pinned: e.target.checked })}
                  className="accent-cyan-400"
                />
                Pin to top
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-300">
                <input
                  type="checkbox"
                  checked={editing.is_published ?? true}
                  onChange={(e) => setEditing({ ...editing, is_published: e.target.checked })}
                  className="accent-cyan-400"
                />
                Published (visible to public + Google)
              </label>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                onClick={savePost}
                disabled={saving}
                className="flex items-center gap-2 bg-cyan-500 hover:bg-cyan-400 text-slate-900 font-semibold text-sm px-5 py-2 rounded-xl"
              >
                {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check size={14} />}{" "}
                {saving ? "Saving..." : "Save"}
              </button>
              <button
                onClick={() => setEditing(null)}
                className="flex items-center gap-2 bg-slate-700 hover:bg-slate-600 text-white text-sm px-5 py-2 rounded-xl"
              >
                <X size={14} /> Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── REPLY AS TOBIX MODAL ── */}
      {replyTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setReplyTarget(null)}
        >
          <div
            className="bg-slate-900 border border-cyan-400/30 rounded-2xl p-6 max-w-lg w-full space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-white font-bold text-base flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-cyan-400" /> Reply as Tobix
              </h3>
              <button onClick={() => setReplyTarget(null)} className="text-slate-500 hover:text-white">
                <X size={16} />
              </button>
            </div>
            <div className="bg-slate-800/60 border border-slate-700 rounded-xl p-3 text-xs">
              <div className="text-slate-500 mb-1">Replying to {replyTarget.display_name}:</div>
              <p className="text-slate-300 whitespace-pre-wrap line-clamp-4">{replyTarget.body}</p>
            </div>
            <textarea
              value={replyBody}
              onChange={(e) => setReplyBody(e.target.value)}
              rows={5}
              maxLength={2000}
              placeholder="Type your reply (will be public, indexed by Google, and badged as Tobix)..."
              className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-cyan-400/60 resize-y"
            />
            <div className="flex justify-end text-[10px] text-slate-600 -mt-2">
              {replyBody.length}/2000
            </div>
            <div className="flex gap-3">
              <button
                onClick={submitReply}
                disabled={saving}
                className="flex items-center gap-2 bg-cyan-500 hover:bg-cyan-400 text-slate-900 font-semibold text-sm px-5 py-2 rounded-xl"
              >
                {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send size={14} />}{" "}
                Post reply
              </button>
              <button
                onClick={() => setReplyTarget(null)}
                className="flex items-center gap-2 bg-slate-700 hover:bg-slate-600 text-white text-sm px-5 py-2 rounded-xl"
              >
                <X size={14} /> Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
