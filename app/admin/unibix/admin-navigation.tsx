"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { AreaChart, Bell, BookOpen, ChevronDown, ClipboardList, Gift, House, LayoutDashboard, LifeBuoy, MessageCircle, Smartphone, Store } from "lucide-react"
import { adminRoot, sectionHref, type AdminSection } from "./sections"

export const icons = {
  support: LifeBuoy, housing: House, marketplace: Store, talk: MessageCircle,
  study: BookOpen, cbt: ClipboardList, drops: Gift,
  android: Smartphone, notifications: Bell, analytics: AreaChart,
}

type Group = { label: string; items: readonly AdminSection[] }
const control = "flex min-h-11 items-center gap-2.5 rounded-xl px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"

export function AdminNavigation({ groups }: { groups: Group[] }) {
  const pathname = usePathname()
  const selected = groups.flatMap(group => group.items).find(item => pathname === sectionHref(item))?.title
    ?? (pathname === adminRoot + "/shared-bookings" ? "Housing" : "Overview")
  function link(href: string, title: string, Icon: typeof LayoutDashboard, active: boolean) {
    return <Link href={href} aria-current={active ? "page" : undefined} className={control + (active
      ? " bg-cyan-300/10 font-semibold text-cyan-200"
      : " text-slate-300 hover:bg-slate-800 hover:text-white")}>
      <Icon className="size-4 shrink-0" aria-hidden="true"/>{title}
    </Link>
  }
  const links = <nav aria-label="UniBix admin" className="space-y-5">
    {link(adminRoot, "Overview", LayoutDashboard, pathname === adminRoot)}
    {groups.map(group => <div key={group.label}>
      <p className="mb-1 px-3 text-xs font-semibold text-slate-400">{group.label}</p>
      <ul>{group.items.map(item => <li key={item.id}>
        {link(sectionHref(item), item.title, icons[item.icon], pathname === sectionHref(item) || item.id === "housing" && pathname === adminRoot + "/shared-bookings")}
      </li>)}</ul>
    </div>)}
  </nav>
  return <>
    <div className="hidden rounded-2xl border border-slate-700/70 bg-slate-900/90 p-3 lg:block">{links}</div>
    <details key={pathname} className="group rounded-xl border border-slate-700 bg-slate-900 lg:hidden">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 px-4 text-sm font-semibold [&::-webkit-details-marker]:hidden">
        <span>Admin menu <span className="ml-2 font-normal text-slate-300">· {selected}</span></span>
        <ChevronDown className="size-4 group-open:rotate-180" aria-hidden="true"/>
      </summary>
      <div className="border-t border-slate-700 p-3">{links}</div>
    </details>
  </>
}
