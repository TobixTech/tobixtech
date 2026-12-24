"use client"
import {ShareButton} from "@/components/talk/share-button"
import {openLimitPrompt} from "@/public/uni-assets/limit-prompt.js"

import { DropGuideOpen } from "@/components/drop-guide-open"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { examReading } from "@/lib/cbt/exam-reading"
import { StudyResourceAd } from "@/components/ads/study-resource-ad"


const controlBase = "inline-flex min-h-11 min-w-11 max-w-full items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
const control = `${controlBase} border-stone-300 bg-white text-stone-800 hover:bg-stone-100 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800`
const strongControl = `${controlBase} border-transparent bg-teal-800 text-white hover:bg-teal-900 dark:bg-teal-300 dark:text-slate-950 dark:hover:bg-teal-200`
const textLink = "inline-flex min-h-11 items-center rounded text-sm font-medium text-teal-800 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:text-teal-200"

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
      activeAudio.current = null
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
  return <details className="mt-4">
    <summary className={`${textLink} cursor-pointer list-none`}>{state === "idle" ? "Read aloud" : state === "paused" ? "Audio paused" : "Audio playing"}</summary>
    <div className="mt-1 flex flex-wrap items-center gap-2">
      <button type="button" onClick={toggle} className={`${control} text-teal-900 dark:text-teal-200`}>
        {state === "idle" ? "Listen to this section" : state === "paused" ? "Resume audio" : "Pause audio"}
      </button>
      {state === "idle" && <select aria-label="Reading speed" value={speed} onChange={e => setSpeed(Number(e.target.value))} className={control}>
        {[0.8, 1, 1.25, 1.5].map(rate => <option key={rate} value={rate}>{rate}×</option>)}
      </select>}
    </div>
    {notice && <p role="status" className="mt-2 text-sm text-stone-700 dark:text-slate-300">{notice}</p>}
  </details>
}

export default function GuideReader({ slug, additional, sourceExamId, managedExamId,related=[],limited=false }: { limited?:boolean; related?:{slug:string;title:string}[];slug: string; sourceExamId?: string; managedExamId?: string | null; additional?: { code: string; title: string; url: string; sections: Section[] } }) {
  const guide = additional
  const sections: Section[] = guide?.sections ?? []
  const [page, setPage] = useState(0)
  const [mode, setMode] = useState<"scroll" | "book">("scroll")
  const [size, setSize] = useState("standard")
  const [ready, setReady] = useState(false)
  const [pdfStatus, setPdfStatus] = useState("")
  const [resumeChapter, setResumeChapter] = useState(0)
  const activeAudio = useRef<(() => void) | null>(null)
  const reader = useRef<HTMLDivElement>(null)
  const mobileContents = useRef<HTMLDetailsElement>(null)
  const readingOptions = useRef<HTMLDetailsElement>(null)
  const pendingJump = useRef<{ index: number; focus: boolean } | null>(null)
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
    const jump = pendingJump.current
    if (!jump) return
    const frame = window.requestAnimationFrame(() => {
      const chapter = document.getElementById(`chapter-${jump.index + 1}`)
      if (!chapter) return
      pendingJump.current = null
      if (jump.focus) chapter.querySelector("h2")?.focus({ preventScroll: true })
      chapter.scrollIntoView({ block: "start" })
    })
    return () => window.cancelAnimationFrame(frame)
  }, [mode, page])

  useEffect(() => {
    if (!ready || mode !== "scroll" || !reader.current) return
    const chapters = Array.from(reader.current.querySelectorAll<HTMLElement>("[data-chapter]"))
    let frame = 0
    let lastChapter = -1
    function track() {
      if (frame) return
      frame = window.requestAnimationFrame(() => {
        frame = 0
        // Find the last chapter to cross the reading line, even in the gaps between chapters.
        let low = 0
        let high = chapters.length
        const readingLine = Math.min(180, window.innerHeight * 0.35)
        while (low < high) {
          const middle = Math.floor((low + high) / 2)
          if (chapters[middle].getBoundingClientRect().top <= readingLine) low = middle + 1
          else high = middle
        }
        if (low === 0) return
        const index = low - 1
        if (index !== lastChapter) {
          lastChapter = index
          setPage(index)
        }
      })
    }
    window.addEventListener("scroll", track, { passive: true })
    return () => {
      window.removeEventListener("scroll", track)
      if (frame) window.cancelAnimationFrame(frame)
    }
  }, [mode, ready, slug])

  if (!guide) return <Link href="/study-resources">Back to study resources</Link>
  const title = guide.title
  const code = guide.code
  const sourceUrl = guide.url
  const indexed = sections.map((section, index) => ({ section, index }))
  const visible = mode === "book" ? indexed.slice(page, page + 1) : indexed
  const guidePath = `/study-resources/guides/${slug}`
  const practiceId = managedExamId !== undefined ? managedExamId : sourceExamId && Array.isArray(examReading[sourceExamId]) && examReading[sourceExamId].includes(guidePath)
    ? sourceExamId
    : Object.entries(examReading).find(([, links]) => links.includes(guidePath))?.[0]


  function goTo(index: number) {
    if(limited&&index===sections.length){void openLimitPrompt("study",undefined,sections.length);return}
    if (index < 0 || index >= sections.length) return
    activeAudio.current?.()
    if (mobileContents.current) mobileContents.current.open = false
    setResumeChapter(0)
    setPage(index)
    if (mode === "scroll" || index === page) {
      const chapter = document.getElementById(`chapter-${index + 1}`)
      chapter?.querySelector("h2")?.focus({ preventScroll: true })
      chapter?.scrollIntoView({ block: "start" })
    } else {
      pendingJump.current = { index, focus: true }
    }
  }

  function changeMode(nextMode: "scroll" | "book") {
    if (nextMode === mode) return
    activeAudio.current?.()
    setResumeChapter(0)
    if (readingOptions.current) readingOptions.current.open = false
    pendingJump.current = { index: page, focus: true }
    setMode(nextMode)
  }

  function chapterList() {
    return <ol className="space-y-0.5">
      {indexed.map(({ section, index }) => <li key={index}>
        <button
          type="button"
          aria-current={index === page ? "location" : undefined}
          className={`flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm leading-snug focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${index === page ? "bg-teal-50 font-semibold text-teal-950 dark:bg-teal-950/70 dark:text-teal-100" : "text-stone-700 hover:bg-stone-100 dark:text-slate-300 dark:hover:bg-slate-800"}`}
          onClick={() => goTo(index)}
        >
          <span className="w-5 shrink-0 tabular-nums" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
          <span className="min-w-0 break-words">{section.topic}</span>
        </button>
      </li>)}
      {limited&&<li><button type="button" className={textLink+" min-h-11 px-3"} onClick={()=>goTo(sections.length)}>Continue to next chapter →</button></li>}
    </ol>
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
      write(`Academic reference: ${sourceUrl}`)
      pdf.save(`${slug}.pdf`)
      setPdfStatus("")
    } catch {
      setPdfStatus("The PDF could not be created. Try again or continue reading here.")
    }
  }

  return <main className="min-h-screen bg-[#f6f3ea] px-3 pb-28 pt-4 text-stone-950 dark:bg-slate-950 dark:text-slate-100 sm:px-8 sm:pt-6">
    <div className="mx-auto max-w-[72rem]">
      <header className="border-b border-stone-300/80 pb-3 dark:border-slate-800 sm:pb-5">
        <Link href="/study-resources" className={textLink}>
          <span aria-hidden="true" className="mr-2">←</span> Study library
        </Link>
        <p className="mt-2 text-xs font-semibold uppercase tracking-[0.15em] text-teal-800 dark:text-teal-200">{code} · Study guide</p>
        <h1 className="mt-1 max-w-[32ch] break-words font-serif text-[clamp(1.65rem,4.5vw,3rem)] font-semibold leading-tight tracking-tight">{title}</h1>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-stone-600 dark:text-slate-300">{sections.length} {sections.length === 1 ? "chapter" : "chapters"}{limited?" in online preview":""}</p>
          <ShareButton title={title} url={"https://tobixfuoye.com.ng/study-resources/guides/"+slug} label="Share this study guide"/>
        </div>
        <DropGuideOpen slug={slug} />
      </header>

      <div className="sticky top-[4.5rem] z-20 -mx-1 mt-2 flex min-w-0 flex-wrap items-start justify-between gap-2 bg-[#f6f3ea] px-1 py-2 dark:bg-slate-950 lg:justify-end">
        <details ref={mobileContents} onToggle={event => { if (event.currentTarget.open && readingOptions.current) readingOptions.current.open = false }} className="min-w-0 flex-1 rounded-xl border border-stone-300 bg-white/75 dark:border-slate-700 dark:bg-slate-900 lg:hidden">
          <summary className="min-h-11 cursor-pointer px-3 py-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-teal-700">
            Contents <span className="ml-1 whitespace-nowrap font-normal tabular-nums text-stone-600 dark:text-slate-300">{page + 1}/{sections.length}</span>
          </summary>
          <nav aria-label="Chapters" className="absolute inset-x-1 top-full max-h-[min(55dvh,24rem)] overflow-y-auto overscroll-contain rounded-xl border border-stone-300 bg-white px-1 pb-2 pt-1 shadow-lg dark:border-slate-700 dark:bg-slate-900">{chapterList()}</nav>
        </details>

        <details ref={readingOptions} onToggle={event => { if (event.currentTarget.open && mobileContents.current) mobileContents.current.open = false }} className="max-w-full rounded-xl border border-stone-300 bg-white/75 dark:border-slate-700 dark:bg-slate-900">
          <summary className="min-h-11 cursor-pointer px-3 py-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-teal-700">Reading options</summary>
          <div className="absolute inset-x-1 top-full grid max-h-[min(55dvh,24rem)] gap-3 overflow-y-auto overscroll-contain rounded-xl border border-stone-300 bg-white px-3 pb-3 pt-2 shadow-lg dark:border-slate-700 dark:bg-slate-900 sm:left-auto sm:flex sm:flex-wrap sm:items-end">
            <label className="grid gap-1 text-sm font-medium">Reading view
              <select className={control} value={mode} onChange={event => changeMode(event.target.value === "book" ? "book" : "scroll")}>
                <option value="scroll">Continuous</option>
                <option value="book">One chapter at a time</option>
              </select>
            </label>
            <label className="grid gap-1 text-sm font-medium">Text size
              <select className={control} value={size} onChange={event => setSize(event.target.value)}>
                <option value="standard">Standard</option><option value="large">Large</option>
              </select>
            </label>
            <button type="button" className={control} disabled={pdfStatus === "Preparing PDF…"} onClick={() => void downloadPdf()}>Download PDF</button>
            {pdfStatus && <p role="status" className="w-full break-words text-sm">{pdfStatus}</p>}
          </div>
        </details>
      </div>

      {mode === "scroll" && resumeChapter > 0 &&
        <p className="mt-2"><button type="button" className={textLink} onClick={() => goTo(resumeChapter)}>Continue at chapter {resumeChapter + 1}</button></p>}

      <div className="mt-2 grid min-w-0 gap-5 lg:grid-cols-[minmax(0,16rem)_minmax(0,1fr)]">
        <aside className="hidden min-w-0 lg:block">
          <nav aria-label="Chapters" className="sticky top-36 max-h-[calc(100dvh-10.5rem)] overflow-y-auto overscroll-contain rounded-xl border border-stone-300 bg-white/70 px-2 py-3 dark:border-slate-700 dark:bg-slate-900">
            <h2 className="px-3 pb-2 text-sm font-semibold">Contents</h2>
            {chapterList()}
          </nav>
        </aside>

        <div className="min-w-0">
          <div ref={reader} className="divide-y divide-stone-200 overflow-hidden rounded-2xl border border-stone-200 bg-[#fffdf7] dark:divide-slate-800 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            {visible.map(({ section, index }) => <div key={index}>
              <article id={`chapter-${index + 1}`} data-chapter={index} className="scroll-mt-36 px-4 py-5 sm:px-9 sm:py-9 xl:px-14">
                <div className="mx-auto max-w-[63ch]">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-teal-800 dark:text-teal-200">Chapter {index + 1} of {sections.length}</p>
                  <h2 tabIndex={-1} className="mt-1.5 break-words font-serif text-2xl font-semibold leading-tight focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-700 sm:text-4xl">{section.topic}</h2>

                  <div className={`mt-4 space-y-4 break-words font-serif leading-[1.75] ${size === "large" ? "text-[1.3rem] sm:text-[1.4rem]" : "text-[1.1rem] sm:text-[1.18rem]"}`}>
                    <p>{section.lesson}</p>
                    {section.detail?.map((paragraph, i) => <p key={i}>{paragraph}</p>)}
                    <div className="my-5 border-l-[3px] border-teal-700 bg-teal-50/80 px-4 py-3 dark:border-teal-300 dark:bg-teal-950/70 sm:px-5">
                      <h3 className="mb-1 font-sans text-sm font-semibold text-teal-950 dark:text-teal-100">Worked example</h3>
                      <p>{section.example}</p>
                    </div>
                    {section.check && <div className="border-t border-stone-200 pt-4 dark:border-slate-700">
                      <h3 className="mb-1 font-sans text-sm font-semibold">Check your understanding</h3>
                      <p>{section.check.prompt}</p>
                      <details className="mt-1">
                        <summary className={`${textLink} cursor-pointer font-sans`}>Show solution</summary>
                        <p>{section.check.answer}</p>
                      </details>
                    </div>}
                  </div>
                  <ReadAloud section={section} activeAudio={activeAudio} />
                </div>
              </article>

              {(index + 1) % 3 === 0 && index + 1 < sections.length &&
                <StudyResourceAd afterId={`chapter-${index + 1}`} adIndex={Math.floor(index / 3)} dismissKey={`study-guide-${slug}-${Math.floor(index / 3)}`} className="px-4 py-4 sm:px-8" />}
            </div>)}
          </div>

          {mode === "book" && <nav aria-label="Chapter navigation" className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <button type="button" className={control} disabled={!page} onClick={() => goTo(page - 1)}>Previous</button>
            <span className="text-sm tabular-nums text-stone-600 dark:text-slate-300">{page + 1} / {sections.length}</span>
            <button type="button" className={strongControl} disabled={!limited&&page >= sections.length - 1} onClick={() => goTo(page + 1)}>Next chapter</button>
          </nav>}

          {limited&&mode==="scroll"&&<button type="button" className={strongControl+" mt-4"} onClick={()=>goTo(sections.length)}>Continue to next chapter</button>}
          <footer className="mt-7 space-y-5 border-t border-stone-300 pt-5 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <Link href={practiceId ? `/exam-practice/exams/${practiceId}` : "/exam-practice"} className={strongControl}>{practiceId ? sourceExamId === practiceId ? "Back to this exam" : "Practise these topics" : "Find a practice exam"}</Link>
              <a className={textLink} href={sourceUrl}>Academic reference</a>
            </div>
            {related.length > 0 && <nav aria-label="Related lessons">
              <h2 className="text-sm font-semibold">Keep studying {code}</h2>
              <ul>{related.map(entry => <li key={entry.slug}><Link className={textLink} prefetch={false} href={`/study-resources/guides/${entry.slug}`}>{entry.title}</Link></li>)}</ul>
            </nav>}
          </footer>
        </div>
      </div>
    </div>
  </main>
}
