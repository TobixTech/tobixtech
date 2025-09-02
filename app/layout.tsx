import type React from "react"
import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { Navigation } from "@/components/navigation"
import { Footer } from "@/components/footer"
import { Toaster } from "@/components/ui/toaster"

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "Tobix Technology - Digital Marketing & Web Development Courses",
  description:
    "Master digital marketing and web development with expert-led courses. Learn Google Ads, Facebook Ads, React, Next.js and more.",
  keywords: "digital marketing, web development, online courses, Google Ads, Facebook Ads, React, Next.js",
  authors: [{ name: "Tobix Technology" }],
  openGraph: {
    title: "Tobix Technology - Digital Marketing & Web Development Courses",
    description: "Master digital marketing and web development with expert-led courses",
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "Tobix Technology - Digital Marketing & Web Development Courses",
    description: "Master digital marketing and web development with expert-led courses",
  },
  robots: {
    index: true,
    follow: true,
  },
    generator: 'v0.app'
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <div className="min-h-screen flex flex-col">
            <Navigation />
            <main className="flex-1">{children}</main>
            <Footer />
          </div>
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  )
}
