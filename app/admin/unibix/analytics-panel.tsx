import { readAndroidSignIns, readUniBixAnalytics, type Metric } from "@/lib/unibix/analytics"

const format = new Intl.NumberFormat("en-NG")
const cards: { metric: Metric; name: string; note: string }[] = [
  { metric: "page_view", name: "Download page views", note: "Browser visits to the public UniBix page, not unique people." },
  { metric: "apk_start", name: "APK download starts", note: "Valid downloads handed to storage, not completed installs." },
  { metric: "update_check", name: "Official app update checks", note: "Requests for the official release feed, not unique devices or app opens." },
  { metric: "cbt_start", name: "Online CBT attempts started", note: "New attempts started from the app; resumes excluded." },
  { metric: "cbt_submit", name: "Online CBT attempts submitted", note: "New successful submissions from the app." },
  { metric: "guide_open", name: "Study guide opens", note: "Successful guide-open requests from the app." },
]

export default async function AnalyticsPanel() {
  const [data, androidSignIns] = await Promise.all([readUniBixAnalytics().catch(() => null), readAndroidSignIns()])
  return <section id="analytics" aria-labelledby="uni-admin-analytics" className="scroll-mt-5 space-y-4">
    <div>
      <p className="font-mono text-[11px] uppercase tracking-wider text-cyan-200">Growth &amp; usage</p>
      <h2 id="uni-admin-analytics" className="mt-1 text-xl font-bold tracking-tight">UniBix analytics</h2>
      <p className="mt-1 text-sm text-slate-300">Last 30 days, Nigeria time. Counts start when tracking goes live; no past activity was backfilled.</p>
    </div>
    <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"><div className="rounded-2xl border border-slate-700 bg-[#111c29] p-4">
      <dt className="text-sm font-semibold text-slate-200">Unique Android sign-ins</dt>
      <dd className="mt-1 text-3xl font-bold tabular-nums text-cyan-100">{androidSignIns === null ? "Not available" : format.format(androidSignIns)}</dd>
      <dd className="mt-1 text-xs leading-relaxed text-slate-300">One count per account over 30 days. Compatible UniBix Android builds only. Repeat sign-ins, web sign-ins and restored sessions are not added to the total.</dd>
    </div></dl>
    {!data ? <p className="rounded-2xl border border-slate-700 bg-[#111c29] p-4 text-sm text-slate-200">Analytics are unavailable right now. Other admin controls still work.</p> :
      <AnalyticsNumbers data={data} />}
  </section>
}

function AnalyticsNumbers({ data }: { data: Awaited<ReturnType<typeof readUniBixAnalytics>> }) {
  const totals = new Map<Metric, number>()
  const builds = new Map<number, number>()
  const trend = new Map<string, { views: number; downloads: number }>()
  for (const { day, metric, build, total } of data.rows) {
    const n = Number(total)
    totals.set(metric, (totals.get(metric) ?? 0) + n)
    if (metric === "apk_start") builds.set(build, (builds.get(build) ?? 0) + n)
    if (metric === "page_view" || metric === "apk_start") {
      const row = trend.get(day) ?? { views: 0, downloads: 0 }
      if (metric === "page_view") row.views += n
      else row.downloads += n
      trend.set(day, row)
    }
  }
  const dates = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(data.today + "T00:00:00Z")
    d.setUTCDate(d.getUTCDate() - i)
    return d.toISOString().slice(0, 10)
  })
  return <>
    <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {cards.map(({ metric, name, note }) => <div key={metric} className="rounded-2xl border border-slate-700 bg-[#111c29] p-4">
        <dt className="text-sm font-semibold text-slate-200">{name}</dt>
        <dd className="mt-1 text-3xl font-bold tabular-nums text-cyan-100">{format.format(totals.get(metric) ?? 0)}</dd>
        <dd className="mt-1 text-xs leading-relaxed text-slate-300">{note}</dd>
      </div>)}
    </dl>
    <div className="grid gap-3 md:grid-cols-2">
      <div className="rounded-2xl border border-slate-700 bg-[#111c29] p-4">
        <table className="w-full text-left text-sm tabular-nums">
          <caption className="mb-3 text-left font-semibold">Last 7 days</caption>
          <thead className="text-xs text-slate-300"><tr><th scope="col">Date</th><th scope="col" className="text-right">Views</th><th scope="col" className="text-right">APK starts</th></tr></thead>
          <tbody>{dates.map(day => <tr key={day} className="border-t border-slate-700">
            <th scope="row" className="py-1.5 font-normal">{new Intl.DateTimeFormat("en-NG", { timeZone: "UTC", month: "short", day: "numeric" }).format(new Date(day + "T00:00:00Z"))}</th>
            <td className="text-right">{format.format(trend.get(day)?.views ?? 0)}</td><td className="text-right">{format.format(trend.get(day)?.downloads ?? 0)}</td>
          </tr>)}</tbody>
        </table>
      </div>
      <div className="rounded-2xl border border-slate-700 bg-[#111c29] p-4">
        <h3 className="text-sm font-semibold">APK download starts by build</h3>
        {builds.size === 0 ? <p className="mt-3 text-sm text-slate-300">No download starts recorded yet.</p> :
          <ul className="mt-3 divide-y divide-slate-700 text-sm">
            {[...builds].sort(([a], [b]) => b - a).map(([build, total]) =>
              <li key={build} className="flex justify-between gap-3 py-2"><span>Build {build}</span><span className="tabular-nums">{format.format(total)}</span></li>)}
          </ul>}
        <p className="mt-3 text-xs leading-relaxed text-slate-300">Counts are aggregate. Offline app activity is not included.</p>
      </div>
    </div>
  </>
}
