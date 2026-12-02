"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { AdSlot } from "@/components/ads/ad-slot"
import guides from "./guides.json"
import caseGuides from "./case-guides.json"

type Section = { topic: string; lesson: string; example: string }

function ReadAloud({ section }: { section: Section }) {
  const [supported, setSupported] = useState(false)
  const [state, setState] = useState<"idle" | "speaking" | "paused">("idle")
  const [speed, setSpeed] = useState(1)
  const [notice, setNotice] = useState("")
  const current = useRef<SpeechSynthesisUtterance | null>(null)

  useEffect(() => {
    setSupported("speechSynthesis" in window && "SpeechSynthesisUtterance" in window)
    return () => {
      if (current.current) {
        current.current = null
        window.speechSynthesis.cancel()
      }
    }
  }, [])

  function toggle() {
    const engine = window.speechSynthesis
    if (state === "speaking") {
      engine.pause()
      setState("paused")
      return
    }
    if (state === "paused") {
      engine.resume()
      setState("speaking")
      return
    }
    const speech = new SpeechSynthesisUtterance([section.topic, section.lesson, "Worked example.", section.example].join(" "))
    speech.lang = "en"
    speech.rate = speed
    const finish = (event: Event) => {
      if (current.current !== speech) return
      current.current = null
      setState("idle")
      if (event.type === "error") setNotice("Audio could not play on this device. You can retry or keep reading below.")
    }
    speech.onend = finish
    speech.onerror = finish
    setNotice("")
    current.current = speech
    setState("speaking")
    engine.speak(speech)
  }

  if (!supported) return null
  return <div>
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" onClick={toggle} className="min-h-11 rounded-full bg-teal-800 px-5 font-semibold text-white">
        {state === "idle" ? "Listen to this section" : state === "paused" ? "Resume audio" : "Pause audio"}
      </button>
      {state === "idle" && <select aria-label="Reading speed" value={speed} onChange={e => setSpeed(Number(e.target.value))} className="min-h-11 rounded-lg border bg-background px-3 text-foreground">
        {[0.8, 1, 1.25, 1.5].map(rate => <option key={rate} value={rate}>{rate}×</option>)}
      </select>}
    </div>
    {notice && <p role="status" className="mt-2 text-sm">{notice}</p>}
  </div>
}

export default function GuideReader({ slug }: { slug: string }) {
  const [page, setPage] = useState(0)
  const guide = caseGuides.find(entry => entry.slug === slug) ?? guides.find(entry => entry.code.toLowerCase().replace(" ", "-") === slug)
  if (!guide) return <Link href="/study-resources">Back to study resources</Link>
  const section = guide.sections[page]
  return <main className="min-h-screen bg-stone-100 px-4 pb-28 pt-24 text-stone-900 dark:bg-slate-950 dark:text-slate-100">
    <div className="mx-auto max-w-2xl space-y-5">
      <Link href="/study-resources" className="underline">Study resources</Link>
      <header><p>{guide.code}</p><h1 className="font-serif text-4xl">{guide.title}</h1></header>
      <label className="block">Chapter <select className="mt-2 block min-h-11 w-full rounded-lg border bg-background px-3 text-foreground" value={page} onChange={event => setPage(Number(event.target.value))}>{guide.sections.map((s,i) => <option key={s.topic} value={i}>{i+1}. {s.topic}</option>)}</select></label>
      <ReadAloud key={`audio-${page}`} section={section} />
      <article key={page} aria-live="polite" className="min-h-64 space-y-5 rounded-r-2xl border-l-4 border-teal-700 bg-amber-50 p-6 font-serif text-lg leading-8 text-stone-900 shadow-md motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-right-2 sm:p-10">
        <h2 className="text-2xl font-semibold">{section.topic}</h2><p>{section.lesson}</p><h3 className="font-semibold">Worked example</h3><p>{section.example}</p>
      </article>
      <nav aria-label="Chapters" className="flex items-center justify-between"><button className="p-3 underline disabled:opacity-40" disabled={!page} onClick={() => setPage(page-1)}>Previous</button><span>{page+1} / {guide.sections.length}</span><button className="p-3 underline disabled:opacity-40" disabled={page===guide.sections.length-1} onClick={() => setPage(page+1)}>Next</button></nav>
      <a className="underline" href={guide.url}>Read the academic source</a>
      <AdSlot slot="study_resources_inline" dismissKey="study-guide-sponsor" />
    </div>
  </main>
}
