"use client"
import Link from "next/link"
import Image from "next/image"
import { useState } from "react"
import {
  AlertTriangle, ArrowRight, ArrowUp, Bell, ChevronDown, Home, Instagram,
  Linkedin, Mail, MessageCircle, ShieldCheck, Twitter,
} from "lucide-react"

// Same links as before
const groups = [
  { title: "What's inside", links: [["School updates","/news"],["Accommodation","/accommodation"],["Roommates","/accommodation/roommate"],["Study resources","/study-resources","Soon"],["Exam practice","/exam-practice","Soon"],["Student tools","/student-tools","Soon"]] },
  { title: "Guides and help", links: [["Cut-off marks","/admission"],["JAMB guide","/jamb-guide"],["Courses","/courses"],["Blog","/blog"],["FAQ","/faq"],["Talk to Tobix","/talk"]] },
  { title: "Company", links: [["About Tobix","/about"],["Contact","/contact"],["List your hostel","/list-hostel"],["Site map","/sitemap"]] },
]

const socials = [
  { label: "WhatsApp", icon: MessageCircle, href: "https://chat.whatsapp.com/CHn10zRvQLYEDJG7QJXuTC?s=cl&p=a&mlu=4&ilr=4" },
  { label: "Instagram", icon: Instagram, href: "https://instagram.com/Ydominionikeh" },
  { label: "X", icon: Twitter, href: "https://x.com/ikehdomi" },
  { label: "LinkedIn", icon: Linkedin, href: "https://ng.linkedin.com/in/ikehdominion-oluwa-0b9802262" },
]

const heading = "flex min-h-11 w-full items-center justify-between py-3 text-left text-base font-semibold lg:pointer-events-none lg:min-h-0 lg:pb-4 lg:pt-0 lg:text-xs lg:font-semibold lg:uppercase lg:tracking-[0.18em] lg:text-cyan-300"
const panel = "overflow-hidden transition-[max-height,opacity] duration-300 lg:max-h-none lg:overflow-visible lg:pb-0 lg:opacity-100"
const linkCls = "flex min-h-11 items-center gap-2 text-sm text-[#a9b8ca] transition-colors hover:text-cyan-300 lg:min-h-0 lg:py-1.5"

export function Footer() {
  const [open, setOpen] = useState(0)

  return (
    <footer className="relative overflow-hidden bg-[#070d17] text-[#e6edf5]">
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/60 to-transparent" />
      <div className="pointer-events-none absolute -top-32 left-1/2 h-64 w-[640px] -translate-x-1/2 rounded-full bg-cyan-500/10 blur-[120px]" />

      <div className="relative mx-auto max-w-7xl px-4 pb-28 pt-14 sm:px-6 lg:px-10">
        {/* ── Three promise cards ── */}
        <div className="grid gap-4 md:grid-cols-3">
          <div className="flex flex-col rounded-2xl border border-cyan-400/30 bg-gradient-to-br from-[#0c1a2c] to-[#0c1626] p-6">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-400/10"><ShieldCheck className="h-5 w-5 text-cyan-300" /></span>
            <h2 className="mt-4 text-base font-semibold">Escrow-protected payments</h2>
            <p className="mt-1 text-sm leading-6 text-[#a9b8ca]">Your money is held until your room is inspected.</p>
          </div>

          <div className="flex flex-col rounded-2xl border border-emerald-400/25 bg-gradient-to-br from-emerald-500/[.10] to-emerald-500/[.03] p-6">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-400/10"><MessageCircle className="h-5 w-5 text-emerald-300" /></span>
            <h2 className="mt-4 text-base font-semibold">Join the FUOYE community</h2>
            <p className="mt-1 text-sm leading-6 text-[#a9b8ca]">Hostel tips, JAMB updates, and campus news on WhatsApp.</p>
            <a href="#" className="mt-5 flex min-h-11 items-center justify-center gap-2 rounded-[10px] bg-[#22c55e] font-semibold text-[#06120a] transition-transform hover:-translate-y-0.5 md:mt-auto"><MessageCircle size={18} />Join on WhatsApp</a>
          </div>

          <div className="flex flex-col rounded-2xl border border-[#1b2738] bg-[#0c1626] p-6">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-400/10"><Home className="h-5 w-5 text-cyan-300" /></span>
            <h2 className="mt-4 text-base font-semibold">Own a hostel near FUOYE?</h2>
            <p className="mt-1 text-sm leading-6 text-[#a9b8ca]">List it and reach verified students.</p>
            <Link href="/list-hostel" className="mt-5 flex min-h-11 items-center justify-center gap-2 rounded-[10px] bg-cyan-400 font-semibold text-[#07111d] transition-transform hover:-translate-y-0.5 md:mt-auto">Apply as a partner <ArrowRight size={16} /></Link>
          </div>
        </div>

        {/* ── Brand + links ── */}
        <div className="mt-14 grid gap-10 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-4">
            <Link href="/" className="flex items-center gap-3" aria-label="TobixFuoye Hub home">
              <Image src="/tobix-logo.jpg" alt="TobixFuoye Hub logo" width={44} height={44} className="rounded-xl object-cover" />
              <span className="flex flex-col leading-none">
                <span className="text-base font-semibold">TobixFuoye Hub</span>
                <span className="mt-1 text-[10px] tracking-[0.12em] text-[#8696aa]">By Ikeh Dominion</span>
              </span>
            </Link>
            <p className="max-w-sm text-sm leading-6 text-[#a9b8ca]">More than accommodation. Everything FUOYE students need, in one place.</p>
            <div className="flex gap-3">
            {socials.map(({ label, icon: Icon, href }) => (
                  <a key={label} href={href} aria-label={label} className="flex h-11 w-11 items-center justify-center rounded-full border border-[#1b2738] text-[#a9b8ca] transition-all hover:-translate-y-1 hover:border-cyan-400/50 hover:text-cyan-300">
                <Icon size={18} />
                  </a>
                  ))}
            </div>
            <div className="space-y-2">
              <a href="mailto:tobixtech@gmail.com" className="flex items-center gap-3 text-sm text-[#a9b8ca] hover:text-cyan-300"><Mail size={18} />tobixtech@gmail.com</a>
              <a href="https://x.com/ikedomi" className="flex items-center gap-3 text-sm text-[#a9b8ca] hover:text-cyan-300"><Twitter size={18} />@ikehdomi</a>
            </div>
          </div>

          <div className="lg:col-span-8 lg:grid lg:grid-cols-4 lg:gap-8">
            {groups.map((group, index) => (
              <section key={group.title} className="border-b border-[#1b2738] lg:border-0">
                <button aria-expanded={open === index} aria-controls={`footer-panel-${index}`} onClick={() => setOpen(open === index ? -1 : index)} className={heading}>
                  {group.title}
                  <ChevronDown className={`text-cyan-300 transition-transform lg:hidden ${open === index ? "rotate-180" : ""}`} />
                </button>
                <div id={`footer-panel-${index}`} className={`${panel} grid grid-cols-2 gap-x-4 lg:grid-cols-1 ${open === index ? "max-h-96 pb-4 opacity-100" : "max-h-0 opacity-0"}`}>
                  {group.links.map(([label, href, badge]) => (
                    <Link key={href} href={href} className={linkCls}>
                      {label}
                      {badge && <span className="rounded-full bg-cyan-400/10 px-2 py-0.5 text-[10px] text-cyan-300">{badge}</span>}
                    </Link>
                  ))}
                  {index === 0 && (
                    <Link href="/student-tools#notify" className="col-span-2 mt-1 flex min-h-11 items-center gap-2 rounded-[10px] bg-cyan-400/10 px-3 text-sm text-cyan-300 lg:col-span-1 lg:min-h-0 lg:py-2"><Bell size={16} />Notify me when new tools launch</Link>
                  )}
                </div>
              </section>
            ))}

            <section>
              <button aria-expanded={open === 3} aria-controls="footer-products" onClick={() => setOpen(open === 3 ? -1 : 3)} className={heading}>
                Tobix products
                <ChevronDown className={`text-cyan-300 transition-transform lg:hidden ${open === 3 ? "rotate-180" : ""}`} />
              </button>
              <div id="footer-products" className={`${panel} grid gap-2 ${open === 3 ? "max-h-40 pb-4 opacity-100" : "max-h-0 opacity-0"}`}>
                <a href="https://frixtalk.space" className="rounded-[10px] border border-[#1b2738] p-3 text-sm transition-colors hover:border-cyan-400/40">FrixTalk <span className="block text-xs text-[#8696aa]">Mental wellness</span></a>
                <a href="https://mobixtv.online" className="rounded-[10px] border border-[#1b2738] p-3 text-sm transition-colors hover:border-cyan-400/40">moBix TV <span className="block text-xs text-[#8696aa]">Streaming</span></a>
                <Link href="/tobix-ai" className="rounded-[10px] border border-[#1b2738] p-3 text-sm transition-colors hover:border-cyan-400/40">Tobix AI <span className="block text-xs text-[#8696aa]">AI assistant</span></Link>
              </div>
            </section>
          </div>
        </div>

        {/* ── Stay safe ── */}
        <Link href="/report-hostel" className="group mt-12 flex items-center gap-4 rounded-2xl border border-[#1b2738] bg-[#0c1626] p-5 transition-colors hover:border-cyan-400/40">
          <AlertTriangle className="shrink-0 text-cyan-300" />
          <span className="flex-1"><strong className="block">Stay safe</strong><span className="text-sm text-[#a9b8ca]">Saw a suspicious listing? Report a hostel.</span></span>
          <ArrowRight className="hidden text-[#8696aa] transition-transform group-hover:translate-x-1 group-hover:text-cyan-300 sm:block" size={18} />
        </Link>

        {/* ── Bottom bar ── */}
        <div className="mt-10 flex flex-col items-center gap-5 border-t border-[#1b2738] pt-8 text-center lg:flex-row lg:justify-between lg:text-left">
          <p className="text-xs text-[#8696aa]">© 2026 Tobix Technology. Built by Ikeh Dominion.</p>
          <div className="flex flex-wrap justify-center gap-5 text-sm text-[#8696aa]">
            <Link href="/privacy" className="hover:text-cyan-300">Privacy</Link>
            <Link href="/data-deletion" className="hover:text-cyan-300">Data deletion</Link>
            <Link href="/partner/dashboard" className="hover:text-cyan-300">Partner dashboard</Link>
          </div>
          <button onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[#1b2738] px-5 text-sm text-[#a9b8ca] transition-colors hover:border-cyan-400/40 hover:text-cyan-300"><ArrowUp size={17} />Back to top</button>
        </div>
      </div>
    </footer>
  )
}
