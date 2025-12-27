import type { Metadata } from "next"
import { Inter } from "next/font/google"
import Script from "next/script"

import "./globals.css"
import { Navigation } from "@/components/navigation"
import { Footer } from "@/components/footer"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/toaster"

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: {
    default: "Tobix Technology | Ikeh Dominion",
    template: "%s | Tobix Technology",
  },

  description:
    "Tobix Technology by Ikeh Dominion. Web development, software engineering, and digital solutions.",

  keywords: [
    "Ikeh Dominion",
    "Tobix Tech",
    "Tobix Technology",
    "web developer",
    "software developer",
    "frontend developer",
    "backend developer",
    "Nigeria tech",
  ],

  authors: [{ name: "Ikeh Dominion" }],
  creator: "Ikeh Dominion",
  publisher: "Tobix Technology",

  verification: {
    google: "KsHLVKImP75WO9cPCvAMo6LNrIctfONwIOWxvzYiUEI",
  },

  openGraph: {
    title: "Tobix Technology | Ikeh Dominion",
    description:
      "Official tech space of Ikeh Dominion. Building modern web platforms and digital products.",
    url: "https://tobixtech.name.ng",
    siteName: "Tobix Technology",
    type: "website",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Tobix Technology",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",
    title: "Tobix Technology | Ikeh Dominion",
    description:
      "Web development and software projects by Ikeh Dominion.",
    images: ["/og-image.png"],
  },

  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },

  icons: {
    icon: [
      { url: "/favicon.ico" },
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
  },

  manifest: "/site.webmanifest",

  generator: "Next.js",
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        {/* Paystack Script */}
        <Script
          src="https://js.paystack.co/v1/inline.js"
          strategy="afterInteractive"
        />

        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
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
