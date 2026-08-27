"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Menu, X, ChevronDown } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ThemeToggle } from "@/components/theme-toggle"
import Image from "next/image"

const navItems = [
  { name: "Home", href: "/" },
  { name: "About", href: "/about" },
  { name: "Courses", href: "/courses" },
  { name: "FUOYE Guide", href: "/admission" },
  { name: "News", href: "/news" },
  { name: "Accommodation", href: "/accommodation" },
  // Talk to Tobix — community Q&A board. Highest-leverage SEO surface
  // because each thread becomes a crawlable, comment-rich page that
  // matches long-tail student queries.
  { name: "Talk to Tobix", href: "/talk" },
  { name: "FAQ", href: "/faq" },
  { name: "Blog", href: "/blog" },
  { name: "Contact", href: "/contact" },
]

export function Navigation() {
  const [isOpen, setIsOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const pathname = usePathname()

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20)
    window.addEventListener("scroll", handleScroll)
    return () => window.removeEventListener("scroll", handleScroll)
  }, [])

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled
          ? "bg-background/90 backdrop-blur-md border-b border-border shadow-lg shadow-black/10 dark:shadow-black/30"
          : "bg-transparent"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">

          {/* Logo — Ikeh Dominion / TobixTech */}
          <Link href="/" className="flex items-center gap-3 group shrink-0">
            <div className="relative">
              <Image
                src="/tobix-logo.jpg"
                alt="Tobix Technology Logo"
                width={34}
                height={34}
                className="rounded-lg object-cover group-hover:scale-105 transition-transform duration-200"
              />
            </div>
            <div className="flex flex-col leading-none">
              <span className="text-foreground group-hover:text-cyan-400 transition-colors duration-200 tracking-tight text-sm font-bold">
                Ikeh Dominion
              </span>
              <span className="text-cyan-400 text-xs font-medium tracking-wide">Tobix Technology</span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden lg:flex items-center gap-1">
            {navItems.slice(0, 4).map((item) => {
              const isActive = pathname === item.href
              return (
                <Link key={item.name} href={item.href} className={`px-3 py-2 rounded-md text-xs font-medium transition-colors ${isActive ? "text-foreground bg-foreground/8" : "text-muted-foreground hover:text-foreground hover:bg-foreground/5"}`}>
                  {item.name}
                </Link>
              )
            })}
            <details className="relative group">
              <summary className="flex cursor-pointer list-none items-center gap-1 rounded-md px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-foreground/5 hover:text-foreground">
                Explore <ChevronDown className="h-3 w-3 transition-transform group-open:rotate-180" />
              </summary>
              <div className="absolute right-0 top-full mt-2 w-72 rounded-xl border border-border/70 bg-background/90 p-2 shadow-2xl shadow-black/20 backdrop-blur-xl">
                <div className="px-3 pb-2 pt-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">Student tools</div>
                {navItems.slice(4).map((item) => (
                  <Link key={item.name} href={item.href} className="flex items-center rounded-lg px-3 py-2.5 text-sm text-muted-foreground transition-colors hover:bg-foreground/8 hover:text-foreground">
                    {item.name}
                  </Link>
                ))}
              </div>
            </details>
          </div>

          {/* Right CTA */}
          <div className="hidden lg:flex items-center gap-3">
            <ThemeToggle />
            <Button
              asChild
              size="sm"
              className="bg-cyan-400 hover:bg-cyan-300 text-[#080d17] font-bold text-xs px-4 rounded-lg shadow-md shadow-cyan-400/20 transition-all duration-200 hover:-translate-y-0.5"
            >
              <Link href="/courses">Get Started</Link>
            </Button>
          </div>

          {/* Mobile menu button */}
          <button
            className="lg:hidden w-9 h-9 flex items-center justify-center rounded-lg border border-white/10 text-gray-400 hover:text-white hover:border-cyan-400/40 transition-all duration-200"
            onClick={() => setIsOpen(!isOpen)}
            aria-label="Toggle menu"
          >
            {isOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation */}
      <div
        className={`lg:hidden transition-all duration-300 ease-in-out overflow-hidden ${
          isOpen ? "max-h-[600px] opacity-100" : "max-h-0 opacity-0"
        }`}
      >
        <div className="bg-background border-t border-border px-4 py-4 space-y-1">
          {/* Mobile brand row */}
          <div className="flex items-center gap-2 px-3 py-2 mb-3 border-b border-border pb-4">
            <Image src="/tobix-logo.jpg" alt="Tobix Technology" width={28} height={28} className="rounded-md" />
            <div className="flex flex-col leading-none flex-1">
              <span className="text-foreground font-bold text-sm tracking-tight">Ikeh Dominion</span>
              <span className="text-cyan-400 text-xs">Tobix Technology</span>
            </div>
            <ThemeToggle />
          </div>

          {navItems.map((item) => {
            const isActive = pathname === item.href
            return (
              <Link
                key={item.name}
                href={item.href}
                onClick={() => setIsOpen(false)}
                className={`flex items-center justify-between px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? "text-cyan-400 bg-cyan-400/10 border border-cyan-400/20"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted"
                }`}
              >
                <span>{item.name}</span>
                {isActive && <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />}
              </Link>
            )
          })}

          <div className="pt-3">
            <Button
              asChild
              className="w-full bg-cyan-400 hover:bg-cyan-300 text-[#080d17] font-bold rounded-xl"
            >
              <Link href="/courses" onClick={() => setIsOpen(false)}>
                Explore Courses
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </nav>
  )
}
