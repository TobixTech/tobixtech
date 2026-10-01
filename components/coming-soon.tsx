"use client"

import Link from "next/link"
import { useState } from "react"
import { ArrowRight, BookOpen, Calculator, Check, ChevronRight, Clock3, FileText, GraduationCap, Search, Sparkles, Timer, Wrench } from "lucide-react"

const iconMap = { study: BookOpen, exam: GraduationCap, tools: Wrench } as const

type Feature = { icon: "file" | "search" | "timer" | "calculator" | "clock" | "sparkles"; title: string; description: string }

export function ComingSoon({ title, tagline, feature, features }: { title: string; tagline: string; feature: "study-resources" | "exam-practice" | "student-tools"; features: Feature[] }) {
  const [contact, setContact] = useState("")
  const [status, setStatus] = useState<"idle" | "success" | "duplicate" | "error" | "loading">("idle")
  const HeroIcon = iconMap[feature === "study-resources" ? "study" : feature === "exam-practice" ? "exam" : "tools"]
  const icons = { file: FileText, search: Search, timer: Timer, calculator: Calculator, clock: Clock3, sparkles: Sparkles }
  async function submit(event: React.FormEvent) {
    event.preventDefault(); const form = event.currentTarget as HTMLFormElement; const bot = new FormData(form).get("website")
    if (bot) return
    if (!contact.trim() || !/^(?:[^\s@]+@[^\s@]+\.[^\s@]+|\+?[0-9][0-9\s-]{7,})$/.test(contact.trim())) { setStatus("error"); return }
    setStatus("loading")
    const response = await fetch("/api/waitlist", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ contact, feature }) })
    const data = await response.json().catch(() => ({})); setStatus(response.ok ? data.duplicate ? "duplicate" : "success" : "error")
  }
  return <main className="min-h-screen overflow-hidden bg-[#070d17] px-4 pb-28 pt-20 text-[#e6edf5] sm:px-6">
    <section className="relative mx-auto max-w-5xl text-center">
      <div className="pointer-events-none absolute -top-24 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-cyan-500/10 blur-3xl" />
      <div className="relative mx-auto flex h-24 w-24 items-center justify-center rounded-full border border-cyan-400/30 bg-cyan-400/10 text-cyan-300 shadow-[0_0_60px_rgba(6,182,212,.16)]"><HeroIcon size={42} strokeWidth={1.5} /></div>
      <span className="mt-8 inline-flex rounded-full border border-cyan-400/25 bg-cyan-400/10 px-3 py-1 text-xs font-semibold uppercase tracking-[.18em] text-cyan-300">In development</span>
      <h1 className="mt-5 text-3xl font-semibold tracking-tight sm:text-5xl">{title}</h1><p className="mx-auto mt-4 max-w-xl text-base text-[#a9b8ca]">{tagline}</p>
      <div className="mx-auto mt-10 grid max-w-3xl grid-cols-4 gap-2 text-left">{["Planning", "Designing", "Building", "Launching"].map((step, index) => <div key={step} className="space-y-2"><div className={`h-1 rounded-full ${index < 2 ? "bg-cyan-400" : index === 2 ? "animate-pulse bg-cyan-400" : "bg-[#1b2738]"}`} /><span className={`text-[10px] uppercase tracking-wider ${index === 3 ? "text-[#8696aa]" : "text-[#a9b8ca]"}`}>{step}</span></div>)}</div>
    </section>
    <section className="mx-auto mt-16 max-w-5xl"><h2 className="text-xl font-semibold">What&apos;s coming</h2><div className="mt-5 grid gap-3 md:grid-cols-3">{features.map((item, index) => { const Icon = icons[item.icon]; return <article key={item.title} style={{ animationDelay: `${index * 100}ms` }} className="animate-[fadeInUp_.5s_ease_both] rounded-[14px] border border-[#1b2738] bg-[#0c1626] p-5"><Icon className="text-cyan-300" size={22}/><h3 className="mt-8 font-semibold">{item.title}</h3><p className="mt-2 text-sm leading-6 text-[#a9b8ca]">{item.description}</p></article> })}</div></section>
    <section id="notify" className="mx-auto mt-16 max-w-xl rounded-[14px] border border-cyan-400/20 bg-[#0c1626] p-6"><h2 className="text-xl font-semibold">Get notified when it launches</h2><form onSubmit={submit} className="mt-4 space-y-3"><label className="sr-only" htmlFor="contact">Email or WhatsApp number</label><input id="contact" value={contact} onChange={e => setContact(e.target.value)} placeholder="Email or WhatsApp number" className="h-11 w-full rounded-[10px] border border-[#1b2738] bg-[#070d17] px-3 text-sm outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/30"/><input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true"/ ><button className="h-11 w-full rounded-[10px] bg-cyan-400 font-semibold text-[#07111d] transition hover:bg-cyan-300 disabled:opacity-60" disabled={status === "loading"}>Notify me</button></form>{status === "error" && <p className="mt-3 text-sm text-rose-300">Enter a valid email or phone number.</p>}{status === "success" && <p className="mt-3 flex items-center gap-2 text-sm text-emerald-300"><Check size={16}/>You&apos;re on the list</p>}{status === "duplicate" && <p className="mt-3 text-sm text-cyan-300">You&apos;re already on the list</p>}</section>
    <nav className="mx-auto mt-8 flex max-w-xl justify-center gap-5 text-sm text-[#a9b8ca]"><Link href="/" className="inline-flex min-h-11 items-center gap-1 hover:text-cyan-300">Back to home <ArrowRight size={15}/></Link><Link href="/accommodation" className="inline-flex min-h-11 items-center gap-1 hover:text-cyan-300">Explore accommodation <ChevronRight size={15}/></Link></nav>
  </main>
}
