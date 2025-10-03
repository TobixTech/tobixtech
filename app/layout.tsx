import type React from "react"
import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import { Navigation } from "@/components/navigation"
import { Footer } from "@/components/footer"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/toaster"
import Script from "next/script"

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "Tobix Technology - Digital Marketing & Web Development Courses",
  description:
    "Learn digital marketing, web development, and advertising with expert-led courses from Tobix Technology",
  keywords: "digital marketing, web development, online courses, advertising, Google Ads, Facebook Ads, TikTok Ads",
  authors: [{ name: "Tobix Technology" }],
  openGraph: {
    title: "Tobix Technology - Digital Marketing & Web Development Courses",
    description: "Learn digital marketing, web development, and advertising with expert-led courses",
    type: "website",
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
      <head>
        <Script src="https://js.paystack.co/v1/inline.js" strategy="afterInteractive" />
      </head>
      <body className={inter.className}>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <div className="relative flex min-h-screen flex-col">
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
