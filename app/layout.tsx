import type React from "react"
import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import { Navigation } from "@/components/navigation"
import { Footer } from "@/components/footer"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/toaster"

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "Ikeh Dominion – Tobix Technology | Web Development & Digital Marketing Courses",
  description:
    "Master web development and digital marketing with Tobix Technology. Learn React, Next.js, Google Ads, Facebook Ads, TikTok Ads, Pinterest Ads, and more from industry expert Ikeh Dominion.",
  keywords: [
    "web development",
    "digital marketing",
    "React",
    "Next.js",
    "Facebook Ads",
    "Google Ads",
    "TikTok Ads",
    "Pinterest Ads",
    "Snapchat Ads",
    "online courses",
    "programming",
    "advertising",
    "Ikeh Dominion",
    "Tobix Technology",
  ],
  authors: [{ name: "Ikeh Dominion – Tobix Technology", url: "https://tobixtech.name.ng" }],
  creator: "Ikeh Dominion",
  publisher: "Tobix Technology",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://tobixtech.name.ng",
    siteName: "Tobix Technology",
    title: "Ikeh Dominion – Tobix Technology | Web Development & Digital Marketing Courses",
    description:
      "Master web development and digital marketing with Tobix Technology. Learn from industry expert Ikeh Dominion.",
    images: [
      {
        url: "https://tobixtech.name.ng/placeholder-logo.png",
        width: 1200,
        height: 630,
        alt: "Tobix Technology - Ikeh Dominion",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Ikeh Dominion – Tobix Technology | Web Development & Digital Marketing Courses",
    description:
      "Master web development and digital marketing with Tobix Technology. Learn from industry expert Ikeh Dominion.",
    images: ["https://tobixtech.name.ng/placeholder-logo.png"],
    creator: "@tobixtechnology",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon-light-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/icon-dark-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/apple-icon.png", sizes: "192x192", type: "image/png" },
    ],
    shortcut: "/favicon.ico",
    apple: [
      { url: "/apple-icon.png", sizes: "180x180", type: "image/png" },
      { url: "/apple-touch-icon.jpg", sizes: "180x180", type: "image/jpeg" },
    ],
  },
  manifest: "/site.webmanifest",
    generator: 'v0.app'
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="google-site-verification" content="KsHLVKImP75WO9cPCvAMo6LNrIctfONwIOWxvzYiUEI" />
        <script src="https://js.paystack.co/v1/inline.js" async></script>
      </head>
      <body className={inter.className}>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <div className="relative min-h-screen flex flex-col">
            <div className="fixed inset-0 bg-gradient-to-br from-cyan-50 via-blue-50 to-purple-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-800 -z-10" />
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
