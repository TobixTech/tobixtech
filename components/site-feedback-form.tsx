"use client"

import { useState } from "react"
import { CheckCircle2, Send, Star } from "lucide-react"

export type FeedbackCategory = "review" | "problem" | "suggestion" | "contribution" | "contact"

export const feedbackCategories: { value: FeedbackCategory; label: string; hint: string }[] = [
  { value: "review", label: "Rate us", hint: "Tell us about your TobixFuoye experience" },
  { value: "problem", label: "Report an issue", hint: "Something wrong or not working?" },
  { value: "suggestion", label: "Suggest an idea", hint: "Help shape the next update" },
  { value: "contribution", label: "Contribute", hint: "Share questions, resources or expertise" },
  { value: "contact", label: "Get support", hint: "Ask a question or contact our team" },
]

type Props = { initialCategory?: FeedbackCategory; compact?: boolean; onSubmitted?: () => void }

export function SiteFeedbackForm({ initialCategory = "review", compact = false, onSubmitted }: Props) {
  const [category, setCategory] = useState<FeedbackCategory>(initialCategory)
  const [rating, setRating] = useState(0)
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [subject, setSubject] = useState("")
  const [message, setMessage] = useState("")
  const [sending, setSending] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState("")

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (sending) return
    if (category === "review" && rating === 0) { setError("Choose a star rating first."); return }
    setSending(true); setError(""); setSuccess(false)
    try {
      const result = await fetch("/api/student-feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category, name, email, subject, message, rating: category === "review" ? rating : null, area: "general" }),
      })
      const payload = await result.json()
      if (!result.ok) throw new Error(payload.error || "We couldn't send this right now. Please try again.")
      setSuccess(true)
      setSubject(""); setMessage(""); setRating(0)
      onSubmitted?.()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to send your message.")
    } finally { setSending(false) }
  }

  const control = "mt-1.5 w-full rounded-xl border border-slate-700 bg-[#071523] px-3 py-2.5 text-sm text-white outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20"
  return <form onSubmit={submit} className="space-y-4">
    <fieldset>
      <legend className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">How can we help?</legend>
      <div className="flex flex-wrap gap-2">
        {feedbackCategories.map(option => <button key={option.value} type="button" aria-pressed={category === option.value}
          onClick={() => { setCategory(option.value); setError(""); setSuccess(false) }}
          title={option.hint}
          className={`rounded-full border px-3 py-2 text-xs font-semibold transition focus-visible:ring-2 focus-visible:ring-cyan-400 ${category === option.value ? "border-cyan-400 bg-cyan-400/15 text-cyan-200" : "border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500"}`}>{option.label}</button>)}
      </div>
    </fieldset>
    {category === "review" && <fieldset><legend className="mb-1.5 text-xs font-semibold text-slate-300">Your rating</legend>
      <div className="flex gap-1" role="group" aria-label="Rate TobixFuoye from one to five stars">
        {[1,2,3,4,5].map(n => <button key={n} type="button" aria-pressed={rating === n} aria-label={`${n} stars`} onClick={() => setRating(n)} className="rounded-lg p-1.5 transition hover:scale-110 focus-visible:ring-2 focus-visible:ring-cyan-400"><Star size={compact ? 23 : 27} className={n <= rating ? "fill-amber-400 text-amber-400" : "text-slate-500"} /></button>)}
      </div>
    </fieldset>}
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="block text-xs font-medium text-slate-300">Your name<input className={control} value={name} onChange={e => setName(e.target.value)} minLength={2} maxLength={100} placeholder="Name or nickname" required /></label>
      <label className="block text-xs font-medium text-slate-300">Email <span className="text-slate-500">(optional)</span><input className={control} value={email} onChange={e => setEmail(e.target.value)} maxLength={254} type="email" placeholder="For a reply" /></label>
    </div>
    <label className="block text-xs font-medium text-slate-300">Subject<input className={control} value={subject} onChange={e => setSubject(e.target.value)} minLength={3} maxLength={180} placeholder={category === "problem" ? "What isn't working?" : "What's on your mind?"} required /></label>
    <label className="block text-xs font-medium text-slate-300">Your message<textarea className={control + " resize-y"} rows={compact ? 3 : 4} value={message} onChange={e => setMessage(e.target.value)} minLength={10} maxLength={4000} placeholder="Tell us more..." required /></label>
    {!compact && <p className="text-xs leading-5 text-slate-400">Please don't include passwords, payment details or sensitive information. Contributions are currently text-only.</p>}
    {error && <p role="alert" className="rounded-lg border border-rose-400/30 bg-rose-950/40 p-3 text-xs text-rose-200">{error}</p>}
    {success && <p role="status" className="flex items-center gap-2 rounded-lg border border-emerald-400/30 bg-emerald-950/30 p-3 text-xs text-emerald-200"><CheckCircle2 size={17}/> Your feedback was saved in the support inbox. Thank you!</p>}
    <button type="submit" disabled={sending || (category === "review" && rating === 0)} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-cyan-400 px-5 text-sm font-bold text-[#061521] transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-50"><Send size={16}/>{sending ? "Sending..." : "Send feedback"}</button>
  </form>
}
