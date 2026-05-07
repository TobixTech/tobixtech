"use client"

import { useEffect, useState, useRef } from "react"
import Link from "next/link"
import { Bell, Sparkles, X } from "lucide-react"
import { createClient } from "@/lib/supabase/client"

interface TalkNotification {
  id: string
  post_id: string
  comment_id: string | null
  reason: string
  is_read: boolean
  created_at: string
  post: { title: string; slug: string } | null
  comment: {
    body: string
    display_name: string
    is_tobix_reply: boolean
    created_at: string
  } | null
}

/**
 * Bell icon shown in the /talk header. Polls /api/talk/notifications
 * every 60s for unread Tobix replies on threads the current user has
 * commented on. Renders a red dot with unread count and an inline
 * popover so students can jump straight to the thread.
 *
 * Renders nothing for signed-out users — no nag, just empty space —
 * because anonymous users can't have notifications anyway.
 */
export function TalkNotificationsBell() {
  const [signedIn, setSignedIn] = useState<boolean | null>(null)
  const [items, setItems] = useState<TalkNotification[]>([])
  const [unread, setUnread] = useState(0)
  const [open, setOpen] = useState(false)
  const popoverRef = useRef<HTMLDivElement>(null)
  const supabase = createClient()

  useEffect(() => {
    let mounted = true
    supabase.auth.getUser().then(({ data }) => {
      if (mounted) setSignedIn(!!data.user)
    })
    return () => {
      mounted = false
    }
  }, [supabase])

  useEffect(() => {
    if (!signedIn) return
    let timer: ReturnType<typeof setInterval> | null = null
    const fetchNotifs = async () => {
      try {
        const res = await fetch("/api/talk/notifications", { cache: "no-store" })
        if (!res.ok) return
        const json = await res.json()
        setItems(json.notifications ?? [])
        setUnread(json.unread_count ?? 0)
      } catch {
        /* swallow */
      }
    }
    fetchNotifs()
    timer = setInterval(fetchNotifs, 60_000)
    return () => {
      if (timer) clearInterval(timer)
    }
  }, [signedIn])

  // Close popover on outside click
  useEffect(() => {
    if (!open) return
    function handleClick(e: MouseEvent) {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClick)
    return () => document.removeEventListener("mousedown", handleClick)
  }, [open])

  async function markAllRead() {
    setUnread(0)
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })))
    try {
      await fetch("/api/talk/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ all: true }),
      })
    } catch {
      /* ignore */
    }
  }

  if (signedIn === null) return null
  if (!signedIn) return null

  return (
    <div className="relative" ref={popoverRef}>
      <button
        onClick={() => setOpen((v) => !v)}
        aria-label={`Notifications (${unread} unread)`}
        className="relative inline-flex items-center justify-center w-9 h-9 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 transition-colors"
      >
        <Bell className="h-4 w-4 text-gray-300" />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-cyan-400 text-[#080d17] text-[10px] font-bold flex items-center justify-center">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] bg-[#0f1929] border border-white/10 rounded-2xl shadow-2xl shadow-black/50 overflow-hidden z-50"
        >
          <div className="flex items-center justify-between px-4 py-3 border-b border-white/8">
            <p className="text-sm font-semibold text-white flex items-center gap-2">
              <Sparkles className="h-3.5 w-3.5 text-cyan-400" />
              Notifications
            </p>
            <div className="flex items-center gap-2">
              {unread > 0 && (
                <button
                  onClick={markAllRead}
                  className="text-[11px] text-cyan-400 hover:text-cyan-300 font-medium"
                >
                  Mark all read
                </button>
              )}
              <button
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="text-gray-500 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="max-h-96 overflow-y-auto">
            {items.length === 0 ? (
              <div className="px-4 py-8 text-center">
                <p className="text-xs text-gray-500 leading-relaxed">
                  Nothing yet. When Tobix replies on a thread you&apos;ve commented on,
                  it&apos;ll show up here.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-white/5">
                {items.map((n) => (
                  <li key={n.id}>
                    <Link
                      href={n.post ? `/talk/${n.post.slug}` : "/talk"}
                      onClick={() => setOpen(false)}
                      className={`block px-4 py-3 hover:bg-white/3 transition-colors ${
                        n.is_read ? "" : "bg-cyan-400/5"
                      }`}
                    >
                      <p className="text-[11px] text-cyan-400 font-semibold mb-0.5 flex items-center gap-1">
                        {n.comment?.is_tobix_reply ? "Tobix replied" : "New reply"}
                        {!n.is_read && (
                          <span className="h-1.5 w-1.5 rounded-full bg-cyan-400 ml-1" />
                        )}
                      </p>
                      <p className="text-sm text-white font-medium leading-snug line-clamp-1 mb-1">
                        {n.post?.title ?? "Talk thread"}
                      </p>
                      {n.comment?.body && (
                        <p className="text-xs text-gray-400 leading-relaxed line-clamp-2">
                          {n.comment.body}
                        </p>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
