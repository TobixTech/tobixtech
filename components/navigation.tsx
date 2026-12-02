"use client"

import { useEffect, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { ArrowRight, BookOpen, Building2, Home, Menu, Sparkles, X, Search } from "lucide-react"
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


export function Navigation() {
  const pathname = usePathname()
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [dockHidden, setDockHidden] = useState(false)

  useEffect(() => {
    let previous = Math.max(0, window.scrollY)
    const onScroll = () => {
      const current = Math.max(0, window.scrollY)
      setScrolled(current > 8)
      if (current <= 48) {
        setDockHidden(false)
        previous = current
      } else if (Math.abs(current - previous) >= 12) {
        setDockHidden(current > previous)
        previous = current
      }
    }
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  // NEW: close the sheet on navigation / Escape, and lock page scroll while open
  useEffect(() => { setMenuOpen(false); setDockHidden(false) }, [pathname])
  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : ""
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setMenuOpen(false) }
    window.addEventListener("keydown", onKey)
    return () => { document.body.style.overflow = ""; window.removeEventListener("keydown", onKey) }
  }, [menuOpen])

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

      <nav className="fixed left-0 right-0 top-0 z-50 pointer-events-none" aria-label="Primary navigation">
        <div className={`mx-auto flex max-w-7xl items-center justify-between rounded-b-3xl border-x border-b border-border/60 bg-background/90 px-3 py-2.5 backdrop-blur-xl transition-shadow sm:px-8 ${scrolled ? "shadow-xl shadow-black/20" : "shadow-lg shadow-black/5"}`}>
          <Link
            href="/"
            className="pointer-events-auto group flex shrink-0 items-center gap-3"
            aria-label="TobixFuoye Hub by Ikeh Dominion home"
          >
            <Image
              src="/tobix-logo.jpg"
              alt="TobixFuoye Hub logo"
              width={42}
              height={42}
              priority
              className="rounded-xl object-cover shadow-lg shadow-black/20 transition-transform duration-300 group-hover:scale-105"
            />
            <span className="flex flex-col leading-none">
              <span className="text-sm font-semibold tracking-tight text-foreground">TobixFuoye Hub</span>
              <span className="mt-1 text-[10px] font-medium tracking-[0.12em] text-muted-foreground">By Ikeh Dominion</span>
            </span>
          </Link>

          <div className="pointer-events-auto hidden items-center gap-1 lg:flex">
            {topLinks.map((item) => (
              <Link key={item.name} href={item.href} className={`rounded-full px-3 py-2 text-xs font-medium transition-colors ${isActive(item.href) ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}>
                {item.name}
              </Link>
            ))}
          </div>

          <div className="pointer-events-auto flex items-center gap-2">
            <button type="button" onClick={focusAccommodationSearch} aria-label="Search accommodations" className="hidden rounded-full p-2 text-muted-foreground hover:bg-muted hover:text-foreground lg:block"><Search className="h-4 w-4" /></button>
            <ThemeToggle />
            <Link href="/accommodation/request" className="hidden rounded-full bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90 lg:inline-block">Request a Room</Link>
            {/* NEW: always-visible menu button (phones + desktop) */}
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen}
              aria-controls="site-menu"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-border/70 text-foreground transition-colors hover:bg-muted"
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* NEW: menu sheet */}
        <div
          id="site-menu"
          className={`mx-auto max-w-7xl px-3 pt-2 transition-all duration-300 ${menuOpen ? "pointer-events-auto translate-y-0 opacity-100" : "pointer-events-none -translate-y-3 opacity-0"}`}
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

      <nav aria-label="Mobile shortcuts" data-scroll-hidden={dockHidden && !menuOpen} className="mobile-dock fixed inset-x-3 bottom-[calc(.75rem+env(safe-area-inset-bottom))] z-30 mx-auto max-w-sm lg:hidden">
        <div className="mobile-dock-surface grid grid-cols-4 gap-1 rounded-[1.5rem] p-1">
          {[
            { href: "/", label: "Home", Icon: Home },
            { href: "/exam-practice", label: "Study", Icon: BookOpen },
            { href: "/accommodation", label: "Housing", Icon: Building2 },
          ].map(({ href, label, Icon }) => {
            const active = isActive(href) || (label === "Study" && pathname.startsWith("/study-resources"))
            return <Link key={href} href={href} aria-current={active ? "location" : undefined}
              className="mobile-dock-tab">
              <Icon size={18} aria-hidden="true"/>{label}
            </Link>
          })}
          <button type="button" aria-controls="site-menu" aria-expanded={menuOpen} onClick={() => setMenuOpen(open => !open)} className="mobile-dock-tab">
            {menuOpen ? <X size={18} aria-hidden="true"/> : <Menu size={18} aria-hidden="true"/>}Menu
          </button>
        </div>
      </nav>

    </>
  )
}

export default Navigation
