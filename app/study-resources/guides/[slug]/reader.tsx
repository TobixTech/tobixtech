"use client"

import { useState } from "react"
import Link from "next/link"
import { AdSlot } from "@/components/ads/ad-slot"
import guides from "./guides.json"
import caseGuides from "./case-guides.json"

export default function GuideReader({ slug }: { slug: string }) {
  const [page, setPage] = useState(0)
  const guide = caseGuides.find(entry => entry.slug === slug) ?? guides.find(entry => entry.code.toLowerCase().replace(" ", "-") === slug)
  if (!guide) return <Link href="/study-resources">Back to study resources</Link>
  const section = guide.sections[page]
  return <main className="min-h-screen bg-stone-100 px-4 py-8 text-stone-900 dark:bg-slate-950 dark:text-slate-100">
    <div className="mx-auto max-w-2xl space-y-5">
      <Link href="/study-resources" className="underline">Study resources</Link>
      <header><p>{guide.code}</p><h1 className="font-serif text-4xl">{guide.title}</h1></header>
      <label className="block">Chapter <select className="rounded border bg-transparent p-2" value={page} onChange={event => setPage(Number(event.target.value))}>{guide.sections.map((s,i) => <option key={s.topic} value={i}>{i+1}. {s.topic}</option>)}</select></label>
      <article key={page} aria-live="polite" className="min-h-64 space-y-5 rounded-r-2xl border-l-4 border-teal-700 bg-amber-50 p-6 font-serif text-lg leading-8 text-stone-900 shadow-md motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-right-2 sm:p-10">
        <h2 className="text-2xl font-semibold">{section.topic}</h2><p>{section.lesson}</p><h3 className="font-semibold">Worked example</h3><p>{section.example}</p>
      </article>
      <nav aria-label="Chapters" className="flex items-center justify-between"><button className="p-3 underline disabled:opacity-40" disabled={!page} onClick={() => setPage(page-1)}>Previous</button><span>{page+1} / {guide.sections.length}</span><button className="p-3 underline disabled:opacity-40" disabled={page===guide.sections.length-1} onClick={() => setPage(page+1)}>Next</button></nav>
      <a className="underline" href={guide.url}>Read the academic source</a>
      <AdSlot slot="study_resources_inline" dismissKey="study-guide-sponsor" />
    </div>
  </main>
}
