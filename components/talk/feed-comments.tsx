"use client"

import { useId, useRef, useState } from "react"
import { MessageCircle, X } from "lucide-react"
import { CommentSection } from "@/components/talk/comment-section"

type Comment = React.ComponentProps<typeof CommentSection>["initialComments"][number]

export function FeedComments({ slug, postId, count, likes, title }: {
  slug: string
  postId: string
  count: number
  likes: number
  title: string
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const request = useRef<AbortController | null>(null)
  const heading = useId()
  const [comments, setComments] = useState<Comment[] | null>(null)
  const [shownCount, setShownCount] = useState(count)
  const [error, setError] = useState(false)

  async function load() {
    request.current?.abort()
    const controller = new AbortController()
    request.current = controller
    setError(false)
    setComments(null)
    try {
      const response = await fetch(`/api/talk/comments?slug=${encodeURIComponent(slug)}`, {
        signal: controller.signal,
        cache: "no-store",
      })
      if (!response.ok) throw new Error("Comments unavailable")
      const data = await response.json()
      if (!controller.signal.aborted) setComments(data.comments)
    } catch {
      if (!controller.signal.aborted) setError(true)
    }
  }

  return (
    <>
      <button
        ref={trigger}
        type="button"
        aria-label={`Open comments on ${title}`}
        aria-haspopup="dialog"
        className="inline-flex min-h-11 items-center gap-1.5 rounded-md px-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-400/10 focus-visible:outline-2 focus-visible:outline-cyan-300"
        onClick={() => {
          ref.current?.showModal()
          void load()
        }}
      >
        <MessageCircle aria-hidden="true" className="size-4" /> {shownCount} {shownCount === 1 ? "reply" : "replies"}
      </button>
      <dialog
        ref={ref}
        aria-labelledby={heading}
        onClose={() => {
          request.current?.abort()
          setComments(null)
          setError(false)
          trigger.current?.focus({ preventScroll: true })
        }}
        onClick={(event) => {
          if (event.target !== event.currentTarget) return
          const box = event.currentTarget.getBoundingClientRect()
          if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) {
            ref.current?.close()
          }
        }}
        className="fixed inset-x-0 top-auto bottom-0 m-0 max-h-[85dvh] w-full max-w-none overflow-hidden rounded-t-3xl border border-slate-700 bg-[#0d1724] text-slate-100 shadow-2xl backdrop:bg-black/70 sm:inset-0 sm:m-auto sm:max-h-[82dvh] sm:w-[min(42rem,calc(100vw-3rem))] sm:rounded-2xl"
      >
        <div className="flex max-h-[85dvh] flex-col sm:max-h-[82dvh]">
          <header className="flex shrink-0 items-start gap-3 border-b border-slate-700 px-4 py-3 sm:px-6">
            <div className="min-w-0 flex-1">
              <h2 id={heading} className="text-lg font-bold">Comments</h2>
              <p className="truncate text-sm text-slate-300">{title}</p>
            </div>
            <button type="button" autoFocus aria-label="Close comments" onClick={() => ref.current?.close()} className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-cyan-300">
              <X aria-hidden="true" className="size-5" />
            </button>
          </header>
          <div className="min-h-0 overflow-y-auto overscroll-contain px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6">
            {comments !== null ? (
              <CommentSection postId={postId} postSlug={slug} initialComments={comments} initialLikedPost={false} initialLikedComments={[]} initialPostLikeCount={likes} variant="sheet" onCommentPosted={() => setShownCount((current) => current + 1)} />
            ) : error ? (
              <div role="alert" className="flex flex-wrap items-center gap-3 text-sm">
                Couldn’t load comments. <button className="min-h-11 text-cyan-200 underline" type="button" onClick={() => void load()}>Try again</button>
              </div>
            ) : <p role="status" className="text-sm text-slate-300">Loading comments…</p>}
          </div>
        </div>
      </dialog>
    </>
  )
}
