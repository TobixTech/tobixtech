import Link from "next/link"
import { ArrowLeft, ArrowUpRight, Smartphone } from "lucide-react"
import { AdminNavigation } from "./admin-navigation"
import { adminRoot, type AdminSection } from "./sections"

type NavigationGroup = { label: string; items: readonly AdminSection[] }

export function AdminWorkspace({ children, groups }: { children: React.ReactNode; groups: NavigationGroup[] }) {
  return <div className="dark min-h-screen bg-[#0b1220] text-slate-100 [color-scheme:dark]">
    <div className="mx-auto w-full max-w-[90rem] px-4 pb-12 sm:px-7">
      <header className="flex flex-wrap items-center justify-between gap-y-2 border-b border-slate-700/75 py-4">
        <div className="flex flex-wrap items-center gap-x-4">
          <Link href="/admin" className="inline-flex min-h-11 items-center gap-2 text-sm text-slate-300 hover:text-white">
            <ArrowLeft className="size-4" aria-hidden="true"/> TobixFuoye Admin
          </Link>
          <Link href={adminRoot} className="inline-flex min-h-11 items-center gap-2 font-semibold">
            <Smartphone className="size-5 text-cyan-300" aria-hidden="true"/> UniBix Admin
          </Link>
        </div>
        <Link href="/unibix" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-cyan-200 hover:underline">
          Public app page <ArrowUpRight className="size-4" aria-hidden="true"/>
        </Link>
      </header>
      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-8">
        <aside><AdminNavigation groups={groups}/></aside>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  </div>
}
