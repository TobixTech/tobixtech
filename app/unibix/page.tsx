import { AskYourAi } from "@/components/unibix/ask-your-ai"
import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { headers } from "next/headers"
import { isDownloadPageView } from "@/lib/unibix/analytics-filters"
import { trackUniBix } from "@/lib/unibix/analytics"
import Image from "next/image"
import Link from "next/link"
import { ArrowDownToLine, ArrowUpRight, Building2, Check, ChevronDown, ShieldCheck, Smartphone } from "lucide-react"
import { apkAvailable, readPublicReleaseState } from "@/lib/unibix/release-storage"

export const dynamic = "force-dynamic"
const canonical = "https://tobixfuoye.com.ng/unibix"
const title = "UniBix for FUOYE | Android, iPhone, Windows and Mac"
const description = "Get the official UniBix Android APK or open the UniBix web app on iOS, Windows and Mac. Practise FUOYE CBT and read study guides with your TobixFUOYE account."
const icon = "/unibix-store/app-icon.webp"

export const metadata: Metadata = {
  title: { absolute: title }, description, alternates: { canonical },
  openGraph: { type: "website", url: canonical, title, description, siteName: "TobixFuoye", images: [{ url: "https://tobixfuoye.com.ng" + icon, width: 164, height: 164, alt: "UniBix app icon" }] },
  twitter: { card: "summary", title, description, images: ["https://tobixfuoye.com.ng" + icon] },
}

const previews = [
  { key: "home", label: "Your day", detail: "Set a study goal", alt: "UniBix Home with a daily progress ring and recent CBT courses", height: 820 },
  { key: "cbt", label: "CBT practice", detail: "Race the clock", alt: "Timed organic chemistry question with saved answers and a review flag", height: 844 },
  { key: "ai", label: "TobixAI", detail: "Ask about a topic", alt: "TobixAI study assistant with revision and quiz suggestions", height: 820 },
  { key: "profile", label: "Your progress", detail: "Review your scores", alt: "Sample student profile showing streak, exams and average score", height: 820 },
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
    screenshot: [...previews.map(p => p.key), "desktop"].map(key => "https://tobixfuoye.com.ng/unibix-store/" + key + ".png"),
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
                <p className="mt-2 text-sm font-medium text-slate-300 sm:text-base">Education &amp; campus life · Android and web</p>
              </div>
            </div>
            <p className="max-w-lg text-base leading-relaxed text-slate-200 sm:text-lg">Practise for exams, read study guides and keep up with life on campus. Start with <strong className="font-semibold text-white">TobixFuoye</strong>, the FUOYE hub inside <a href="https://unibix.com.ng/" className="font-semibold text-cyan-200 underline underline-offset-4">UniBix</a>.</p>
          </div>
          <div className="w-full lg:w-64">
            <a className="mb-3 flex min-h-12 items-center justify-center rounded-full border border-cyan-200/40 text-sm font-bold text-cyan-100" href={/Android/i.test(agent)?"https://unibix.com.ng/download/":"https://app.unibix.com.ng/"}>Open UniBix on iPhone or desktop</a>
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
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Explore the FUOYE hub on mobile and desktop. Select a screenshot to see it full size. Student details and scores are examples.</p>
        <div className="mt-5 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-3 sm:grid sm:grid-cols-2 lg:grid-cols-4">
          {previews.map(({key,label,detail,alt,height},i) => (
            <a key={key} href={`/unibix-store/${key}.png`} className="group min-w-[78%] snap-start overflow-hidden rounded-3xl border bg-card p-4 focus-visible:outline-2 focus-visible:-outline-offset-4 sm:min-w-0">
              <div className="flex items-center justify-between text-xs font-bold text-cyan-800 dark:text-cyan-200">
                <span>0{i+1} · {detail}</span><ArrowUpRight size={18} aria-hidden="true"/>
              </div>
              <h3 className="mb-4 mt-1 text-xl font-bold tracking-tight">{label}</h3>
              <Image unoptimized src={`/unibix-store/${key}.png`} width={390} height={height} alt={alt}
                className="mx-auto w-full max-w-[245px] rounded-[1.35rem] border-4 border-slate-800 shadow-md motion-safe:transition-transform motion-safe:group-hover:-translate-y-1"/>
            </a>
          ))}
        </div>
        <div className="mt-3 grid items-center gap-6 overflow-hidden rounded-3xl bg-[#0c2230] p-6 text-white md:grid-cols-[2fr_3fr] md:p-8">
          <div>
            <h3 className="text-2xl font-bold tracking-tight">Study on a bigger screen</h3>
            <p className="mt-3 leading-relaxed text-slate-300">Open the <a className="underline" href="https://app.unibix.com.ng/">UniBix web app</a> on <a className="underline" href="https://app.unibix.com.ng/windows">Windows</a> or <a className="underline" href="https://app.unibix.com.ng/mac">Mac</a>. Use the sidebar to move between practice, study guides and your profile.</p>
            <a href="https://unibix.com.ng/download/" className="mt-4 inline-flex min-h-11 items-center gap-2 font-semibold text-cyan-200 hover:underline">UniBix download options <ArrowUpRight size={18} aria-hidden="true"/></a>
          </div>
          <a href="/unibix-store/desktop.png"><Image unoptimized src="/unibix-store/desktop.png" width={1280} height={844} alt="UniBix on Windows with sidebar navigation, daily goal and practice tests" className="w-full rounded-xl"/></a>
        </div>
      </section>

      <div className="mt-8 grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
        <section className="rounded-[1.65rem] border bg-card p-5 sm:p-7" aria-labelledby="about-unibix">
          <Building2 className="mb-3 size-6 text-cyan-700 dark:text-cyan-300" aria-hidden="true" />
          <h2 id="about-unibix" className="text-xl font-bold tracking-tight sm:text-2xl">About UniBix &amp; TobixFuoye</h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">Visit <a href="https://unibix.com.ng/" className="underline">unibix.com.ng</a> for the official UniBix websitE unibix.com.ng, including the <a className="underline" href="https://app.unibix.com.ng/ios">iPhone and iPad setup guide on app.unibix.com.ng</a>. TobixFuoye is the FUOYE student hub you already use on the web, and the first <a className="font-semibold underline underline-offset-4" href="https://unibix.com.ng/campus/fuoye/">campus on UniBix</a>. Select FUOYE and sign in with your existing TobixFuoye account.</p>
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
