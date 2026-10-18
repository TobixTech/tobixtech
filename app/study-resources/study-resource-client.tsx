"use client"

import { useMemo, useState } from "react"
import useSWR from "swr"
import {
  ArrowDownToLine,
  ArrowRight,
  BookOpen,
  BookOpenCheck,
  FileQuestion,
  FileText,
  GraduationCap,
  Layers3,
  PlayCircle,
  RotateCcw,
  Search,
  SearchX,
  Sparkles,
} from "lucide-react"
import type { StudentResource } from "@/lib/student-resources"

async function fetchResources(url: string): Promise<StudentResource[]> {
  const response = await fetch(url)
  const body = await response.json()
  if (!response.ok) throw new Error(body.error || "Unable to load study resources")
  return body.resources as StudentResource[]
}

function ResourceIcon({ fileType }: { fileType: string }) {
  if (fileType === "video") return <PlayCircle size={20} />
  if (fileType === "past_question") return <FileQuestion size={20} />
  if (fileType === "study_guide") return <BookOpenCheck size={20} />
  return <FileText size={20} />
}

export default function StudyResourcesClient() {
  const [search, setSearch] = useState("")
  const [category, setCategory] = useState("All resources")
  const [department, setDepartment] = useState("All departments")
  const [level, setLevel] = useState("All levels")
  const { data: resources = [], error, isLoading, mutate } = useSWR<StudentResource[]>("/api/student-resources", fetchResources)

  const categories = useMemo(() => [...new Set(resources.map(resource => resource.category))].sort(), [resources])
  const departments = useMemo(() => [...new Set(resources.map(resource => resource.department).filter(value => value !== "General"))].sort(), [resources])
  const levels = useMemo(() => [...new Set(resources.map(resource => resource.level).filter(value => value !== "All levels"))].sort(), [resources])
  const filteredResources = useMemo(() => {
    const query = search.trim().toLowerCase()
    return resources.filter(resource => {
      const matchesCategory = category === "All resources" || resource.category === category
      const matchesDepartment = department === "All departments" || resource.department === department || resource.department === "General"
      const matchesLevel = level === "All levels" || resource.level === level || resource.level === "All levels"
      const searchable = `${resource.title} ${resource.description ?? ""} ${resource.course_code ?? ""} ${resource.category} ${resource.department} ${resource.level}`.toLowerCase()
      return matchesCategory && matchesDepartment && matchesLevel && searchable.includes(query)
    })
  }, [resources, search, category, department, level])

  const hasFilters = search.trim() !== "" || category !== "All resources" || department !== "All departments" || level !== "All levels"
  const resetFilters = () => {
    setSearch("")
    setCategory("All resources")
    setDepartment("All departments")
    setLevel("All levels")
  }
  const courseCount = new Set(resources.map(resource => resource.course_code).filter(Boolean)).size

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#f5f7f4] px-4 pb-24 pt-28 text-slate-900 dark:bg-[#080e16] dark:text-slate-100 sm:px-6 sm:pt-32">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[650px] bg-[radial-gradient(ellipse_65%_58%_at_4%_0%,rgba(6,182,212,0.12),transparent_70%)] dark:bg-[radial-gradient(ellipse_65%_58%_at_4%_0%,rgba(34,211,238,0.11),transparent_70%)]" />
      <section className="relative mx-auto max-w-7xl">
        <div className="relative isolate overflow-hidden rounded-[2rem] bg-[#071b2b] px-6 py-9 text-white shadow-[0_28px_80px_-38px_rgba(6,45,65,0.7)] sm:px-10 sm:py-12 lg:px-14 lg:py-14">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_82%_15%,rgba(34,211,238,0.24),transparent_31%),radial-gradient(circle_at_100%_100%,rgba(56,189,248,0.12),transparent_35%)]" />
          <div className="grid items-center gap-10 lg:grid-cols-[1.2fr_0.8fr] lg:gap-14">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-cyan-200/20 bg-cyan-100/10 px-3 py-1.5 text-xs font-semibold tracking-wide text-cyan-100">
                <Sparkles size={14} />
                FUOYE STUDY TOOLKIT
              </div>
              <h1 className="mt-6 max-w-xl text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl lg:text-[3.6rem]">
                The right material. <span className="text-cyan-300">Right on time.</span>
              </h1>
              <p className="mt-5 max-w-lg text-base leading-7 text-cyan-50/75 sm:text-lg">
                Find course notes, past questions, and study guides in one organised library. Search by course or narrow things down to your department and level.
              </p>
              <a href="#resource-library" className="mt-8 inline-flex h-12 items-center gap-3 rounded-xl bg-cyan-300 px-5 text-sm font-bold text-[#06202d] transition hover:-translate-y-0.5 hover:bg-cyan-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-300">
                Browse study resources
                <ArrowRight size={17} />
              </a>
            </div>

            <div className="relative mx-auto w-full max-w-sm">
              <div className="relative rounded-[1.6rem] border border-white/10 bg-white/[0.07] p-5 shadow-2xl backdrop-blur-sm sm:p-6">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-300 text-[#06202d]"><GraduationCap size={21} /></span>
                  <div>
                    <p className="text-sm font-semibold">A better way to revise</p>
                    <p className="mt-0.5 text-xs text-cyan-50/55">Everything in one place</p>
                  </div>
                </div>
                <div className="my-6 h-px bg-white/10" />
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-black/15 px-4 py-4">
                    <p className="text-2xl font-semibold tracking-tight tabular-nums">{isLoading ? "—" : resources.length}</p>
                    <p className="mt-1 text-[10px] font-semibold tracking-[0.12em] text-cyan-50/55">RESOURCES</p>
                  </div>
                  <div className="rounded-xl bg-black/15 px-4 py-4">
                    <p className="text-2xl font-semibold tracking-tight tabular-nums">{isLoading ? "—" : courseCount}</p>
                    <p className="mt-1 text-[10px] font-semibold tracking-[0.12em] text-cyan-50/55">COURSES</p>
                  </div>
                </div>
                <div className="mt-4 flex items-center gap-3 rounded-xl border border-white/10 px-3.5 py-3">
                  <BookOpen size={16} className="text-cyan-300" />
                  <span className="text-xs text-cyan-50/70">Notes, guides, and past questions</span>
                </div>
              </div>
              <div aria-hidden="true" className="absolute -bottom-4 -right-3 flex h-12 w-12 rotate-6 items-center justify-center rounded-2xl bg-cyan-300 text-[#06202d] shadow-lg sm:-right-5"><Layers3 size={21} /></div>
            </div>
          </div>
        </div>

        <div id="resource-library" className="scroll-mt-28 pt-12 sm:pt-16">
          <div className="mb-6">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-cyan-700 dark:text-cyan-300">Built for your next study session</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">Study resource library</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">Search and filter materials shared for FUOYE students.</p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_12px_40px_-28px_rgba(15,23,42,0.25)] dark:border-slate-800 dark:bg-slate-900/80 sm:p-5">
            <div className="grid gap-4 md:grid-cols-[1.4fr_1fr_1fr]">
              <label className="block min-w-0">
                <span className="mb-2 block text-xs font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">Search resources</span>
                <span className="relative block">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                  <input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search by title, course code, or topic" className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 pl-11 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-cyan-400 focus:border-cyan-500 focus:bg-white focus:ring-4 focus:ring-cyan-500/10 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-950" />
                </span>
              </label>
              <label className="block min-w-0">
                <span className="mb-2 block text-xs font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">Department</span>
                <select value={department} onChange={event => setDepartment(event.target.value)} className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm text-slate-800 outline-none transition hover:border-cyan-400 focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
                  <option>All departments</option>
                  {departments.map(value => <option key={value}>{value}</option>)}
                </select>
              </label>
              <label className="block min-w-0">
                <span className="mb-2 block text-xs font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">Level</span>
                <select value={level} onChange={event => setLevel(event.target.value)} className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm text-slate-800 outline-none transition hover:border-cyan-400 focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
                  <option>All levels</option>
                  {levels.map(value => <option key={value}>{value}</option>)}
                </select>
              </label>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
              {["All resources", ...categories].map(value => (
                <button key={value} type="button" onClick={() => setCategory(value)} aria-pressed={category === value} className={`rounded-full border px-3.5 py-2 text-xs font-semibold transition ${category === value ? "border-cyan-700 bg-cyan-700 text-white dark:border-cyan-400 dark:bg-cyan-400 dark:text-slate-950" : "border-slate-200 bg-white text-slate-600 hover:border-cyan-300 hover:text-cyan-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-cyan-500 dark:hover:text-cyan-200"}`}>
                  {value}
                </button>
              ))}
              <span aria-live="polite" className="ml-auto text-xs text-slate-500 dark:text-slate-400">
                {isLoading ? "Loading…" : `${filteredResources.length} ${filteredResources.length === 1 ? "resource" : "resources"}`}
              </span>
            </div>
          </div>

          {error && (
            <div role="alert" className="mt-5 flex flex-col justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-800 dark:border-rose-900/70 dark:bg-rose-950/40 dark:text-rose-200 sm:flex-row sm:items-center">
              <p>{error.message || "Unable to load study resources. Please try again."}</p>
              <button type="button" onClick={() => void mutate()} className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-lg border border-rose-300 px-3 font-semibold transition hover:bg-rose-100 dark:border-rose-800 dark:hover:bg-rose-900/50">
                <RotateCcw size={14} />
                Try again
              </button>
            </div>
          )}

          {isLoading ? (
            <div aria-busy="true" className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, index) => <div key={index} className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"><div className="h-11 w-11 rounded-xl bg-slate-100 dark:bg-slate-800" /><div className="mt-6 h-4 w-2/3 rounded bg-slate-200 dark:bg-slate-700" /><div className="mt-3 h-3 w-full rounded bg-slate-100 dark:bg-slate-800" /><div className="mt-2 h-3 w-3/4 rounded bg-slate-100 dark:bg-slate-800" /><div className="mt-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800" /></div>)}
            </div>
          ) : error && resources.length === 0 ? null : filteredResources.length === 0 ? (
            <div className="mt-6 rounded-3xl border border-dashed border-slate-300 bg-white/70 px-6 py-16 text-center dark:border-slate-700 dark:bg-slate-900/50">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-50 text-cyan-700 dark:bg-cyan-400/10 dark:text-cyan-300">{hasFilters ? <SearchX size={26} /> : <FileQuestion size={26} />}</div>
              <h3 className="mt-5 text-lg font-semibold">{hasFilters ? "No resources match those filters" : "No study resources published yet"}</h3>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600 dark:text-slate-400">{hasFilters ? "Try another search or clear your filters to browse the full library." : "Study resources added to the library will appear here. Check back soon."}</p>
              {hasFilters && <button type="button" onClick={resetFilters} className="mt-5 h-10 rounded-xl bg-cyan-700 px-4 text-sm font-semibold text-white transition hover:bg-cyan-800 dark:bg-cyan-400 dark:text-slate-950 dark:hover:bg-cyan-300">Clear filters</button>}
            </div>
          ) : (
            <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredResources.map((resource, index) => (
                <article key={resource.id} className="group relative flex min-h-[270px] flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_10px_32px_-24px_rgba(15,23,42,0.3)] transition duration-300 hover:-translate-y-1 hover:border-cyan-300 hover:shadow-[0_22px_44px_-24px_rgba(15,23,42,0.25)] dark:border-slate-800 dark:bg-slate-900 dark:hover:border-cyan-500/60">
                  <div aria-hidden="true" className={`absolute inset-x-0 top-0 h-1 ${index % 2 === 0 ? "bg-gradient-to-r from-cyan-400 to-sky-300" : "bg-gradient-to-r from-sky-400 to-cyan-300"}`} />
                  <div className="flex items-start justify-between gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700 dark:bg-cyan-400/10 dark:text-cyan-300"><ResourceIcon fileType={resource.file_type} /></span>
                    <span className="rounded-full bg-cyan-50 px-3 py-1.5 text-xs font-semibold text-cyan-800 dark:bg-cyan-400/10 dark:text-cyan-200">{resource.category}</span>
                  </div>
                  <h3 className="mt-5 line-clamp-2 text-lg font-semibold leading-snug tracking-tight">{resource.title}</h3>
                  <p className="mt-2 line-clamp-3 text-sm leading-6 text-slate-600 dark:text-slate-400">{resource.description || "Open this learning material to support your studies."}</p>
                  <div className="mt-auto">
                    <div className="my-4 h-px bg-slate-100 dark:bg-slate-800" />
                    <div className="mb-4 flex flex-wrap gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                      {resource.course_code && <span className="rounded-md bg-slate-100 px-2 py-1 dark:bg-slate-800">{resource.course_code}</span>}
                      <span className="rounded-md bg-slate-100 px-2 py-1 dark:bg-slate-800">{resource.department}</span>
                      <span className="rounded-md bg-slate-100 px-2 py-1 dark:bg-slate-800">{resource.level}</span>
                    </div>
                    <a href={resource.resource_url} target="_blank" rel="noopener noreferrer" className="flex h-11 items-center justify-between rounded-xl bg-[#071b2b] px-4 text-sm font-semibold text-white transition hover:bg-cyan-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-600 dark:bg-cyan-400 dark:text-slate-950 dark:hover:bg-cyan-300">
                      Open resource
                      <ArrowDownToLine size={17} />
                    </a>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  )
}
