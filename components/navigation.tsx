"use client"

import { useEffect, useRef, useState } from "react"
import { SiteBrandLogo } from "@/components/site-brand-logo"
import {AppLink} from "@/components/unibix/install-prompt"
import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { ArrowRight, BookOpen, Building2, ClipboardCheck, Home, Menu, Sparkles, X, Search } from "lucide-react"
import { ThemeToggle } from "@/components/theme-toggle"

const navSections = [
  { title: "Student Essentials", items: [
    { name:"Student Guides",href:"/guides" },
    { name:"Practice CBT",href:"/exam-practice" },
    { name:"Study Materials",href:"/study-resources" },
    { name:"Ask TobixAI",href:"/tobix-ai" },
  ] },
  { title:"Housing & Admission", items: [
    { name:"Accommodation",href:"/accommodation" },
    { name:"Find Roommate",href:"/accommodation/roommate" },
    { name:"Request a Room",href:"/accommodation/request" },
    { name:"Admission Hub",href:"/admission" },
    { name:"JAMB Guide",href:"/jamb-guide" },
  ] },
  { title:"Community & Help", items: [
    { name:"Student Discussions",href:"/talk" },
    { name:"School Updates",href:"/news" },
    { name:"Blog",href:"/blog" },
    { name:"FAQ",href:"/faq" },
    { name:"Report or Review",href:"/review-support" },
    { name:"Contact",href:"/contact" },
    { name:"About TobixFuoye",href:"/about" },
  ] },
] as const

const topLinks = [
  { name:"Home",href:"/" },
  { name:"Student Guides",href:"/guides" },
  { name:"CBT",href:"/exam-practice" },
  { name:"Housing",href:"/accommodation" },
  { name:"Admission",href:"/admission" },
  { name:"Community",href:"/talk" },
]



const mobileStops = [
  { href: "/", label: "Home", Icon: Home },
  { href: "/exam-practice", label: "CBT", Icon: ClipboardCheck },
  { href: "/study-resources", label: "Study", Icon: BookOpen },
  { href: "/accommodation", label: "Housing", Icon: Building2 },
]

const campusQuickLinks = [
  { href: "/admission", label: "Admission Hub", description: "Entry requirements and JAMB guidance" },
  { href: "/accommodation/roommate", label: "Roommates", description: "Find a student to share with" },
  { href: "/news", label: "School Updates", description: "FUOYE notices and deadlines" },
  { href: "/talk", label: "Tobix Talk", description: "Student discussions" },
  { href: "/review-support", label: "Help & feedback", description: "Report a problem or share feedback" },
]

export function Navigation() {
  const pathname = usePathname()
  const [menuOpen, setMenuOpen] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [filter,setFilter] = useState("")
  const term=filter.trim().toLowerCase()
  const results=navSections.flatMap(group=>[...group.items]).filter(item=>
    (item.name+" "+item.href.replaceAll("-"," ")).toLowerCase().includes(term))
  const campusDialog = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    setMenuOpen(false)
    campusDialog.current?.close()
    setMobileMenuOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!menuOpen && !mobileMenuOpen) return
    const original = document.body.style.overflow
    document.body.style.overflow = "hidden"
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && menuOpen) setMenuOpen(false)
    }
    window.addEventListener("keydown", onKey)
    return () => {
      document.body.style.overflow = original
      window.removeEventListener("keydown", onKey)
    }
  }, [menuOpen, mobileMenuOpen])

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 64rem)")
    const onLayoutChange = () => {
      setMenuOpen(false)
      campusDialog.current?.close()
      setMobileMenuOpen(false)
    }
    desktop.addEventListener("change", onLayoutChange)
    return () => desktop.removeEventListener("change", onLayoutChange)
  }, [])

  function openCampusMenu() {
    const dialog = campusDialog.current
    if (!dialog || dialog.open) return
    dialog.showModal()
    setMobileMenuOpen(true)
  }

  const focusAccommodationSearch = () => {
    setMenuOpen(false)
    if (pathname !== "/accommodation") {
      window.location.href = "/accommodation#accommodation-search"
      return
    }
    document.getElementById("accommodation-search")?.focus()
  }

  if (pathname.startsWith("/payment/") || /^\/exam-practice\/[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(pathname) || pathname.startsWith("/exam-practice/test/") || pathname.startsWith("/exam-practice/result/") || pathname.startsWith("/exam-practice/review/")) return null

  const isActive = (href: string) =>
    pathname === href || (href === "/accommodation" && pathname.startsWith("/accommodation")) || (href === "/exam-practice" && pathname.startsWith("/exam-practice"))

  return (
    <>
      {menuOpen && (
        <div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm" onClick={() => setMenuOpen(false)} aria-hidden="true" />
      )}

      {/* Keep the header in document flow so scrolling content never passes underneath it. */}
      <nav className="pointer-events-none relative z-50 shrink-0" aria-label="Primary navigation">
        <div className="campus-header mx-auto flex max-w-7xl items-center justify-between gap-2 rounded-b-3xl border-x border-b border-border/60 bg-background/90 px-3 py-2.5 shadow-lg shadow-black/5 backdrop-blur-xl sm:px-6 lg:px-4 xl:px-8">
          <div className="pointer-events-auto flex min-w-0 shrink-0 items-center gap-2 sm:gap-3">
            <Link
              href="/"
              className="group flex shrink-0 items-center gap-1.5 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary min-[360px]:gap-2 sm:gap-3"
              aria-label="TobixFuoye Hub by Ikeh Dominion home"
            >
              <SiteBrandLogo size={42} priority className="max-w-12 rounded-xl shadow-lg shadow-black/20 transition-transform duration-300 group-hover:scale-105 min-[360px]:max-w-none" />
              <span className="flex flex-col whitespace-nowrap leading-none">
                <span className="text-xs font-semibold tracking-tight text-foreground min-[360px]:text-sm">TobixFuoye Hub</span>
                <span className="mt-1 text-[9px] font-medium tracking-wide text-muted-foreground min-[360px]:text-[10px] min-[360px]:tracking-[0.12em]">
                  <span className="lg:hidden">FUOYE STUDENT HUB</span>
                  <span className="hidden lg:inline">By Ikeh Dominion</span>
                </span>
              </span>
            </Link>
            <AppLink className={`inline-flex min-h-11 shrink-0 items-center gap-1 rounded-xl border px-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:gap-1.5 sm:px-2.5 ${pathname === "/unibix" ? "border-primary/50 bg-primary/15 text-primary" : "border-primary/25 bg-primary/5 text-foreground hover:border-primary/50 hover:bg-primary/10"}`}
            >
              <Image src="/unibix-store/app-icon.webp" alt="" width={24} height={24} className="h-6 w-6 shrink-0 rounded-lg" />
              <span className="whitespace-nowrap">UniBix app</span>
            </AppLink>
          </div>

          <div className="pointer-events-auto hidden items-center gap-1 lg:flex">
            {topLinks.map((item) => (
              <Link key={item.name} href={item.href} className={`whitespace-nowrap rounded-full px-2.5 py-2 text-xs font-medium transition-colors xl:px-3 ${isActive(item.href) ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}>
                {item.name}
              </Link>
            ))}
          </div>

          <div className="pointer-events-auto flex items-center gap-2">
            <button type="button" onClick={focusAccommodationSearch} aria-label="Search accommodations" className="hidden rounded-full p-2 text-muted-foreground hover:bg-muted hover:text-foreground lg:block"><Search className="h-4 w-4" /></button>
            <ThemeToggle />
            <Link href="/accommodation/request" className="hidden rounded-full bg-primary whitespace-nowrap px-3 py-2 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90 lg:inline-block xl:px-4">Request a Room</Link>
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen}
              aria-controls="site-menu"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              className="hidden h-11 w-11 items-center justify-center rounded-full border border-border/70 text-foreground transition-colors hover:bg-muted lg:flex"
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        <div
          id="site-menu"
          className={`absolute inset-x-0 top-full mx-auto hidden max-w-7xl px-3 pt-2 lg:block transition-all duration-300 ${menuOpen ? "pointer-events-auto translate-y-0 opacity-100" : "pointer-events-none -translate-y-3 opacity-0"}`}
          aria-hidden={!menuOpen}
        >
          <div className="max-h-[calc(100dvh-75px)] overflow-y-auto rounded-2xl border border-border/70 bg-background/95 p-3 shadow-2xl shadow-black/40 backdrop-blur-xl">
            <p className="px-3 pb-2 pt-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">Explore Tobix</p>
            <div className="grid gap-3 md:grid-cols-3">
              {navSections.map(section=><section key={section.title} className="rounded-xl bg-muted/20 p-2">
                <h2 className="px-2 pb-2 text-[11px] font-bold uppercase tracking-[.1em] text-muted-foreground">{section.title}</h2>
                <div className="grid gap-1">{section.items.map(item=><Link key={item.href} href={item.href}
                  tabIndex={menuOpen?0:-1} className={`flex min-h-11 items-center rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${pathname===item.href?"bg-primary/10 text-primary":"text-foreground/80 hover:bg-muted hover:text-foreground"}`}>
                  {item.name}</Link>)}</div>
              </section>)}
            </div>
            <div className="mt-3 grid gap-2 border-t border-border/70 pt-3 sm:grid-cols-2">
              <Link href="/accommodation/request" tabIndex={menuOpen ? 0 : -1} className="flex items-center justify-center gap-2 rounded-2xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground hover:bg-primary/90">
                Request a Room <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/tobix-ai" tabIndex={menuOpen ? 0 : -1} className="flex items-center justify-center gap-2 rounded-2xl border border-border/70 px-4 py-3 text-sm font-semibold hover:bg-muted">
                <Sparkles className="h-4 w-4" /> Ask TobixAI
              </Link>
            </div>
          </div>
        </div>
      </nav>

      <nav aria-label="Mobile shortcuts" className="mobile-dock fixed inset-x-0 bottom-0 z-30 lg:hidden">
        <div className="campus-dock-inner">
          <div className="campus-stops">
            {mobileStops.map(({ href, label, Icon }) => {
              const active = isActive(href) || (href === "/study-resources" && pathname.startsWith("/study-resources/"))
              return (
                <Link key={href} href={href} aria-current={active ? "location" : undefined} className="campus-tab">
                  <span className="campus-icon"><Icon size={17} aria-hidden="true" /></span>
                  {label}
                </Link>
              )
            })}
          </div>
          <button type="button" aria-controls="campus-directory" aria-expanded={mobileMenuOpen}
            aria-haspopup="dialog" onClick={openCampusMenu} className="campus-tab campus-ticket">
            <Menu size={17} aria-hidden="true" />
            More
          </button>
        </div>
      </nav>

      <dialog id="campus-directory" ref={campusDialog} aria-labelledby="campus-directory-title"
        className="campus-directory" onClose={() => {setMobileMenuOpen(false);setFilter("")}}
        onClick={(event) => { if (event.target === event.currentTarget) campusDialog.current?.close() }}>
        <div className="campus-directory-inner">
          <div className="campus-directory-heading">
            <div>
              <p>Campus directory</p>
              <h2 id="campus-directory-title">Quick links</h2>
            </div>
            <button type="button" aria-label="Close campus directory" className="campus-directory-close"
              onClick={() => campusDialog.current?.close()} autoFocus>
              <X size={20} aria-hidden="true" />
            </button>
          </div>
          <label className="campus-filter">
            <Search size={18} aria-hidden="true"/>
            <input type="search" aria-label="Search campus links" placeholder="Find a campus service" value={filter} onChange={e=>setFilter(e.target.value)}/>
          </label>
          {term?<div className="campus-quick-links">
            {!results.length&&<p role="status">No matches. Try CBT, study or room.</p>}
            {results.map(item=><Link key={item.href} href={item.href} className="campus-quick-link" onClick={()=>campusDialog.current?.close()}>
              <strong>{item.name}</strong><ArrowRight size={16} aria-hidden="true"/>
            </Link>)}
          </div>:<>
          <div className="campus-quick-links">
            {campusQuickLinks.map(({href, label, description}) => (
              <Link key={href} href={href} onClick={() => campusDialog.current?.close()} className="campus-quick-link">
                <span><strong>{label}</strong><small>{description}</small></span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            ))}
          </div>
          <details className="campus-all-links">
            <summary>All site links</summary>
            {navSections.map(({ title, items }) => (
              <section key={title}>
                <h3>{title}</h3>
                {items.map(({ name, href }) => (
                  <Link key={href} href={href} onClick={() => campusDialog.current?.close()}>{name}</Link>
                ))}
              </section>
            ))}
          </details>
          </>}
        </div>
      </dialog>

    </>
  )
}

export default Navigation

