"use client"

import { useState } from "react"

type PackSummary = { title: string; questionCount: number }
export type CourseCoverage = { code: string; online: boolean; published: PackSummary[]; drafts: PackSummary[] }
const filters = ["Needs a pack", "Has a draft", "Published", "All courses"] as const
type Filter = (typeof filters)[number]
const pageSize = 25

export function OfflinePracticeCoverage({ courses, enabled }: { courses: CourseCoverage[]; enabled: boolean }) {
  const [filter, setFilter] = useState<Filter>("Needs a pack")
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(0)
  const onlineCourses = courses.filter(course => course.online).length
  const coveredCourses = courses.filter(course => course.online && course.published.length).length
  const publishedPacks = courses.reduce((total, course) => total + course.published.length, 0)
  const query = search.toUpperCase().replace(/[^A-Z0-9]/g, "")
  const filtered = courses.filter(course => {
    if (query && !course.code.includes(query)) return false
    if (filter === "Needs a pack") return course.online && !course.published.length
    if (filter === "Has a draft") return course.drafts.length > 0
    if (filter === "Published") return course.published.length > 0
    return true
  })
  const shown = filtered.slice(page * pageSize, (page + 1) * pageSize)
  const maxPage = Math.ceil(filtered.length / pageSize)
  const button = "min-h-11 rounded-xl border border-slate-600 px-3 text-sm font-semibold hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 disabled:opacity-45"
  return <section aria-label="Offline CBT course coverage" className="space-y-4">
    {!enabled && <p role="status" className="rounded-xl border border-amber-400/30 bg-amber-300/10 p-3 text-sm text-amber-100">Offline downloads are disabled in this deployment.</p>}
    <dl className="grid grid-cols-1 gap-2 min-[440px]:grid-cols-3">
      {[
        { name: "CBT courses covered", value: coveredCourses + " / " + onlineCourses },
        { name: "Courses needing a pack", value: onlineCourses - coveredCourses },
        { name: "Published packs", value: publishedPacks },
      ].map(metric => <div key={metric.name} className="rounded-xl border border-slate-700 bg-slate-900 p-4">
        <dt className="text-sm text-slate-300">{metric.name}</dt><dd className="mt-1 text-2xl font-semibold tabular-nums">{metric.value}</dd>
      </div>)}
    </dl>
    <p className="text-sm leading-relaxed text-slate-300">Downloads use the separate offline practice library. A course may have several online exams and one or more offline packs.</p>
    <div className="space-y-3 rounded-2xl border border-slate-700 bg-slate-900 p-4">
      <label className="flex max-w-xs flex-col gap-1 text-sm font-semibold">Search by course code
        <input type="search" value={search} placeholder="e.g. ACC 203" maxLength={30} onChange={event => { setSearch(event.target.value); setPage(0) }}
          className="min-h-11 rounded-xl border border-slate-600 bg-slate-950 px-3 font-normal focus-visible:outline-2 focus-visible:outline-cyan-300"/>
      </label>
      <div className="flex flex-wrap gap-2" aria-label="Filter offline practice courses">
        {filters.map(value => <button key={value} type="button" aria-pressed={value === filter}
          className={button + (value === filter ? " border-cyan-300/60 bg-cyan-300/10 text-cyan-100" : "")}
          onClick={() => { setFilter(value); setPage(0) }}>{value}</button>)}
      </div>
      <p role="status" className="text-sm text-slate-300">{filtered.length} {filtered.length === 1 ? "course" : "courses"} found</p>
      {shown.length ? <ul className="divide-y divide-slate-700 border-y border-slate-700">
        {shown.map(course => <li key={course.code} className="grid gap-2 py-3 sm:grid-cols-[7rem_minmax(0,1fr)]">
          <span className="font-semibold">{course.code}</span>
          <div className="space-y-1.5">
            {!course.published.length && !course.drafts.length && <p className="text-sm text-slate-400">No pack yet</p>}
            {[...course.published.map(pack => ({ ...pack, state: "Published" })), ...course.drafts.map(pack => ({ ...pack, state: "Draft" }))].map((pack, i) =>
              <p key={i} className="break-words text-sm text-slate-200">
                <span className={pack.state === "Published" ? "text-cyan-200" : "text-amber-200"}>{pack.state}</span> · {pack.title} · {pack.questionCount} questions
              </p>)}
            {!course.online && <p className="text-xs text-slate-400">No matching published CBT course</p>}
          </div>
        </li>)}
      </ul> : <p className="rounded-xl border border-dashed border-slate-700 p-4 text-sm text-slate-300">No courses match these filters.</p>}
      {maxPage > 1 && <nav aria-label="Offline coverage pages" className="flex flex-wrap items-center gap-2">
        <button type="button" className={button} disabled={page === 0} onClick={() => setPage(value => value - 1)}>Previous</button>
        <span className="px-2 text-sm text-slate-300">Page {page + 1} of {maxPage}</span>
        <button type="button" className={button} disabled={page + 1 >= maxPage} onClick={() => setPage(value => value + 1)}>Next</button>
      </nav>}
    </div>
  </section>
}
