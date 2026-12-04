"use client"

import { useEffect, useState } from "react"
import { usePathname } from "next/navigation"
import Link from "next/link"
import { MessageCircleHeart, X } from "lucide-react"
import { ReviewSupportForm, type FeedbackCategory } from "@/components/review-support-form"

const LAST_PROMPT_KEY = "tobix_feedback_last_prompt_v1"
const FEEDBACK_INTERVAL_MS = 30 * 24 * 60 * 60 * 1000
const SESSION_SEEN_KEY = "tobix_site_prompt_seen_v1"
const OPT_OUT_KEY = "tobix_feedback_prompt_opt_out_v1"
const choices: FeedbackCategory[] = ["review", "suggestion", "problem", "contribution"]
const titles: Record<FeedbackCategory,string> = {
  review: "How's your TobixFuoye experience?",
  suggestion: "What should TobixFuoye build next?",
  problem: "Is anything not working properly?",
  contribution: "Got a useful idea or resource?",
  contact: "Need a hand?",
}

export function WeeklyFeedbackPrompt() {
  const pathname = usePathname()
  const [category, setCategory] = useState<FeedbackCategory>("review")
  const [open, setOpen] = useState(false)
  const [eligible, setEligible] = useState(false)

  useEffect(() => {
    // Do not disrupt exams, payments, account management or administration.
    if (!pathname || /^\/(admin|auth|payment|booking)(\/|$)/.test(pathname) ||
      /^\/exam-practice\/(test|start|result|review)(\/|$)/.test(pathname) ||
      /^\/exam-practice\/[0-9a-f-]{36}$/.test(pathname) ||
      pathname.startsWith("/review-support") || pathname.startsWith("/exam-practice/support") ||
      pathname.startsWith("/contact") || pathname.startsWith("/notification-preferences")) {
      setEligible(false)
      setOpen(false)
      return
    }
    try {
      if (window.localStorage.getItem(OPT_OUT_KEY) === "1") { setEligible(false); return }
      const last = Number(window.localStorage.getItem(LAST_PROMPT_KEY) || "0")
      setEligible(Number.isFinite(last) && Date.now() - last >= FEEDBACK_INTERVAL_MS)
    } catch {
      setEligible(false)
    }
  }, [pathname])

  useEffect(() => {
    if (!eligible || open) return
    // A quiet prompt after the user has had time to engage with the page.
    const timer = window.setTimeout(() => {
      if (document.visibilityState !== "visible" || document.querySelector('[role="dialog"], dialog[open]')) return
      try {
        if (window.localStorage.getItem(OPT_OUT_KEY) === "1" || sessionStorage.getItem(SESSION_SEEN_KEY)) return
        const last = Number(window.localStorage.getItem(LAST_PROMPT_KEY) || "0")
        if (Date.now() - last < FEEDBACK_INTERVAL_MS) return
        const index = Math.floor(Math.random() * choices.length)
        setCategory(choices[index])
        window.localStorage.setItem(LAST_PROMPT_KEY, String(Date.now()))
        sessionStorage.setItem(SESSION_SEEN_KEY, "feedback")
        setOpen(true)
      } catch {
        // Private browsing or blocked storage: do not repeatedly interrupt users.
      }
    }, 45000 + Math.round(Math.random() * 15000))
    return () => window.clearTimeout(timer)
  }, [eligible, open, pathname])

  useEffect(() => {
    if (!open) return
    const onEscape = (event: KeyboardEvent) => { if (event.key === "Escape") close() }
    window.addEventListener("keydown", onEscape)
    return () => window.removeEventListener("keydown", onEscape)
  }, [open])

  function optOut() {
    try { window.localStorage.setItem(OPT_OUT_KEY, "1") } catch {}
    close()
  }

  function close() {
    setOpen(false)
    setEligible(false)
  }

  if (!open) return null
  return <div className="fixed inset-0 z-[110] flex items-end justify-center bg-slate-950/65 p-0 backdrop-blur-sm sm:items-center sm:p-5" role="presentation" onMouseDown={event=>{if(event.target===event.currentTarget)close()}}>
    <section role="dialog" aria-modal="true" aria-labelledby="weekly-feedback-title" className="max-h-[min(82dvh,620px)] w-full max-w-sm overflow-y-auto overscroll-contain rounded-t-2xl border border-cyan-300/20 bg-[#0b1d2c] p-4 text-white shadow-[0_24px_80px_rgba(0,0,0,.45)] motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4 sm:max-w-md sm:rounded-2xl sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-400/15 text-cyan-300"><MessageCircleHeart size={22}/></span>
          <div><p className="text-[10px] font-bold uppercase tracking-[.16em] text-cyan-300">Help us improve</p><h2 id="weekly-feedback-title" className="mt-1 text-lg font-extrabold leading-tight">{titles[category]}</h2><p className="mt-1 text-xs text-slate-400">One quick thought helps shape our student hub.</p></div></div>
        <button type="button" onClick={close} aria-label="Dismiss feedback prompt" className="rounded-lg border border-white/10 p-2 text-slate-300 hover:bg-white/10"><X size={18}/></button>
      </div>
      <div className="mt-3"><ReviewSupportForm key={category} compact initialCategory={category} onSubmitted={close}/></div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2"><button type="button" onClick={close} className="min-h-10 text-xs font-semibold text-slate-400 hover:text-white">Not now</button><Link href="/review-support" onClick={close} className="text-xs font-semibold text-cyan-300 hover:underline">Open full support page</Link><button type="button" onClick={optOut} className="text-xs text-slate-500 hover:text-slate-200">Don\u0027t ask again</button></div>
    </section>
  </div>
}