"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { ThemeToggle } from "@/components/theme-toggle"
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@/components/ui/navigation-menu"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { Menu, Bot, GraduationCap, Users, Mail } from "lucide-react"

const courses = [
  {
    title: "Google Ads Mastery",
    href: "/courses/google-ads-mastery",
    description: "Master Google Ads with advanced strategies and techniques",
  },
  {
    title: "Facebook Ads Pro",
    href: "/courses/meta-facebook-ads",
    description: "Professional Facebook and Instagram advertising",
  },
  {
    title: "Pinterest Ads Pro",
    href: "/courses/pinterest-ads-pro",
    description: "Visual marketing mastery with Pinterest advertising",
  },
  {
    title: "Snapchat Ads Advanced",
    href: "/courses/snapchat-ads-advanced",
    description: "Advanced Snapchat advertising for Gen Z marketing",
  },
  {
    title: "Web Development",
    href: "/courses/web-development-fundamentals",
    description: "Learn HTML, CSS, JavaScript and modern web development",
  },
  {
    title: "React & Next.js",
    href: "/courses/react-nextjs-bootcamp",
    description: "Build modern web applications with React and Next.js",
  },
]

export function Navigation() {
  const pathname = usePathname()
  const [isOpen, setIsOpen] = React.useState(false)

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 items-center justify-between">
        <div className="flex items-center space-x-4">
          <Link href="/" className="flex items-center space-x-2">
            <GraduationCap className="h-6 w-6 text-primary" />
            <span className="font-bold text-xl gradient-text">Tobix Tech</span>
          </Link>
        </div>

        {/* Desktop Navigation */}
        <NavigationMenu className="hidden md:flex">
          <NavigationMenuList>
            <NavigationMenuItem>
              <Link href="/" legacyBehavior passHref>
                <NavigationMenuLink
                  className={cn(
                    "group inline-flex h-10 w-max items-center justify-center rounded-md bg-background px-4 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground focus:outline-none disabled:pointer-events-none disabled:opacity-50 data-[active]:bg-accent/50 data-[state=open]:bg-accent/50",
                    pathname === "/" && "bg-accent/50",
                  )}
                >
                  Home
                </NavigationMenuLink>
              </Link>
            </NavigationMenuItem>

            <NavigationMenuItem>
              <NavigationMenuTrigger>Courses</NavigationMenuTrigger>
              <NavigationMenuContent>
                <ul className="grid w-[400px] gap-3 p-4 md:w-[500px] md:grid-cols-2 lg:w-[600px]">
                  {courses.map((course) => (
                    <li key={course.title}>
                      <NavigationMenuLink asChild>
                        <Link
                          href={course.href}
                          className="block select-none space-y-1 rounded-md p-3 leading-none no-underline outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground"
                        >
                          <div className="text-sm font-medium leading-none">{course.title}</div>
                          <p className="line-clamp-2 text-sm leading-snug text-muted-foreground">
                            {course.description}
                          </p>
                        </Link>
                      </NavigationMenuLink>
                    </li>
                  ))}
                </ul>
              </NavigationMenuContent>
            </NavigationMenuItem>

            <NavigationMenuItem>
              <Link href="/about" legacyBehavior passHref>
                <NavigationMenuLink
                  className={cn(
                    "group inline-flex h-10 w-max items-center justify-center rounded-md bg-background px-4 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground focus:outline-none disabled:pointer-events-none disabled:opacity-50 data-[active]:bg-accent/50 data-[state=open]:bg-accent/50",
                    pathname === "/about" && "bg-accent/50",
                  )}
                >
                  About
                </NavigationMenuLink>
              </Link>
            </NavigationMenuItem>

            <NavigationMenuItem>
              <Link href="/contact" legacyBehavior passHref>
                <NavigationMenuLink
                  className={cn(
                    "group inline-flex h-10 w-max items-center justify-center rounded-md bg-background px-4 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground focus:outline-none disabled:pointer-events-none disabled:opacity-50 data-[active]:bg-accent/50 data-[state=open]:bg-accent/50",
                    pathname === "/contact" && "bg-accent/50",
                  )}
                >
                  Contact
                </NavigationMenuLink>
              </Link>
            </NavigationMenuItem>
          </NavigationMenuList>
        </NavigationMenu>

        <div className="flex items-center space-x-2">
          <Button asChild variant="ghost" size="sm" className="hidden md:flex">
            <Link href="/ai-chat" className="flex items-center space-x-2">
              <Bot className="h-4 w-4" />
              <span>AI Assistant</span>
            </Link>
          </Button>
          <ThemeToggle />

          {/* Mobile Navigation */}
          <Sheet open={isOpen} onOpenChange={setIsOpen}>
            <SheetTrigger asChild className="md:hidden">
              <Button variant="ghost" size="icon">
                <Menu className="h-5 w-5" />
                <span className="sr-only">Toggle menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[300px] sm:w-[400px]">
              <nav className="flex flex-col space-y-4">
                <Link
                  href="/"
                  className="flex items-center space-x-2 text-lg font-semibold"
                  onClick={() => setIsOpen(false)}
                >
                  <GraduationCap className="h-5 w-5" />
                  <span>Home</span>
                </Link>

                <div className="space-y-2">
                  <h4 className="font-medium text-sm text-muted-foreground">Courses</h4>
                  {courses.map((course) => (
                    <Link
                      key={course.title}
                      href={course.href}
                      className="block px-2 py-1 text-sm hover:bg-accent rounded-md"
                      onClick={() => setIsOpen(false)}
                    >
                      {course.title}
                    </Link>
                  ))}
                </div>

                <Link href="/about" className="flex items-center space-x-2" onClick={() => setIsOpen(false)}>
                  <Users className="h-4 w-4" />
                  <span>About</span>
                </Link>

                <Link href="/contact" className="flex items-center space-x-2" onClick={() => setIsOpen(false)}>
                  <Mail className="h-4 w-4" />
                  <span>Contact</span>
                </Link>

                <Link href="/ai-chat" className="flex items-center space-x-2" onClick={() => setIsOpen(false)}>
                  <Bot className="h-4 w-4" />
                  <span>AI Assistant</span>
                </Link>
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  )
}
