"use client"

import { useEffect, useState, type FormEvent } from "react"
import { ArrowRight, CheckCircle2, Lightbulb, MessageCircle, Send, ShieldAlert, Star, BookOpen, Mail } from "lucide-react"

export type FeedbackCategory = "review" | "problem" | "suggestion" | "contribution" | "contact"
export const feedbackCategories: { id: FeedbackCategory; title: string; short: string; icon: typeof Star }[] = [
  { id: "review", title: "Leave a review", short: "Rate your experience", icon: Star },
  { id: "problem", title: "Report an issue", short: "Something not working?", icon: ShieldAlert },
  { id: "suggestion", title: "Suggest an idea", short: "Help us grow", icon: Lightbulb },
  { id: "contribution", title: "Contribute", short: "Share knowledge or resources", icon: BookOpen },
  { id: "contact", title: "Contact support", short: "A question for our team", icon: Mail },
]

type Props = {
  initialCategory?: FeedbackCategory
  compact?: boolean
  onSubmitted?: () => void
}

const inputClass = "mt-1.5 w-full rounded-xl border border-slate-700 bg-[#091421] px-3 py-2.5 text-sm text-white placeholder:text-slate-500 outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/15"

export function ReviewSupportForm({ initialCategory = "review", compact = false, onSubmitted }: Props) {
  const [category, setCategory] = useState<FeedbackCategory>(initialCategory)
  const [rating, setRating] = useState(0)
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [subject, setSubject] = useState("")
  const [message, setMessage] = useState("")
  const [area, setArea] = useState("general")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    setCategory(initialCategory)
    setRating(0)
    setError("")
  }, [initialCategory])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setError("")
    setSuccess(false)
    try {
      const response = await fetch("/api/student-feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category, name, email, subject, message, rating: category === "review" ? rating : null, area }),
      })
      const body = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(body.error || "Unable to submit. Please try again.")
      setSuccess(true)
      setSubject("")
      setMessage("")
      setRating(0)
      onSubmitted?.()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit your message.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="w-full">
      <div className={`grid gap-2 ${compact ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-3"}`} role="group" aria-label="Choose feedback type">
        {feedbackCategories.map(option => {
          const Icon = option.icon
          return <button key={option.id} type="button" onClick={() => { setCategory(option.id); setError(""); setSuccess(false) }}
            aria-pressed={category === option.id}
            className={`flex min-h-12 items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-300 ${category === option.id ? "border-cyan-300/70 bg-cyan-400/15 text-cyan-100" : "border-white/10 bg-white/[.035] text-slate-300 hover:border-cyan-300/35 hover:text-white"}`}>
            <Icon size={16} className="shrink-0" aria-hidden="true" />
            <span>{option.title}</span>
          </button>
        })}
      </div>

      <form className="mt-5 space-y-3" onSubmit={submit}>
        {category === "review" && <fieldset>
          <legend className="mb-1.5 text-xs font-semibold text-slate-300">How would you rate TobixFuoye?</legend>
          <div className="flex gap-1.5">{[1, 2, 3, 4, 5].map(value =>
            <button type="button" key={value} aria-label={`Rate ${value} out of 5`} aria-pressed={rating === value}
              onClick={() => setRating(value)}
              className="rounded-lg p-1.5 transition hover:scale-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-400">
              <Star size={compact ? 24 : 28} className={value <= rating ? "fill-amber-400 text-amber-400" : "text-slate-500"} />
            </button>)}</div>
        </fieldset>}
        <label className="block text-xs font-semibold text-slate-300">
          Related area
          <select className={inputClass} value={area} onChange={event => setArea(event.target.value)} aria-label="Area of the website">
            <option value="general">General / entire website</option>
            <option value="exam-practice">Exam practice & study</option>
            <option value="accommodation">Accommodation & roommates</option>
            <option value="admission">Admission & school updates</option>
            <option value="community">Community & discussions</option>
            <option value="other">Other feature</option>
          </select>
        </label>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="block text-xs font-semibold text-slate-300">Name or nickname
            <input className={inputClass} value={name} onChange={e => setName(e.target.value)} minLength={2} maxLength={100} placeholder="Your name" required />
          </label>
          <label className="block text-xs font-semibold text-slate-300">Email <span className="font-normal text-slate-500">(optional)</span>
            <input className={inputClass} value={email} onChange={e => setEmail(e.target.value)} type="email" maxLength={254} placeholder="For a possible response" />
          </label>
        </div>
        <label className="block text-xs font-semibold text-slate-300">Subject
          <input className={inputClass} value={subject} onChange={e => setSubject(e.target.value)} minLength={3} maxLength={180} required placeholder={category === "problem" ? "E.g. A button is not working" : "Brief title"} />
        </label>
        <label className="block text-xs font-semibold text-slate-300">Your message
          <textarea className={inputClass + " resize-y"} rows={compact ? 3 : 4} value={message} onChange={e => setMessage(e.target.value)}
            minLength={10} maxLength={4000} required placeholder="Tell us what you think or what we can improve..." />
        </label>
        <p className="text-[11px] leading-5 text-slate-400">Please avoid passwords, payment details or sensitive information. Contributions are text-only for now.</p>
        {error && <p role="alert" className="rounded-lg border border-rose-500/30 bg-rose-950/40 p-3 text-xs text-rose-200">{error}</p>}
        {success && <p role="status" className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-950/30 p-3 text-xs text-emerald-200"><CheckCircle2 size={17} /> Received. Your message is in the support inbox.</p>}
        <button type="submit" disabled={busy || (category === "review" && rating === 0)} className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-cyan-400 px-4 text-sm font-bold text-slate-950 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-40">
          {busy ? "Sending..." : <>Send feedback <Send size={16} /></>}
        </button>
      </form>
    </div>
  )
}
