"use client"

import Link from "next/link"
import Image from "next/image"
import { useState } from "react"
import {
  AlertTriangle,
  ArrowRight,
  ArrowUp,
  Bell,
  ChevronDown,
  Home,
  Instagram,
  Linkedin,
  Mail,
  MessageCircle,
  ShieldCheck,
  Twitter,
} from "lucide-react"

const groups = [
  {
    title: "What's inside",
    links: [
      ["School updates", "/news"],
      ["Accommodation", "/accommodation"],
      ["Roommates", "/accommodation/roommate"],
      ["Study resources", "/study-resources"],
      ["Exam practice", "/exam-practice"],
      ["Department course directory", "/curriculum"],
      ["Student tools", "/student-tools", "Coming soon"],
    ],
  },
  {
    title: "Guides and help",
    links: [
      ["Cut-off marks", "/admission"],
      ["JAMB guide", "/jamb-guide"],
      ["Courses", "/courses"],
      ["Blog", "/blog"],
      ["FAQ", "/faq"],
      ["Talk to Tobix", "/talk"],
    ],
  },
  {
    title: "Company",
    links: [
      ["About Tobix", "/about"],
      ["Contact", "/contact"],
      ["Review & Support", "/review-support"],
      ["Advertise with us", "/advertise"],
      ["List your hostel", "/list-hostel"],
      ["Site map", "/sitemap"],
    ],
  },
]

const products = [
  { name: "FrixTalk", detail: "Mental wellness", href: "https://frixtalk.space" },
  { name: "moBix TV", detail: "Streaming", href: "https://mobixtv.online" },
  { name: "Tobix AI", detail: "AI assistant", href: "/tobix-ai", internal: true },
]

const socials = [
  { label: "WhatsApp", icon: MessageCircle, href: "https://chat.whatsapp.com/CHn10zRvQLYEDJG7QJXuTC?s=cl&p=a&mlu=4&ilr=4" },
  { label: "Instagram", icon: Instagram, href: "https://instagram.com/dominionikeh" },
  { label: "X", icon: Twitter, href: "https://x.com/ikehdomi" },
  { label: "LinkedIn", icon: Linkedin, href: "https://ng.linkedin.com/in/ikehdominion-oluwa-0b9802262" },
]

const sectionHeading = "flex min-h-12 w-full items-center justify-between text-left text-sm font-semibold text-white transition-colors hover:text-cyan-200 lg:pointer-events-none lg:min-h-0 lg:pb-4 lg:text-[11px] lg:uppercase lg:tracking-[0.2em] lg:text-cyan-300"

export function Footer() {
  const [open, setOpen] = useState(0)
  const whatsappUrl = socials[0].href

  return (
    <footer className="relative isolate overflow-hidden bg-[#070d17] text-[#e6edf5]">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/70 to-transparent" />
      <div className="pointer-events-none absolute -top-32 left-1/4 -z-10 h-72 w-72 rounded-full bg-cyan-500/[0.08] blur-[100px] motion-safe:animate-[pulse_8s_ease-in-out_infinite]" />
      <div className="pointer-events-none absolute right-0 top-24 -z-10 h-64 w-64 rounded-full bg-blue-500/[0.06] blur-[100px]" />

      <div className="mx-auto max-w-7xl px-3 pb-24 pt-8 sm:px-6 sm:pt-16 lg:px-10">
        <section aria-labelledby="footer-highlights-title">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-cyan-300">The Tobix promise</p>
              <h2 id="footer-highlights-title" className="mt-2 text-xl font-semibold tracking-tight sm:text-2xl">A better FUOYE experience, all in one place.</h2>
            </div>
            <span className="hidden rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[11px] text-[#a9b8ca] sm:inline-flex">Built around student life</span>
          </div>

          <div className="grid gap-2 sm:auto-rows-fr sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
            <article className="group relative flex min-h-0 flex-col overflow-hidden rounded-2xl border border-cyan-400/20 bg-gradient-to-br from-[#0d1c2e] via-[#0b1727] to-[#0b1422] p-3.5 sm:min-h-[218px] transition duration-300 hover:-translate-y-1 hover:border-cyan-300/45 hover:shadow-xl hover:shadow-cyan-950/30 motion-reduce:transform-none motion-reduce:transition-none sm:p-6">
              <div className="pointer-events-none absolute -right-10 -top-12 h-36 w-36 rounded-full bg-cyan-400/[0.07] blur-2xl transition duration-500 group-hover:bg-cyan-400/[0.13]" />
              <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-cyan-300/10 bg-cyan-400/10 text-cyan-300 transition duration-300 group-hover:scale-105 group-hover:bg-cyan-400/15 motion-reduce:transform-none motion-reduce:transition-none"><ShieldCheck size={20} /></span>
              <h3 className="mt-3 text-sm font-semibold sm:mt-5 sm:text-base">Escrow-protected payments</h3>
              <p className="mt-2 max-w-sm text-sm leading-6 text-[#a9b8ca]">Your money is held securely until your room has been inspected.</p>
              <Link href="/accommodation" className="mt-auto inline-flex min-h-11 items-center gap-2 pt-4 text-sm font-semibold text-cyan-300 transition-colors hover:text-cyan-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-300">
                Explore accommodation <ArrowRight size={16} className="transition-transform group-hover:translate-x-1 motion-reduce:transform-none" />
              </Link>
            </article>

            <article className="group relative flex min-h-0 flex-col overflow-hidden rounded-2xl border border-emerald-400/20 bg-gradient-to-br from-[#0b2829] via-[#0b1d25] to-[#0b1723] p-3.5 sm:min-h-[218px] transition duration-300 hover:-translate-y-1 hover:border-emerald-300/40 hover:shadow-xl hover:shadow-emerald-950/25 motion-reduce:transform-none motion-reduce:transition-none sm:p-6">
              <div className="pointer-events-none absolute -right-10 -top-12 h-36 w-36 rounded-full bg-emerald-400/[0.07] blur-2xl transition duration-500 group-hover:bg-emerald-400/[0.13]" />
              <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-emerald-300/10 bg-emerald-400/10 text-emerald-300 transition duration-300 group-hover:scale-105 group-hover:bg-emerald-400/15 motion-reduce:transform-none motion-reduce:transition-none"><MessageCircle size={20} /></span>
              <h3 className="mt-5 text-base font-semibold">Join the FUOYE community</h3>
              <p className="mt-2 max-w-sm text-sm leading-6 text-[#a9b8ca]">Get hostel tips, JAMB updates, and campus news with fellow students.</p>
              <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="mt-auto inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-xl bg-[#22c55e] px-4 py-2.5 text-sm font-bold text-[#06120a] transition duration-200 hover:-translate-y-0.5 hover:bg-[#4ade80] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-300 motion-reduce:transform-none motion-reduce:transition-none">
                <MessageCircle size={17} /> Join on WhatsApp
              </a>
            </article>

            <article className="group relative flex min-h-[218px] flex-col overflow-hidden rounded-2xl border border-blue-400/20 bg-gradient-to-br from-[#101d32] via-[#0d1829] to-[#0b1422] p-3.5 sm:min-h-[218px] transition duration-300 hover:-translate-y-1 hover:border-blue-300/40 hover:shadow-xl hover:shadow-blue-950/25 motion-reduce:transform-none motion-reduce:transition-none sm:col-span-2 sm:p-6 lg:col-span-1">
              <div className="pointer-events-none absolute -right-10 -top-12 h-36 w-36 rounded-full bg-blue-400/[0.07] blur-2xl transition duration-500 group-hover:bg-blue-400/[0.13]" />
              <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-blue-300/10 bg-blue-400/10 text-cyan-200 transition duration-300 group-hover:scale-105 group-hover:bg-blue-400/15 motion-reduce:transform-none motion-reduce:transition-none"><Home size={20} /></span>
              <h3 className="mt-5 text-base font-semibold">Own a hostel near FUOYE?</h3>
              <p className="mt-2 max-w-sm text-sm leading-6 text-[#a9b8ca]">List your property and connect with students looking for a place to stay.</p>
              <Link href="/list-hostel" className="mt-auto inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-xl bg-cyan-400 px-4 py-2.5 text-sm font-bold text-[#07111d] transition duration-200 hover:-translate-y-0.5 hover:bg-cyan-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-300 motion-reduce:transform-none motion-reduce:transition-none">
                Apply as a partner <ArrowRight size={16} className="transition-transform group-hover:translate-x-1 motion-reduce:transform-none" />
              </Link>
            </article>
          </div>
        </section>

        <div className="my-6 h-px sm:my-10 bg-gradient-to-r from-transparent via-white/10 to-transparent sm:my-12" />

        <div className="grid gap-6 sm:gap-9 lg:grid-cols-12 lg:gap-10">
          <div className="space-y-5 lg:col-span-4">
            <Link href="/" className="group inline-flex items-center gap-3 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-300" aria-label="TobixFuoye Hub home">
              <Image src="/tobix-logo.jpg" alt="TobixFuoye Hub logo" width={48} height={48} className="rounded-xl object-cover shadow-lg shadow-black/20 transition-transform duration-300 group-hover:rotate-[-4deg] group-hover:scale-105 motion-reduce:transform-none motion-reduce:transition-none" />
              <span className="flex flex-col leading-none">
                <span className="text-base font-semibold">TobixFuoye Hub</span>
                <span className="mt-1.5 text-[10px] font-medium tracking-[0.14em] text-[#8696aa]">BY IKEH DOMINION</span>
              </span>
            </Link>
            <p className="max-w-sm text-sm leading-6 text-[#a9b8ca]">More than accommodation. Everything FUOYE students need, in one place.</p>
            <div className="flex flex-wrap gap-2">
              {socials.map(({ label, icon: Icon, href }) => (
                <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.025] text-[#a9b8ca] transition duration-200 hover:-translate-y-0.5 hover:border-cyan-300/40 hover:bg-cyan-300/10 hover:text-cyan-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 motion-reduce:transform-none motion-reduce:transition-none">
                  <Icon size={17} />
                </a>
              ))}
            </div>
            <div className="space-y-2.5 border-t border-white/[0.07] pt-4">
              <a href="mailto:tobixtech@gmail.com" className="group inline-flex min-h-9 items-center gap-2.5 text-sm text-[#a9b8ca] transition-colors hover:text-cyan-200"><Mail size={15} className="text-cyan-300/80" />tobixtech@gmail.com</a>
              <a href="https://x.com/ikedomi" target="_blank" rel="noopener noreferrer" className="group flex min-h-9 items-center gap-2.5 text-sm text-[#a9b8ca] transition-colors hover:text-cyan-200"><Twitter size={15} className="text-cyan-300/80" />@ikehdomi</a>
            </div>
          </div>

          <nav aria-label="Footer navigation" className="grid gap-0 lg:col-span-8 lg:grid-cols-4 lg:gap-6">
            {groups.map((group, index) => (
              <section key={group.title} className="border-b border-white/[0.08] lg:border-0">
                <button
                  type="button"
                  aria-expanded={open === index}
                  aria-controls={`footer-panel-${index}`}
                  onClick={() => setOpen(open === index ? -1 : index)}
                  className={sectionHeading}
                >
                  {group.title}
                  <ChevronDown className={`h-4 w-4 text-cyan-300 transition-transform duration-300 lg:hidden motion-reduce:transition-none ${open === index ? "rotate-180" : ""}`} />
                </button>
                <div id={`footer-panel-${index}`} className={`grid grid-cols-2 gap-x-3 overflow-hidden transition-[max-height,opacity,padding] duration-300 ease-out motion-reduce:transition-none lg:grid-cols-1 lg:overflow-visible lg:pb-0 lg:opacity-100 ${open === index ? "visible max-h-80 pb-4 opacity-100" : "invisible max-h-0 opacity-0 lg:visible lg:max-h-none"}`}>
                  {group.links.map(([label, href, badge]) => (
                    <Link key={href} href={href} className="group/link flex min-h-10 items-center gap-1.5 rounded-lg pr-1 text-[13px] text-[#a9b8ca] transition-colors hover:text-cyan-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-300 lg:min-h-8">
                      <span className="transition-transform duration-200 group-hover/link:translate-x-0.5 motion-reduce:transform-none motion-reduce:transition-none">{label}</span>
                      {badge && <span className="whitespace-nowrap rounded-full border border-cyan-300/15 bg-cyan-300/[0.07] px-1.5 py-0.5 text-[9px] font-semibold text-cyan-200">{badge}</span>}
                    </Link>
                  ))}
                  {index === 0 && (
                    <Link href="/student-tools#notify" className="col-span-2 mt-2 inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-cyan-300/15 bg-cyan-300/[0.07] px-3 text-xs font-semibold text-cyan-200 transition duration-200 hover:border-cyan-300/30 hover:bg-cyan-300/[0.12] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 lg:col-span-1">
                      <Bell size={14} /> Notify me about new tools
                    </Link>
                  )}
                </div>
              </section>
            ))}

            <section className="border-b border-white/[0.08] lg:border-0">
              <button type="button" aria-expanded={open === 3} aria-controls="footer-products" onClick={() => setOpen(open === 3 ? -1 : 3)} className={sectionHeading}>
                Tobix products
                <ChevronDown className={`h-4 w-4 text-cyan-300 transition-transform duration-300 lg:hidden motion-reduce:transition-none ${open === 3 ? "rotate-180" : ""}`} />
              </button>
              <div id="footer-products" className={`grid gap-2 overflow-hidden transition-[max-height,opacity,padding] duration-300 ease-out motion-reduce:transition-none lg:max-h-none lg:overflow-visible lg:pb-0 lg:opacity-100 ${open === 3 ? "visible max-h-64 pb-4 opacity-100" : "invisible max-h-0 opacity-0 lg:visible"}`}>
                {products.map(product => {
                  const className = "group/product block rounded-xl border border-white/[0.08] bg-white/[0.025] p-3 transition duration-200 hover:-translate-y-0.5 hover:border-cyan-300/25 hover:bg-cyan-300/[0.04] motion-reduce:transform-none motion-reduce:transition-none"
                  const content = <>{product.name}<span className="mt-1 block text-[11px] text-[#8696aa]">{product.detail}</span></>
                  return product.internal ? (
                    <Link key={product.name} href={product.href} className={className}>{content}</Link>
                  ) : (
                    <a key={product.name} href={product.href} target="_blank" rel="noopener noreferrer" className={className}>{content}</a>
                  )
                })}
              </div>
            </section>
          </nav>
        </div>

        <Link href="/report-hostel" className="group mt-9 flex min-h-[76px] items-center gap-4 rounded-2xl border border-white/[0.08] bg-gradient-to-r from-[#0d1929] to-[#0b1421] px-4 py-4 transition duration-300 hover:border-cyan-300/25 hover:shadow-lg hover:shadow-cyan-950/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-300 sm:mt-12 sm:px-6">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-400/10 text-amber-300"><AlertTriangle size={19} /></span>
          <span className="flex-1"><strong className="block text-sm font-semibold">Help keep students safe</strong><span className="mt-1 block text-xs leading-5 text-[#a9b8ca] sm:text-sm">Saw a suspicious listing? Report a hostel and help protect the community.</span></span>
          <span className="hidden h-9 w-9 items-center justify-center rounded-full border border-white/10 text-[#8696aa] transition duration-200 group-hover:translate-x-0.5 group-hover:border-cyan-300/30 group-hover:text-cyan-200 sm:flex motion-reduce:transform-none motion-reduce:transition-none"><ArrowRight size={17} /></span>
        </Link>

        <div className="mt-8 flex flex-col items-center gap-4 border-t border-white/[0.08] pt-6 text-center sm:mt-9 sm:pt-7 lg:flex-row lg:justify-between lg:text-left">
          <p className="text-[11px] text-[#8696aa]">© {new Date().getFullYear()} Tobix Technology. Built by Ikeh Dominion.</p>
          <div className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-xs text-[#8696aa]">
            <Link href="/privacy" className="transition-colors hover:text-cyan-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-300">Privacy</Link>
            <Link href="/data-deletion" className="transition-colors hover:text-cyan-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-300">Data deletion</Link>
            <Link href="/partner/dashboard" className="transition-colors hover:text-cyan-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-300">Partner dashboard</Link>
          </div>
          <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} className="inline-flex min-h-10 items-center gap-2 rounded-full border border-white/10 px-4 text-xs font-medium text-[#a9b8ca] transition duration-200 hover:border-cyan-300/30 hover:bg-cyan-300/[0.06] hover:text-cyan-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 motion-reduce:scroll-auto">
            <ArrowUp size={15} /> Back to top
          </button>
        </div>
      </div>
    </footer>
  )
}
