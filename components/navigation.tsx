"use client"

import { useEffect, useRef, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { ArrowRight, BookOpen, ChevronDown, Home, Menu, Sparkles, X, Search } from "lucide-react"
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
  const [isOpen, setIsOpen] = useState(false) // bottom dock menu (unchanged)
  const [isVisible, setIsVisible] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false) // NEW: top menu sheet
  const [scrolled, setScrolled] = useState(false) // NEW
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 8)
      setIsVisible(true)
      if (hideTimer.current) clearTimeout(hideTimer.current)
      hideTimer.current = setTimeout(() => {
        setIsVisible(false)
        setIsOpen(false)
      }, 8000)
    }

    window.addEventListener("scroll", handleScroll, { passive: true })
    return () => {
      window.removeEventListener("scroll", handleScroll)
      if (hideTimer.current) clearTimeout(hideTimer.current)
    }
  }, [])

  // NEW: close the sheet on navigation / Escape, and lock page scroll while open
  useEffect(() => { setMenuOpen(false) }, [pathname])
  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : ""
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setMenuOpen(false) }
    window.addEventListener("keydown", onKey)
    return () => { document.body.style.overflow = ""; window.removeEventListener("keydown", onKey) }
  }, [menuOpen])

  const closeMenu = () => setIsOpen(false)
  const focusAccommodationSearch = () => {
    closeMenu()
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
              className="flex h-10 w-10 items-center justify-center rounded-full border border-border/70 text-foreground transition-colors hover:bg-muted"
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
                  tabIndex={menuOpen?0:-1} className={`rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${pathname===item.href?"bg-primary/10 text-primary":"text-foreground/80 hover:bg-muted hover:text-foreground"}`}>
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

      {/* Bottom dock: unchanged */}
      <div
        className={`fixed bottom-3 left-1/2 z-50 lg:hidden -translate-x-1/2 transition-all duration-500 ease-out ${
          isVisible || isOpen ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-5 opacity-0"
        }`}
      >
        <div className="relative flex max-w-[calc(100vw-1rem)] items-center gap-1 rounded-2xl border border-border/70 bg-background/80 p-1.5 shadow-2xl shadow-black/30 backdrop-blur-xl">
          <Link
            href="/accommodation"
            className="flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-foreground/8 hover:text-foreground"
          >
            <Home className="h-4 w-4" />
            <span className="hidden min-[380px]:inline">Accommodation</span>
          </Link>
          <span className="h-6 w-px bg-border/80" aria-hidden="true" />
          <Link
            href="/exam-practice"
            className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-foreground/8 hover:text-foreground"
          >
            <BookOpen className="h-4 w-4" />
            <span className="hidden min-[380px]:inline">Study</span>
          </Link>
          <button
            type="button"
            onClick={() => setIsOpen((open) => !open)}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-foreground/8 hover:text-foreground"
            aria-expanded={isOpen}
            aria-label={isOpen ? "Close navigation menu" : "Open navigation menu"}
          >
            {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        <div
          className={`absolute bottom-full left-1/2 mb-3 w-[min(21rem,calc(100vw-2rem))] -translate-x-1/2 origin-bottom rounded-2xl border border-border/70 bg-background/90 p-2 shadow-2xl shadow-black/30 backdrop-blur-xl transition-all duration-300 ${
            isOpen ? "scale-100 opacity-100" : "pointer-events-none scale-95 opacity-0"
          }`}
          aria-hidden={!isOpen}
        >
          <div className="flex items-center justify-between border-b border-border/70 px-3 pb-2 pt-1">
            <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">Explore Tobix</span>
            <ChevronDown className="h-3.5 w-3.5 rotate-180 text-muted-foreground" />
          </div>
          <div className="max-h-[50vh] space-y-3 overflow-y-auto pt-2">
            {navSections.map(section=><section key={section.title}>
              <h2 className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{section.title}</h2>
              <div className="grid grid-cols-2 gap-1">{section.items.map(item=><Link key={item.href} href={item.href}
                onClick={closeMenu} className={`rounded-xl px-3 py-2.5 text-xs transition-colors ${pathname===item.href?"bg-foreground/10 text-foreground":"text-muted-foreground hover:bg-foreground/8 hover:text-foreground"}`}>{item.name}</Link>)}</div>
            </section>)}
          </div>
        </div>
      </div>
    </>
  )
}

export default Navigation
