import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { sectionHref, visibleSections } from "./sections"

export default function UniBixAdmin() {
  return <main className="space-y-7">
    <header className="rounded-2xl border border-cyan-300/20 bg-[#112433] p-5 sm:p-7">
      <h1 className="text-3xl font-bold tracking-tight">UniBix overview</h1>
      <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-300">Choose what you need to review, update or publish.</p>
    </header>
    {visibleSections().map(group => <section key={group.label} aria-label={group.label} className="space-y-2.5">
      <h2 className="text-lg font-semibold">{group.label}</h2>
      <div className="grid gap-2.5 sm:grid-cols-2">
        {group.items.map(item => <Link key={item.id} href={sectionHref(item)} className="group flex min-h-24 items-center gap-3 rounded-2xl border border-slate-700/75 bg-slate-900 px-4 py-3 hover:border-cyan-300/45 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300">
          <div className="min-w-0 flex-1">
            <span className="block font-semibold">{item.title}</span>
            <span className="mt-1 block text-sm leading-snug text-slate-300">{item.description}</span>
          </div>
          <ArrowRight className="size-4 shrink-0 text-slate-400 group-hover:text-cyan-200" aria-hidden="true"/>
        </Link>)}
      </div>
    </section>)}
  </main>
}
