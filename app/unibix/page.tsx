import { AskYourAi } from "@/components/unibix/ask-your-ai"
import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { headers } from "next/headers"
import { isDownloadPageView } from "@/lib/unibix/analytics-filters"
import { trackUniBix } from "@/lib/unibix/analytics"
import Image from "next/image"
import Link from "next/link"
import { ArrowDownToLine, ArrowUpRight, BookOpen, Building2, Check, ChevronDown, GraduationCap, MessageCircle, ShieldCheck, Smartphone } from "lucide-react"
import { apkAvailable, readPublicReleaseState } from "@/lib/unibix/release-storage"

export const dynamic = "force-dynamic"
const canonical = "https://tobixfuoye.com.ng/unibix"
const title = "UniBix Android App: FUOYE CBT, Study & Campus Life"
const description = "Download the signed UniBix Android APK from TobixFuoye. Practise FUOYE CBT, read study guides, join campus conversations and browse accommodation."
const icon = "/unibix-store/app-icon.webp"

export const metadata: Metadata = {
  title: { absolute: title }, description, alternates: { canonical },
  openGraph: { type: "website", url: canonical, title, description, siteName: "TobixFuoye", images: [{ url: "https://tobixfuoye.com.ng" + icon, width: 164, height: 164, alt: "UniBix app icon" }] },
  twitter: { card: "summary", title, description, images: ["https://tobixfuoye.com.ng" + icon] },
}

const previews = [
  { label: "CBT practice", subtitle: "Learn by doing", number: "01", Icon: GraduationCap, intro: "What are you studying?", lines: ["Browse practice sets", "Pick a course", "Review your results"], backdrop: "bg-cyan-100 dark:bg-cyan-950", text: "text-cyan-800 dark:text-cyan-200" },
  { label: "Study library", subtitle: "Read at your pace", number: "02", Icon: BookOpen, intro: "Your study library", lines: ["Browse study guides", "Open a topic", "Save a guide"], backdrop: "bg-indigo-100 dark:bg-indigo-950", text: "text-indigo-800 dark:text-indigo-200" },
  { label: "Campus life", subtitle: "Stay connected", number: "03", Icon: MessageCircle, intro: "Around your campus", lines: ["Talk to Tobix", "Read campus updates", "Explore accommodation"], backdrop: "bg-teal-100 dark:bg-teal-950", text: "text-teal-800 dark:text-teal-200" },
]

export default async function UniBixDownload() {
  const agent=(await headers()).get("user-agent")||""
  if(/iPhone|iPad|iPod/.test(agent))redirect("/uni#install")
  const result = process.env.UNIBIX_RELEASE_MANAGEMENT === "1" ? await readPublicReleaseState().catch(() => null) : null
  const release = result?.state && !result.state.paused ? result.state.current : null
  const current = release && await apkAvailable(release).catch(() => false) ? release : null
  const size = current ? (current.size / 1_000_000).toFixed(1) + " MB" : null
  const date = current ? new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "Africa/Lagos" }).format(new Date(current.releasedAt)) : null
  const breadcrumb = {
    "@context": "https://schema.org", "@type": "BreadcrumbList", "@id": canonical + "#breadcrumb",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "TobixFuoye", item: "https://tobixfuoye.com.ng/" },
      { "@type": "ListItem", position: 2, name: "UniBix", item: canonical },
    ],
  }
  const schema = {
    "@context": "https://schema.org", "@type": "SoftwareApplication", "@id": canonical + "#app",
    name: "UniBix", url: canonical, subjectOf: { "@id": "https://unibix.com.ng/#website" }, description, applicationCategory: "EducationalApplication",
    operatingSystem: "Android", ...(current ? { softwareVersion: current.version, fileSize: size, downloadUrl: current.url } : {}),
    image: "https://tobixfuoye.com.ng" + icon,
    publisher: { "@type": "Organization", "@id": "https://tobixfuoye.com.ng#educational-organization", name: "Tobix Tech" }, inLanguage: "en-NG",
  }

  if (isDownloadPageView(await headers())) trackUniBix("page_view")
  return (
    <main className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-8 sm:pt-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb).replace(/</g, "\\u003c") }} />
      <nav aria-label="Breadcrumb" className="mb-4 text-sm font-medium text-muted-foreground">
        <ol className="flex flex-wrap items-center gap-2">
          <li><a href="/" className="rounded-sm underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2">TobixFuoye</a></li>
          <li className="flex items-center gap-2"><span aria-hidden="true">›</span><span aria-current="page" className="font-semibold text-foreground">UniBix</span></li>
        </ol>
      </nav>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />

      <section className="relative isolate overflow-hidden rounded-[2rem] border border-cyan-900/15 bg-[#0c1a25] p-5 text-white sm:p-10 lg:p-12" aria-labelledby="unibix-title">
        <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 -z-10 w-[54%] opacity-50" style={{ background: "radial-gradient(ellipse at 85% 30%, #145463 0, transparent 67%), repeating-linear-gradient(135deg, transparent 0px 28px, #ffffff11 29px 30px)" }} />
        <div className="relative grid items-end gap-7 lg:grid-cols-[1fr_auto]">
          <div>
            <div className="mb-6 flex items-center gap-4 sm:gap-6">
              <span className="grid size-20 shrink-0 place-items-center overflow-hidden rounded-[1.5rem] border border-cyan-300/30 bg-[#07151d] shadow-xl sm:size-28 sm:rounded-[1.9rem]">
                <Image src={icon} width={164} height={164} alt="" priority className="size-full object-contain" />
              </span>
              <div>
                <p className="mb-1 text-xs font-bold uppercase tracking-[0.2em] text-cyan-200">Tobix Tech</p>
                <h1 id="unibix-title" className="text-5xl font-bold tracking-[-0.06em] sm:text-7xl">UniBix</h1>
                <p className="mt-2 text-sm font-medium text-slate-300 sm:text-base">Education &amp; campus life · Android</p>
              </div>
            </div>
            <p className="max-w-lg text-base leading-relaxed text-slate-200 sm:text-lg">Practise for exams, read study guides and keep up with life on campus. Start with <strong className="font-semibold text-white">TobixFuoye</strong>, the FUOYE hub inside UniBix.</p>
          </div>
          <div className="w-full lg:w-64">
            <a className="mb-3 flex min-h-12 items-center justify-center rounded-full border border-cyan-200/40 text-sm font-bold text-cyan-100" href="/uni">Open UniBix for iPhone &amp; web</a>
            {current ? (
              <>
                <a href={new URL(current.url).pathname} className="inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-cyan-300 px-6 font-bold text-[#09202a] shadow-lg hover:bg-cyan-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-200">
                  <ArrowDownToLine className="size-5" aria-hidden="true" /> Install for Android
                </a>
                <p className="mt-3 text-center text-xs font-medium text-slate-300">Direct APK · {size}</p>
              </>
            ) : <p className="rounded-2xl border border-slate-600 p-3 text-sm text-slate-200">The public APK is unavailable right now. Please check back later.</p>}
          </div>
        </div>
        <dl className="relative mt-7 grid grid-cols-2 gap-x-4 gap-y-4 border-t border-white/15 pt-5 text-sm sm:grid-cols-4">
          <div><dt className="text-xs font-semibold text-slate-300">Platform</dt><dd className="mt-1 font-semibold">Android</dd></div>
          <div><dt className="text-xs font-semibold text-slate-300">Version</dt><dd className="mt-1 font-semibold">{current?.version ?? "Unavailable"}</dd></div>
          <div><dt className="text-xs font-semibold text-slate-300">Campus hub</dt><dd className="mt-1 font-semibold">TobixFuoye</dd></div>
          <div><dt className="text-xs font-semibold text-slate-300">Download source</dt><dd className="mt-1 flex items-center gap-1.5 font-semibold"><ShieldCheck className="size-4 text-cyan-200" aria-hidden="true" /> TobixFuoye</dd></div>
        </dl>
      </section>

      <section className="mt-9 sm:mt-12" aria-labelledby="features-title">
        <h2 id="features-title" className="text-2xl font-bold tracking-tight sm:text-3xl">See what’s inside</h2>
        <p className="mt-1 text-sm text-muted-foreground">Illustrated previews of the FUOYE experience.</p>
        <div className="-mx-4 mt-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-3 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-0" role="list" aria-label="UniBix feature previews">
          {previews.map(({ label, subtitle, number, Icon, intro, lines, backdrop, text }) => (
            <article key={label} role="listitem" className={`relative min-w-[min(16rem,82vw)] snap-start overflow-hidden rounded-[1.65rem] p-4 pb-0 sm:min-w-0 sm:p-5 sm:pb-0 ${backdrop}`}>
              <div className="mb-4 flex items-start justify-between gap-2">
                <div><p className={`text-xs font-bold ${text}`}>{subtitle}</p><h3 className="mt-1 text-xl font-bold tracking-tight">{label}</h3></div>
                <span className={`pt-1 text-xs font-bold tabular-nums ${text}`}>{number}</span>
              </div>
              <div className="mx-auto max-w-[13.5rem] rounded-t-[1.55rem] border-[5px] border-b-0 border-[#142534] bg-[#0a1722] px-3 pb-3 pt-4 text-white shadow-lg" aria-hidden="true">
                <div className="mb-3 flex items-center gap-1.5 text-[10px] font-semibold text-cyan-200"><Icon className="size-3.5" /> TobixFuoye</div>
                <p className="mb-2 text-sm font-bold">{intro}</p>
                <div className="space-y-1.5">{lines.map((line) => <div key={line} className="rounded-lg border border-[#2d4551] bg-[#112432] px-2.5 py-2 text-[10px] font-medium text-slate-200">{line}</div>)}</div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <div className="mt-8 grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
        <section className="rounded-[1.65rem] border bg-card p-5 sm:p-7" aria-labelledby="about-unibix">
          <Building2 className="mb-3 size-6 text-cyan-700 dark:text-cyan-300" aria-hidden="true" />
          <h2 id="about-unibix" className="text-xl font-bold tracking-tight sm:text-2xl">About UniBix &amp; TobixFuoye</h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">UniBix is Tobix Tech’s student app. TobixFuoye is the FUOYE student hub you already use on the web, and the first campus hub inside UniBix. Select FUOYE and sign in with your existing TobixFuoye account.</p>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">TobixFuoye is independent and is not an official FUOYE service.</p>
          <Link href="/" className="mt-3 inline-flex min-h-11 items-center gap-1.5 text-sm font-bold underline underline-offset-4">Explore TobixFuoye <ArrowUpRight className="size-4" aria-hidden="true" /></Link>
        </section>
        <section className="rounded-[1.65rem] border bg-card p-5 sm:p-7" aria-labelledby="version-title">
          <h2 id="version-title" className="text-xl font-bold tracking-tight sm:text-2xl">What’s new</h2>
          {current ? <>
            <p className="mt-2 text-sm font-semibold">Version {current.version} <span className="font-normal text-muted-foreground">· {date}</span></p>
            {current.notes && <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">{current.notes}</p>}
            <details className="group mt-4 border-t pt-3">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 text-sm font-semibold [&::-webkit-details-marker]:hidden">Verify the signed APK <ChevronDown className="size-4 shrink-0 group-open:rotate-180" aria-hidden="true" /></summary>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">SHA-256 fingerprint for this exact file:</p>
              <code className="mt-1 block break-all text-xs">{current.sha256}</code>
            </details>
          </> : <p className="mt-3 text-sm text-muted-foreground">Release details are unavailable.</p>}
        </section>
      </div>

      {current && <section className="mt-4 rounded-[1.65rem] border bg-card p-5 sm:p-7" aria-labelledby="install-title">
        <Smartphone className="mb-3 size-6 text-cyan-700 dark:text-cyan-300" aria-hidden="true" />
        <h2 id="install-title" className="text-xl font-bold tracking-tight sm:text-2xl">How to install</h2>
        <ol className="mt-3 grid gap-3 sm:grid-cols-3">
          {["Open this page on your Android phone and tap Install for Android.", "Open the downloaded APK. If Android prompts you, allow this install from your browser or Files app, then turn that permission back off.", "Open UniBix, select FUOYE and sign in with your TobixFuoye account."].map((step, i) => <li key={step} className="flex gap-2.5 text-sm leading-relaxed text-muted-foreground"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-cyan-100 text-xs font-bold text-cyan-950 dark:bg-cyan-900 dark:text-cyan-100">{i + 1}</span>{step}</li>)}
        </ol>
        <p className="mt-4 flex items-start gap-2 text-sm font-medium"><Check className="mt-0.5 size-4 shrink-0 text-cyan-700 dark:text-cyan-300" aria-hidden="true" /> Already have the official UniBix app? Install the update over it without uninstalling.</p>
      </section>}
      <div className="mt-8"><AskYourAi /></div>
      <p className="mt-8 text-center text-xs text-muted-foreground">UniBix counts visits and download starts in aggregate, without tracking cookies.</p>
    </main>
  )
}
