import type React from "react"
import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import Navigation from "@/components/navigation"
import Footer from "@/components/footer"
import { Toaster } from "@/components/ui/sonner"
import Script from "next/script"

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "Tobix Tech - Digital Marketing & Web Development Courses",
  description:
    "Master Google Ads, Facebook Ads, Pinterest Ads, Snapchat Ads, TikTok Ads, and Web Development with expert-led courses. Learn digital marketing strategies that drive real results.",
  keywords:
    "digital marketing courses, google ads training, facebook ads course, pinterest ads, snapchat ads, tiktok ads, web development, react course, next.js training, tobix tech",
  authors: [{ name: "Tobix Tech" }],
  creator: "Tobix Tech",
  publisher: "Tobix Tech",
  metadataBase: new URL("https://tobixtech.vercel.app"),
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://tobixtech.vercel.app",
    title: "Tobix Tech - Digital Marketing & Web Development Courses",
    description:
      "Master digital marketing and web development with expert-led courses in Google Ads, Facebook Ads, and modern web technologies.",
    siteName: "Tobix Tech",
    images: [
      {
        url: "/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "Tobix Tech - Digital Marketing Courses",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Tobix Tech - Digital Marketing & Web Development Courses",
    description: "Master digital marketing and web development with expert-led courses.",
    images: ["/og-image.jpg"],
    creator: "@tobixtech",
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
  verification: {
    google: "your-google-verification-code",
  },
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
        <link rel="icon" href="/favicon.ico" />
        <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.jpg" />
        <link rel="icon" type="image/jpg" sizes="32x32" href="/favicon-32x32.jpg" />
        <link rel="icon" type="image/jpg" sizes="16x16" href="/favicon-16x16.jpg" />
        <Script src="https://js.paystack.co/v1/inline.js" strategy="beforeInteractive" />
      </head>
      <body className={inter.className}>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <div className="flex min-h-screen flex-col">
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
