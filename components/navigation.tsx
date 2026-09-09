"use client"

import { useEffect, useRef, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { ChevronDown, Home, Menu, Sparkles, X, Search } from "lucide-react"
import { ThemeToggle } from "@/components/theme-toggle"

const navItems = [
  { name: "Home", href: "/" },
  { name: "About", href: "/about" },
  { name: "Courses", href: "/courses" },
  { name: "FUOYE Guide", href: "/admission" },
  { name: "News", href: "/news" },
  { name: "Accommodation", href: "/accommodation" },
  { name: "Talk to Tobix", href: "/talk" },
  { name: "FAQ", href: "/faq" },
  { name: "Blog", href: "/blog" },
  { name: "Contact", href: "/contact" },
]

export function Navigation() {
  const pathname = usePathname()
  const [isOpen, setIsOpen] = useState(false)
  const [isVisible, setIsVisible] = useState(false)
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    const handleScroll = () => {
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

  const closeMenu = () => setIsOpen(false)
  const focusAccommodationSearch = () => {
    closeMenu()
    if (pathname !== "/accommodation") {
      window.location.href = "/accommodation#accommodation-search"
      return
    }
    document.getElementById("accommodation-search")?.focus()
  }

  if (pathname.startsWith("/payment/")) return null

  return (
    <>
      <nav className="fixed left-0 right-0 top-0 z-50 pointer-events-none" aria-label="Primary navigation">
        <div className="mx-auto flex max-w-7xl items-center justify-between rounded-b-3xl border-x border-b border-border/60 bg-background/90 px-5 py-3 shadow-lg shadow-black/5 backdrop-blur-xl sm:px-8">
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
            {[
              { name: "Home", href: "/" },
              { name: "Accommodation", href: "/accommodation" },
              { name: "Admission", href: "/admission" },
              { name: "Roommates", href: "/accommodation/roommate" },
              { name: "Request a Room", href: "/accommodation/request" },
            ].map((item) => (
              <Link key={item.name} href={item.href} className={`rounded-full px-3 py-2 text-xs font-medium transition-colors ${pathname === item.href || (item.href === "/accommodation" && pathname.startsWith("/accommodation")) ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}>
                {item.name}
              </Link>
            ))}
          </div>
          <div className="pointer-events-auto hidden items-center gap-2 lg:flex">
            <button type="button" onClick={focusAccommodationSearch} aria-label="Search accommodations" className="rounded-full p-2 text-muted-foreground hover:bg-muted hover:text-foreground"><Search className="h-4 w-4" /></button>
            <ThemeToggle />
            <Link href="/accommodation/request" className="rounded-full bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90">Request a Room</Link>
          </div>
        </div>
      </nav>

      <div
        className={`fixed bottom-5 left-1/2 z-50 -translate-x-1/2 transition-all duration-500 ease-out ${
          isVisible || isOpen ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-5 opacity-0"
        }`}
      >
        <div className="relative flex items-center gap-1 rounded-2xl border border-border/70 bg-background/80 p-1.5 shadow-2xl shadow-black/30 backdrop-blur-xl">
          <Link
            href="/accommodation"
            className="flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-foreground/8 hover:text-foreground"
          >
            <Home className="h-4 w-4" />
            <span className="hidden min-[380px]:inline">Accommodation</span>
          </Link>
          <span className="h-6 w-px bg-border/80" aria-hidden="true" />
          <Link
            href="/tobix-ai"
            className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-foreground/8 hover:text-foreground"
          >
            <Sparkles className="h-4 w-4" />
            <span className="hidden min-[380px]:inline">TobixAI</span>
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
          <div className="grid grid-cols-2 gap-1 pt-2">
            {navItems.map((item) => (
              <Link
                key={item.name}
                href={item.href}
                onClick={closeMenu}
                className={`rounded-xl px-3 py-2.5 text-sm transition-colors ${
                  pathname === item.href
                    ? "bg-foreground/10 text-foreground"
                    : "text-muted-foreground hover:bg-foreground/8 hover:text-foreground"
                }`}
              >
                {item.name}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </>
  )
}

export default Navigation
