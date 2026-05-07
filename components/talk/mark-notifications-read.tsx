"use client"

import { useEffect } from "react"

/**
 * Side-effect-only component: when the user opens a Talk thread page,
 * any unread notifications they have for THIS post (e.g. "Tobix replied")
 * get marked as read in the background. The bell counter on /talk drops
 * to zero on next refresh.
 *
 * Renders nothing. Safe to mount inside a server component.
 */
export function MarkThreadNotificationsRead({ postId }: { postId: string }) {
  useEffect(() => {
    if (!postId) return
    let cancelled = false
    const t = setTimeout(() => {
      if (cancelled) return
      fetch("/api/talk/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ post_id: postId }),
      }).catch(() => {})
    }, 800) // small delay so the request doesn't race with page paint
    return () => {
      cancelled = true
      clearTimeout(t)
    }
  }, [postId])

  return null
}
