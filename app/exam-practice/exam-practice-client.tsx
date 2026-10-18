"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import useSWR from "swr"
import { ArrowRight, BookOpen, Check, ChevronDown, Clock3, FileQuestion, GraduationCap, Layers, ListChecks, Search, SearchX, X } from "lucide-react"
import type { PracticeExam } from "@/lib/exam-practice"

function BubbleSelect({ label, value, onChange, options, allLabel }: {
  label: string
  value: string
  onChange: (value: string) => void
  options: string[]
  allLabel: string
}) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const rootRef = useRef<HTMLDivElement>(null)
  const items = [{ value: "", text: allLabel }, ...options.map(option => ({ value: option, text: option }))]
  const selected = items.find(item => item.value === value) ?? items[0]

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener("pointerdown", onPointerDown)
    return () => document.removeEventListener("pointerdown", onPointerDown)
  }, [open])

  const toggle = () => {
    setActive(Math.max(0, items.findIndex(item => item.value === value)))
    setOpen(current => !current)
  }
  const choose = (next: string) => { onChange(next); setOpen(false) }

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Escape") { setOpen(false); return }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault()
      if (!open) { toggle(); return }
      setActive(current => (current + (event.key === "ArrowDown" ? 1 : -1) + items.length) % items.length)
    }
    if (event.key === "Enter" && open) { event.preventDefault(); choose(items[active].value) }
  }

  return (
    <div ref={rootRef} className="relative" onKeyDown={onKeyDown}>
      <button
        type="button"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={toggle}
        className={`flex h-12 w-full items-center justify-between rounded-xl border bg-[#070d17] pl-4 pr-3.5 text-left text-sm outline-none transition hover:border-cyan-400/40 focus-visible:ring-2 focus-visible:ring-cyan-400/20 ${open ? "border-cyan-400 ring-2 ring-cyan-400/20" : "border-[#26374d]"}`}
      >
        <span className={`truncate ${value ? "text-[#e6edf5]" : "text-[#a9b8ca]"}`}>{selected.text}</span>
        <ChevronDown size={18} className={`ml-2 shrink-0 text-[#718198] transition-transform duration-300 ${open ? "rotate-180 text-cyan-300" : ""}`} />
      </button>

      {/* Bubble menu */}
      <div
        role="listbox"
        aria-label={label}
        aria-hidden={!open}
        className={`absolute left-0 top-full z-30 mt-3 w-full min-w-[220px] origin-top-left rounded-2xl border border-cyan-400/25 bg-[#0c1626] p-1.5 shadow-[0_24px_48px_-12px_rgba(0,0,0,0.7),0_0_32px_-8px_rgba(34,211,238,0.35)] transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${open ? "translate-y-0 scale-100 opacity-100" : "pointer-events-none -translate-y-3 scale-75 opacity-0"}`}
      >
        {/* Bubble tail */}
        <span aria-hidden className="absolute -top-[7px] left-6 h-3.5 w-3.5 rotate-45 rounded-sm border-l border-t border-cyan-400/25 bg-[#0c1626]" />
        {items.map((item, index) => {
          const isSelected = item.value === value
          return (
            <button
              key={item.value || "all"}
              type="button"
              role="option"
              aria-selected={isSelected}
              tabIndex={-1}
              onClick={() => choose(item.value)}
              onMouseEnter={() => setActive(index)}
              style={{ transitionDelay: open ? `${index * 35 + 60}ms` : "0ms" }}
              className={`relative flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-sm transition-[opacity,transform,background-color,color] duration-300 ${open ? "translate-y-0 opacity-100" : "-translate-y-2 opacity-0"} ${index === active ? "bg-cyan-400/10 text-white" : "text-[#c3d0e0]"} ${isSelected ? "font-semibold text-cyan-300" : ""}`}
            >
              <span className="truncate">{item.text}</span>
              {isSelected && <Check size={16} className="ml-2 shrink-0 text-cyan-300" />}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export default function ExamPracticeClient() {
  const [department, setDepartment] = useState("")
  const [level, setLevel] = useState("")
  const [search, setSearch] = useState("")
  const params = new URLSearchParams()
  if (department) params.set("department", department)
  if (level) params.set("level", level)
  const fetcher = async (url: string) => {
    const response = await fetch(url)
    const body = await response.json()
    if (!response.ok) throw new Error(body.error || "Unable to load exams")
    return body.exams as PracticeExam[]
  }
  const { data: exams = [], error, isLoading: loading } = useSWR<PracticeExam[]>(`/api/exam-practice?${params}`, fetcher)

  const filteredExams = useMemo(() => exams.filter(exam =>
    `${exam.title} ${exam.subject} ${exam.department}`.toLowerCase().includes(search.toLowerCase())
  ), [exams, search])

  const hasFilters = Boolean(department || level || search)
  const resetFilters = () => { setDepartment(""); setLevel(""); setSearch("") }

  return <main className="relative min-h-screen overflow-hidden bg-[#070d17] px-4 pb-24 pt-32 text-[#e6edf5] sm:px-6">
    {/* Ambient lighting */}
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(ellipse_60%_70%_at_20%_0%,rgba(34,211,238,0.16),transparent_70%)]" />
    <div aria-hidden className="pointer-events-none absolute -right-40 top-40 h-[380px] w-[380px] rounded-full bg-cyan-500/[0.06] blur-3xl" />

    <section className="relative mx-auto max-w-6xl">
      <div className="max-w-2xl">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-400/30 bg-cyan-400/10 text-cyan-300 shadow-[0_0_32px_-4px_rgba(34,211,238,0.45)]"><GraduationCap size={28} /></div>
        <p className="mt-6 text-sm font-semibold uppercase tracking-[.18em] text-cyan-300">Exam Practice</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-5xl">Practise like it&apos;s the real exam.</h1>
        <p className="mt-4 text-base leading-7 text-[#a9b8ca]">Build speed, find your weak areas, and review every answer with practice tests designed around your academic path.</p>
      </div>

      {/* Filters */}
      <div className="relative z-20 mt-10 rounded-2xl border border-[#1b2738] bg-[#0c1626]/80 p-4 shadow-[0_1px_0_0_rgba(255,255,255,0.04)_inset,0_20px_40px_-24px_rgba(0,0,0,0.6)] backdrop-blur">
        <div className="grid gap-3 md:grid-cols-[1.5fr_1fr_1fr]">
          <label className="relative block"><span className="sr-only">Search exams</span>
            <Search className="pointer-events-none absolute left-3.5 top-3.5 text-[#718198]" size={18} />
            <input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search subject or exam" className="h-12 w-full rounded-xl border border-[#26374d] bg-[#070d17] pl-11 pr-10 text-sm outline-none transition placeholder:text-[#718198] hover:border-cyan-400/40 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20" />
            {search && <button type="button" onClick={() => setSearch("")} aria-label="Clear search" className="absolute right-2.5 top-2.5 flex h-7 w-7 items-center justify-center rounded-lg text-[#a9b8ca] hover:bg-[#17263a] hover:text-white"><X size={16} /></button>}
          </label>
          <BubbleSelect label="Department" value={department} onChange={setDepartment} allLabel="All departments" options={["Computer Science", "Accounting", "Mass Communication"]} />
          <BubbleSelect label="Level" value={level} onChange={setLevel} allLabel="All levels" options={["100 Level", "200 Level", "300 Level", "400 Level"]} />
        </div>
        <div className="mt-3 flex min-h-8 items-center justify-between gap-3 text-sm">
          <p aria-live="polite" className="text-[#a9b8ca]">
            {loading ? "Loading exams..." : <><span className="font-semibold tabular-nums text-cyan-300">{filteredExams.length}</span> {filteredExams.length === 1 ? "exam" : "exams"} found</>}
          </p>
          {hasFilters && <button type="button" onClick={resetFilters} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-cyan-400/30 bg-cyan-400/10 px-3 font-medium text-cyan-300 transition hover:bg-cyan-400/20"><X size={14} />Reset filters</button>}
        </div>
      </div>

      {error && <p role="alert" className="mt-6 rounded-xl border border-rose-400/30 bg-rose-400/10 p-4 text-sm text-rose-200">{error.message}</p>}

      {loading ? (
        <div aria-busy="true" className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="flex h-[272px] flex-col rounded-2xl border border-[#1b2738] bg-[#0c1626] p-5 motion-safe:animate-pulse">
              <div className="flex gap-2"><div className="h-6 w-28 rounded-full bg-[#17263a]" /><div className="h-6 w-16 rounded-full bg-[#17263a]" /></div>
              <div className="mt-6 h-5 w-3/4 rounded bg-[#17263a]" />
              <div className="mt-3 h-3.5 w-full rounded bg-[#122033]" />
              <div className="mt-2 h-3.5 w-2/3 rounded bg-[#122033]" />
              <div className="mt-auto h-11 rounded-xl bg-[#122033]" />
            </div>
          ))}
        </div>
      ) : filteredExams.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-[#26374d] bg-[#0c1626]/70 px-6 py-16 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-400/10 text-cyan-300">{hasFilters ? <SearchX size={28} /> : <FileQuestion size={28} />}</div>
          <h2 className="mt-5 text-xl font-semibold">{hasFilters ? "No exams match your search" : "No exams published yet"}</h2>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[#a9b8ca]">{hasFilters ? "Try a different subject, department or level, or reset the filters to see everything." : "We're preparing department-specific questions. Check back soon."}</p>
          {hasFilters && <button type="button" onClick={resetFilters} className="mt-6 h-10 rounded-xl bg-cyan-400 px-5 text-sm font-semibold text-[#070d17] transition hover:bg-cyan-300">Reset filters</button>}
        </div>
      ) : (
        <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredExams.map(exam => (
            <article key={exam.id} className="group relative flex h-[272px] flex-col overflow-hidden rounded-2xl border border-[#1b2738] bg-[#0c1626] p-5 shadow-[0_1px_0_0_rgba(255,255,255,0.04)_inset] transition duration-300 hover:-translate-y-1 hover:border-cyan-400/50 hover:shadow-[0_24px_48px_-24px_rgba(34,211,238,0.35)]">
              <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/60 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
              <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-cyan-400/10 opacity-0 blur-2xl transition-opacity duration-300 group-hover:opacity-100" />

              <div className="relative flex flex-wrap gap-2">
                <span className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-cyan-400/25 bg-cyan-400/10 px-2.5 py-1 text-xs font-medium text-cyan-300"><BookOpen size={12} /><span className="truncate">{exam.department}</span></span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#26374d] bg-[#17263a] px-2.5 py-1 text-xs text-[#c3d0e0]"><Layers size={12} />{exam.level}</span>
              </div>

              <h2 className="relative mt-5 line-clamp-2 text-lg font-semibold leading-snug">{exam.title}</h2>
              <p className="relative mt-2 line-clamp-2 text-sm leading-6 text-[#a9b8ca]">{exam.description || `${exam.subject} practice questions for ${exam.department}.`}</p>

              <div className="relative mt-auto">
                <div className="flex items-center gap-4 pb-4 text-xs text-[#a9b8ca]">
                  <span className="inline-flex items-center gap-1.5"><ListChecks size={14} className="text-cyan-300" />{exam.total_questions} questions</span>
                  <span className="inline-flex items-center gap-1.5"><Clock3 size={14} className="text-cyan-300" />{exam.duration_minutes} mins</span>
                </div>
                {/* Update this href to match your exam route */}
                <Link href={`/exam-practice/${exam.id}`} className="flex h-11 items-center justify-between rounded-xl border border-cyan-400/30 bg-cyan-400/10 px-4 text-sm font-semibold text-cyan-300 transition duration-300 group-hover:border-cyan-400 group-hover:bg-cyan-400 group-hover:text-[#070d17] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400">
                  Start Exam
                  <ArrowRight size={18} className="transition-transform duration-300 group-hover:translate-x-1" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  </main>
}
