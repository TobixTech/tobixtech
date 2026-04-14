"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Menu, X, Home, BookOpen, User, Phone, Briefcase, GraduationCap, MessageSquare, Users, Map } from "lucide-react"
import { Button } from "@/components/ui/button"
import Image from "next/image"

const navItems = [
  { name: "FUOYE Hub", href: "/" },
  { name: "Accommodation", href: "/accommodation" },
  { name: "Cut-off Marks", href: "/admission" },
  { name: "JAMB Guide", href: "/jamb-guide" },
  { name: "Community", href: "/community" },
  { name: "Courses", href: "/courses" },
  { name: "About Tobix", href: "/about" },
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
          ? "bg-[#080d17]/90 backdrop-blur-md border-b border-white/8 shadow-lg shadow-black/20"
          : "bg-transparent"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">

          {/* Logo — TobixTech X FUOYE */}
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
            <div className="flex items-center gap-2 text-sm font-bold">
              <span className="text-white group-hover:text-cyan-400 transition-colors duration-200 tracking-tight">
                TobixTech
              </span>
              <span className="text-white/30 font-light">×</span>
              <span className="text-cyan-400 tracking-tight">FUOYE</span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden lg:flex items-center gap-1">
            {navItems.map((item) => {
              const isActive = pathname === item.href
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`relative px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 ${
                    isActive
                      ? "text-cyan-400 bg-cyan-400/10"
                      : "text-gray-400 hover:text-white hover:bg-white/5"
                  }`}
                >
                  {item.name}
                  {isActive && (
                    <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-3 h-0.5 bg-cyan-400 rounded-full" />
                  )}
                </Link>
              )
            })}
          </div>

          {/* Right CTA */}
          <div className="hidden lg:flex items-center gap-3">
            <Button
              asChild
              size="sm"
              className="bg-cyan-400 hover:bg-cyan-300 text-[#080d17] font-bold text-xs px-4 rounded-lg shadow-md shadow-cyan-400/20 transition-all duration-200 hover:-translate-y-0.5"
            >
              <Link href="/accommodation">Find a Room</Link>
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
        <div className="bg-[#0c1220] border-t border-white/8 px-4 py-4 space-y-1">
          {/* Mobile brand row */}
          <div className="flex items-center gap-2 px-3 py-2 mb-3 border-b border-white/8 pb-4">
            <Image src="/tobix-logo.jpg" alt="Tobix Technology" width={28} height={28} className="rounded-md" />
            <span className="text-white font-bold text-sm tracking-tight">TobixTech</span>
            <span className="text-white/30 font-light text-sm">×</span>
            <span className="text-cyan-400 font-bold text-sm tracking-tight">FUOYE</span>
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
                    : "text-gray-400 hover:text-white hover:bg-white/5"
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
              <Link href="/accommodation" onClick={() => setIsOpen(false)}>
                Find Accommodation Near FUOYE
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </nav>
  )
}
