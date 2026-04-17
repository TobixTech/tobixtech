import Link from "next/link"
import Image from "next/image"
import { Github, Linkedin, Twitter, Mail } from "lucide-react"

export function Footer() {
  const currentYear = new Date().getFullYear()

  const githubUrl = process.env.NEXT_PUBLIC_GITHUB_URL
  const linkedinUrl = process.env.NEXT_PUBLIC_LINKEDIN_URL
  const xUrl = process.env.NEXT_PUBLIC_X_URL

  const links = [
    { label: "Accommodation", href: "/accommodation" },
    { label: "List Your Hostel", href: "/list-hostel" },
    { label: "Cut-off Marks", href: "/admission" },
    { label: "JAMB Guide", href: "/jamb-guide" },
    { label: "Community", href: "/community" },
    { label: "Courses", href: "/courses" },
    { label: "About Tobix", href: "/about" },
    { label: "Contact", href: "/contact" },
    { label: "Site Map", href: "/sitemap" },
  ]

  return (
    <footer className="bg-[#060b14] border-t border-white/8">
      <div className="max-w-7xl mx-auto px-4 md:px-12 lg:px-24 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10">

          {/* Brand */}
          <div className="space-y-4">
            <Link href="/" className="flex items-center gap-3 group">
              <Image
                src="/tobix-logo.jpg"
                alt="Tobix Technology Logo"
                width={36}
                height={36}
                className="rounded-lg object-cover group-hover:scale-105 transition-transform duration-200"
              />
              <div className="flex items-center gap-2 text-sm font-bold">
                <span className="text-white tracking-tight">TobixTech</span>
                <span className="text-white/30 font-light">×</span>
                <span className="text-cyan-400 tracking-tight">FUOYE</span>
              </div>
            </Link>
            <p className="text-xs text-gray-500 leading-relaxed max-w-xs">
              Your complete FUOYE student hub. Accommodation, JAMB guides, campus life and more — built by a FUOYE student, for FUOYE students.
            </p>
            <div className="flex items-center gap-3 pt-1">
              <Link
                href="mailto:tobixtech@gmail.com"
                className="text-gray-500 hover:text-cyan-400 transition-colors"
                aria-label="Email"
              >
                <Mail className="h-4 w-4" />
              </Link>
              {githubUrl && (
                <Link
                  href={githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-gray-500 hover:text-cyan-400 transition-colors"
                  aria-label="GitHub"
                >
                  <Github className="h-4 w-4" />
                </Link>
              )}
              {linkedinUrl && (
                <Link
                  href={linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-gray-500 hover:text-cyan-400 transition-colors"
                  aria-label="LinkedIn"
                >
                  <Linkedin className="h-4 w-4" />
                </Link>
              )}
              {xUrl && (
                <Link
                  href={xUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-gray-500 hover:text-cyan-400 transition-colors"
                  aria-label="X (Twitter)"
                >
                  <Twitter className="h-4 w-4" />
                </Link>
              )}
            </div>
          </div>

          {/* Links */}
          <div>
            <h3 className="text-xs font-semibold text-white tracking-widest uppercase mb-4">Quick Links</h3>
            <ul className="space-y-2.5">
              {links.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-gray-500 hover:text-cyan-400 transition-colors duration-200"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Products */}
          <div>
            <h3 className="text-xs font-semibold text-white tracking-widest uppercase mb-4">Tobix Products</h3>
            <ul className="space-y-2.5">
              {[
                { label: "FrixTalk", href: "https://frixtalk.space", desc: "Mental wellness platform" },
                { label: "moBix TV", href: "https://mobixtv.online", desc: "Streaming entertainment" },
                { label: "Tobix AI", href: "/tobix-ai", desc: "AI assistant" },
              ].map((p) => (
                <li key={p.label}>
                  <Link
                    href={p.href}
                    target={p.href.startsWith("http") ? "_blank" : undefined}
                    rel={p.href.startsWith("http") ? "noopener noreferrer" : undefined}
                    className="group flex flex-col"
                  >
                    <span className="text-sm text-gray-500 group-hover:text-cyan-400 transition-colors duration-200">
                      {p.label}
                    </span>
                    <span className="text-xs text-gray-600">{p.desc}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Partner CTA */}
        <div className="mt-8 bg-cyan-400/5 border border-cyan-400/10 rounded-2xl px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <p className="text-white text-sm font-semibold">Own a hostel near FUOYE?</p>
            <p className="text-gray-500 text-xs mt-0.5">List it on Tobix and earn by connecting with verified students.</p>
          </div>
          <Link
            href="/list-hostel"
            className="shrink-0 bg-cyan-500 hover:bg-cyan-400 text-slate-900 font-semibold text-sm px-5 py-2.5 rounded-xl transition-colors"
          >
            Apply as a Partner
          </Link>
        </div>

        <div className="mt-8 pt-6 border-t border-white/8 flex flex-col md:flex-row justify-between items-center gap-3">
          <p className="text-xs text-gray-600">
            &copy; {currentYear} Tobix Technology. Built by{" "}
            <Link href="/about" className="text-cyan-400 hover:underline">
              Ikeh Dominion
            </Link>{" "}
            — FUOYE Student & Developer.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
            <Link href="/privacy" className="text-xs text-gray-600 hover:text-cyan-400 transition-colors">
              Privacy
            </Link>
            <Link href="/data-deletion" className="text-xs text-gray-600 hover:text-cyan-400 transition-colors">
              Data Deletion
            </Link>
            <Link href="/partner/dashboard" className="text-xs text-gray-600 hover:text-cyan-400 transition-colors">
              Partner Dashboard
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
