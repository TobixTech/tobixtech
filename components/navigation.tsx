"use client"

import { useState, useRef, useEffect } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Button } from "@/components/ui/button"
import { ThemeToggle } from "@/components/theme-toggle"
import { Menu, X, ChevronDown, Code, Zap, BookOpen, User, Mail } from "lucide-react"

const navItems = [
  {
    href: "/",
    label: "Home",
    icon: null,
  },
  {
    href: "/projects",
    label: "Projects",
    icon: Code,
    dropdown: [
      { href: "/projects", label: "All Projects" },
      { href: "/projects?category=web", label: "Web Development" },
      { href: "/projects?category=mobile", label: "Mobile Apps" },
      { href: "/projects?category=design", label: "UI/UX Design" },
    ],
  },
  {
    href: "/skills",
    label: "Skills",
    icon: Zap,
    dropdown: [
      { href: "/skills", label: "All Skills" },
      { href: "/skills#frontend", label: "Frontend" },
      { href: "/skills#backend", label: "Backend" },
      { href: "/skills#tools", label: "Tools & Technologies" },
    ],
  },
  {
    href: "/courses",
    label: "Courses",
    icon: BookOpen,
    dropdown: [
      { href: "/courses", label: "All Courses" },
      { href: "/courses/meta-facebook-ads", label: "Facebook Ads Mastery" },
      { href: "/courses/web-development-fundamentals", label: "Web Development" },
      { href: "/courses/react-nextjs-bootcamp", label: "React & Next.js" },
    ],
  },
  {
    href: "/about",
    label: "About",
    icon: User,
  },
  {
    href: "/contact",
    label: "Contact",
    icon: Mail,
  },
]

export function Navigation() {
  const [isOpen, setIsOpen] = useState(false)
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null)
  const pathname = usePathname()
  const dropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setActiveDropdown(null)
      }
    }

    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  const handleDropdownToggle = (label: string) => {
    setActiveDropdown(activeDropdown === label ? null : label)
  }

  return (
    <nav className="sticky top-0 z-50 backdrop-blur-sm bg-white/90 dark:bg-slate-900/90 shadow-sm border-b transition-all duration-300">
      <div className="max-w-7xl mx-auto px-4 md:px-12 lg:px-24">
        <div className="flex justify-between items-center py-4">
          <Link href="/" className="text-2xl font-bold text-blue-500 hover:scale-105 transition-transform duration-300">
            Tobix<span className="text-slate-800 dark:text-white">Tech</span>
          </Link>

          <div className="hidden md:flex items-center space-x-8" ref={dropdownRef}>
            <div className="flex space-x-6">
              {navItems.map((item) => (
                <div key={item.href} className="relative">
                  {item.dropdown ? (
                    <div className="relative">
                      <button
                        onClick={() => handleDropdownToggle(item.label)}
                        className={`nav-link flex items-center space-x-1 py-2 transition-colors duration-300 ${
                          pathname === item.href ? "text-blue-500" : "hover:text-blue-500"
                        }`}
                      >
                        {item.icon && <item.icon className="h-4 w-4" />}
                        <span>{item.label}</span>
                        <ChevronDown
                          className={`h-3 w-3 transition-transform duration-300 ${
                            activeDropdown === item.label ? "rotate-180" : ""
                          }`}
                        />
                      </button>

                      {activeDropdown === item.label && (
                        <div className="absolute top-full left-0 mt-2 w-48 bg-white dark:bg-slate-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 py-2 dropdown-enter-active">
                          {item.dropdown.map((dropdownItem) => (
                            <Link
                              key={dropdownItem.href}
                              href={dropdownItem.href}
                              className="block px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-slate-700 transition-colors duration-200"
                              onClick={() => setActiveDropdown(null)}
                            >
                              {dropdownItem.label}
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <Link
                      href={item.href}
                      className={`nav-link flex items-center space-x-1 py-2 transition-colors duration-300 ${
                        pathname === item.href ? "text-blue-500" : "hover:text-blue-500"
                      }`}
                    >
                      {item.icon && <item.icon className="h-4 w-4" />}
                      <span>{item.label}</span>
                    </Link>
                  )}
                </div>
              ))}
            </div>
            <ThemeToggle />
          </div>

          <div className="md:hidden flex items-center space-x-4">
            <ThemeToggle />
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsOpen(!isOpen)}
              className="hover:bg-gray-100 dark:hover:bg-slate-700 transition-colors duration-300"
            >
              {isOpen ? (
                <X className="h-5 w-5 transition-transform duration-300 rotate-90" />
              ) : (
                <Menu className="h-5 w-5 transition-transform duration-300" />
              )}
            </Button>
          </div>
        </div>

        {/* Mobile Menu */}
        {isOpen && (
          <div className="md:hidden py-4 space-y-4 border-t border-gray-200 dark:border-gray-700 dropdown-enter-active">
            {navItems.map((item) => (
              <div key={item.href}>
                <Link
                  href={item.href}
                  className={`flex items-center space-x-2 py-2 transition-colors duration-300 ${
                    pathname === item.href ? "text-blue-500" : "hover:text-blue-500"
                  }`}
                  onClick={() => setIsOpen(false)}
                >
                  {item.icon && <item.icon className="h-4 w-4" />}
                  <span>{item.label}</span>
                </Link>
                {item.dropdown && (
                  <div className="ml-6 mt-2 space-y-2">
                    {item.dropdown.map((dropdownItem) => (
                      <Link
                        key={dropdownItem.href}
                        href={dropdownItem.href}
                        className="block text-sm text-gray-600 dark:text-gray-300 hover:text-blue-500 transition-colors duration-200"
                        onClick={() => setIsOpen(false)}
                      >
                        {dropdownItem.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </nav>
  )
}
