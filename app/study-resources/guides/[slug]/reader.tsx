"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { examReading } from "@/lib/cbt/exam-reading"
import { AdSlot } from "@/components/ads/ad-slot"
import guides from "./guides.json"
import caseGuides from "./case-guides.json"

type Section = { topic: string; lesson: string; example: string; detail?: string[]; check?: { prompt: string; answer: string } }

function ReadAloud({ section, activeAudio }: { section: Section; activeAudio: { current: (() => void) | null } }) {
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
        activeAudio.current = null
        window.speechSynthesis.cancel()
      }
    }
  }, [activeAudio])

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
    activeAudio.current?.()
    activeAudio.current = () => {
      current.current = null
      engine.cancel()
      setState("idle")
    }
    const passages = [section.topic, section.lesson, ...(section.detail ?? []), "Worked example.", section.example]
    function speakNext() {
      const text = passages.shift()
      if (!text) {
        current.current = null
        activeAudio.current = null
        setState("idle")
        return
      }
      const speech = new SpeechSynthesisUtterance(text)
      speech.lang = "en"
      speech.rate = speed
      speech.onend = () => {
        if (current.current === speech) speakNext()
      }
      speech.onerror = () => {
        if (current.current !== speech) return
        current.current = null
        activeAudio.current = null
        setState("idle")
        setNotice("Audio could not play on this device. You can retry or keep reading below.")
      }
      current.current = speech
      engine.speak(speech)
    }
    setNotice("")
    setState("speaking")
    speakNext()
  }

  if (!supported) return null
  return <div>
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" onClick={toggle} className="study-action study-action-primary">
        {state === "idle" ? "Listen to this section" : state === "paused" ? "Resume audio" : "Pause audio"}
      </button>
      {state === "idle" && <select aria-label="Reading speed" value={speed} onChange={e => setSpeed(Number(e.target.value))} className="min-h-11 rounded-lg border bg-background px-3 text-foreground">
        {[0.8, 1, 1.25, 1.5].map(rate => <option key={rate} value={rate}>{rate}×</option>)}
      </select>}
    </div>
    {notice && <p role="status" className="mt-2 text-sm">{notice}</p>}
  </div>
}

export default function GuideReader({ slug, additional, sourceExamId }: { slug: string; sourceExamId?: string; additional?: { code: string; title: string; url: string; sections: Section[] } }) {
  const guide = additional ?? caseGuides.find(entry => entry.slug === slug) ?? guides.find(entry => entry.code.toLowerCase().replace(" ", "-") === slug)
  const sections: Section[] = guide?.sections ?? []
  const [page, setPage] = useState(0)
  const [mode, setMode] = useState<"scroll" | "book">("scroll")
  const [size, setSize] = useState("standard")
  const [ready, setReady] = useState(false)
  const [pdfStatus, setPdfStatus] = useState("")
  const [resumeChapter, setResumeChapter] = useState(0)
  const activeAudio = useRef<(() => void) | null>(null)
  const reader = useRef<HTMLDivElement>(null)
  const key = `tobix-reader:${slug}`

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(key) ?? "null")
      if (saved) {
        if (Number.isInteger(saved.page) && saved.page >= 0 && saved.page < sections.length) {
          setPage(saved.page)
          setResumeChapter(saved.page)
        }
        if (saved.mode === "book") setMode("book")
        if (saved.size === "large") setSize("large")
      }
    } catch {}
    setReady(true)
  }, [key, sections.length])

  useEffect(() => {
    if (!ready) return
    try { localStorage.setItem(key, JSON.stringify({ mode, page, size })) } catch {}
  }, [key, mode, page, ready, size])

  useEffect(() => {
    if (!ready || mode !== "scroll" || !reader.current) return
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) setPage(Number((entry.target as HTMLElement).dataset.chapter))
      }
    }, { rootMargin: "-18% 0px -60% 0px" })
    reader.current.querySelectorAll("[data-chapter]").forEach(chapter => observer.observe(chapter))
    return () => observer.disconnect()
  }, [mode, ready, slug])

  if (!guide) return <Link href="/study-resources">Back to study resources</Link>
  const title = guide.title
  const code = guide.code
  const indexed = sections.map((section, index) => ({ section, index }))
  const visible = mode === "book" ? indexed.slice(page, page + 1) : indexed
  const guidePath = `/study-resources/guides/${slug}`
  const practiceId = sourceExamId && Array.isArray(examReading[sourceExamId]) && examReading[sourceExamId].includes(guidePath)
    ? sourceExamId
    : Object.entries(examReading).find(([, links]) => links.includes(guidePath))?.[0]
  const related = caseGuides.filter(entry => entry.code === code && entry.slug !== slug)

  function goTo(index: number) {
    setPage(index)
    try { localStorage.setItem(key, JSON.stringify({ mode, page: index, size })) } catch {}
    if (mode === "scroll") document.getElementById(`chapter-${index + 1}`)?.scrollIntoView()
    else reader.current?.scrollIntoView({ block: "start" })
  }

  async function downloadPdf() {
    setPdfStatus("Preparing PDF…")
    try {
      const { jsPDF } = await import("jspdf")
      const pdf = new jsPDF()
      let y = 20
      function write(value: string, bold = false) {
        pdf.setFont("helvetica", bold ? "bold" : "normal")
        pdf.setFontSize(bold ? 14 : 11)
        // jsPDF's built-in Helvetica font uses WinAnsi.
        const printable = value.replaceAll("₦", "NGN ").replaceAll("−", "-").replaceAll("→", " to ").replaceAll("λ", "lambda").replaceAll("μ", "mu")
        const lines = pdf.splitTextToSize(printable, 174) as string[]
        for (const line of lines) {
          if (y > 275) { pdf.addPage(); y = 20 }
          pdf.text(line, 18, y)
          y += 5.5
        }
        y += 3
      }
      write(`${code} | ${title}`, true)
      sections.forEach((section, index) => {
        write(`${index + 1}. ${section.topic}`, true)
        write(section.lesson)
        section.detail?.forEach(paragraph => write(paragraph))
        write(`Worked example: ${section.example}`)
        if (section.check) {
          write(`Self-check: ${section.check.prompt}`)
          write(`Solution: ${section.check.answer}`)
        }
      })
      write(`Academic reference: ${guide.url}`)
      pdf.save(`${slug}.pdf`)
      setPdfStatus("")
    } catch {
      setPdfStatus("The PDF could not be created. Try again or continue reading here.")
    }
  }

  return <main className="min-h-screen bg-stone-100 px-4 pb-24 pt-24 text-stone-900 dark:bg-slate-950 dark:text-slate-100">
    <div className="mx-auto max-w-3xl space-y-6">
      <Link href="/study-resources" className="study-action">Study library</Link>
      <header className="rounded-3xl bg-teal-950 p-6 text-white sm:p-9">
        <p className="text-sm font-semibold text-teal-200">{code}</p>
        <h1 className="mt-2 font-serif text-3xl sm:text-5xl">{title}</h1>
        <p className="mt-3 text-sm text-teal-100">{sections.length} {sections.length === 1 ? "section" : "sections"}</p>
      </header>
      <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-border bg-background p-4">
        <label className="grid gap-1 text-sm font-medium">Reading view
          <select className="study-action" value={mode} onChange={event => setMode(event.target.value === "book" ? "book" : "scroll")}>
            <option value="scroll">Continuous scroll</option><option value="book">Book view</option>
          </select>
        </label>
        <label className="grid gap-1 text-sm font-medium">Text size
          <select className="study-action" value={size} onChange={event => setSize(event.target.value)}>
            <option value="standard">Standard</option><option value="large">Large</option>
          </select>
        </label>
        <button type="button" className="study-action" disabled={pdfStatus === "Preparing PDF…"} onClick={() => void downloadPdf()}>Download PDF</button>
        {pdfStatus && <p role="status" className="w-full text-sm">{pdfStatus}</p>}
      </div>
      {mode === "scroll" && resumeChapter > 0 && <button type="button" className="study-action" onClick={() => { goTo(resumeChapter); setResumeChapter(0) }}>Continue at chapter {resumeChapter + 1}</button>}
      <details className="rounded-2xl border border-border bg-background p-4">
        <summary className="cursor-pointer font-semibold">Chapters · {page + 1} of {sections.length}</summary>
        <ol className="mt-3 divide-y divide-border">
          {indexed.map(({ section, index }) => <li key={index}><button type="button" className="min-h-11 w-full px-2 text-left hover:bg-muted" aria-current={index === page ? "location" : undefined} onClick={() => goTo(index)}>{index + 1}. {section.topic}</button></li>)}
        </ol>
      </details>
      <div ref={reader} className="scroll-mt-24 space-y-5">
        {visible.map(({ section, index }) => <div key={index}>
          <article id={`chapter-${index + 1}`} data-chapter={index} className={`scroll-mt-24 rounded-3xl border border-stone-200 bg-[#fffdf7] px-5 py-7 text-stone-900 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 sm:p-10 ${mode === "book" ? "motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-right-2" : ""}`}>
            <h2 className="mb-4 font-serif text-2xl font-semibold sm:text-3xl">{section.topic}</h2>
            <ReadAloud section={section} activeAudio={activeAudio} />
            <div className={`mt-5 space-y-4 font-serif leading-relaxed ${size === "large" ? "text-xl sm:text-2xl" : "text-lg"}`}>
              <p>{section.lesson}</p>
              {section.detail?.map((paragraph, i) => <p key={i}>{paragraph}</p>)}
              <div className="rounded-2xl bg-teal-500/10 p-4">
                <h3 className="mb-2 font-semibold">Worked example</h3><p>{section.example}</p>
              </div>
              {section.check && <div className="rounded-2xl border border-border p-4">
                <h3 className="mb-2 font-semibold">Try it yourself</h3><p>{section.check.prompt}</p>
                <details className="mt-3"><summary className="cursor-pointer font-semibold text-teal-800 dark:text-teal-200">Reveal solution</summary><p className="mt-2">{section.check.answer}</p></details>
              </div>}
            </div>
          </article>
          {mode === "scroll" && sections.length >= 6 && index === Math.floor(sections.length / 2) - 1 &&
            <div className="mt-5"><AdSlot source="internal" slot="study_resources_inline" dismissKey={`study-guide-${slug}`} /></div>}
        </div>)}
      </div>
      {mode === "book" && <nav aria-label="Chapter navigation" className="flex flex-wrap items-center justify-between gap-2">
        <button type="button" className="study-action" disabled={!page} onClick={() => goTo(page - 1)}>Previous</button>
        <span>{page + 1} / {sections.length}</span>
        <button type="button" className="study-action study-action-primary" disabled={page === sections.length - 1} onClick={() => goTo(page + 1)}>Next chapter</button>
      </nav>}
      {related.length > 0 && <nav aria-label="Related lessons" className="rounded-2xl border border-border bg-background p-4">
        <h2 className="mb-3 font-semibold">Keep studying {code}</h2>
        <ul className="flex flex-wrap gap-2">{related.map(entry => <li key={entry.slug}><Link className="study-action" href={`/study-resources/guides/${entry.slug}`}>{entry.title}</Link></li>)}</ul>
      </nav>}
      <div className="flex flex-wrap gap-2">
        <Link href={practiceId ? `/exam-practice/exams/${practiceId}` : "/exam-practice"} className="study-action study-action-primary">{practiceId ? "Practise these topics" : "Find a practice exam"}</Link>
        <a className="study-action" href={guide.url}>Academic reference</a>
      </div>
    </div>
  </main>
}
