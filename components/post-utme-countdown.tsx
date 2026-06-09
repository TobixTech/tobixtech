"use client"

/**
 * FUOYE Post-UTME / Admission countdown.
 * ──────────────────────────────────────
 * A live client-side countdown to the next key admission milestone.
 * It is fed ISO date strings from the server (read from site_settings)
 * and automatically rolls from the Post-UTME deadline → CAPS open →
 * CAPS close as each date passes, so it never shows a stale "expired"
 * state on its own.
 */

import { useEffect, useState } from "react"
import { Clock, AlertTriangle } from "lucide-react"

type Milestone = { label: string; date: string; tone: "urgent" | "info" }

function pad(n: number) {
  return n.toString().padStart(2, "0")
}

export function PostUtmeCountdown({
  postUtmeDeadline,
  capsStartDate,
  capsEndDate,
  portalUrl,
  compact = false,
}: {
  postUtmeDeadline: string
  capsStartDate: string
  capsEndDate: string
  portalUrl: string
  compact?: boolean
}) {
  // Build the ordered milestone list once.
  const milestones: Milestone[] = [
    { label: "Post-UTME registration closes", date: postUtmeDeadline, tone: "urgent" },
    { label: "JAMB CAPS admission opens", date: capsStartDate, tone: "info" },
    { label: "Admission exercise closes", date: capsEndDate, tone: "info" },
  ]

  const [now, setNow] = useState<number | null>(null)

  useEffect(() => {
    setNow(Date.now())
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])

  // Pick the first milestone still in the future.
  const active = now
    ? milestones.find((m) => new Date(m.date).getTime() > now) ?? milestones[milestones.length - 1]
    : milestones[0]

  // Avoid hydration mismatch — render a neutral shell until mounted.
  if (now === null) {
    return (
      <div className="bg-[#0f1929] border border-white/10 rounded-2xl p-5 animate-pulse">
        <div className="h-4 w-40 bg-white/10 rounded mb-4" />
        <div className="h-10 w-full bg-white/5 rounded" />
      </div>
    )
  }

  const target = new Date(active.date).getTime()
  const diff = Math.max(0, target - now)
  const days = Math.floor(diff / 86_400_000)
  const hours = Math.floor((diff % 86_400_000) / 3_600_000)
  const mins = Math.floor((diff % 3_600_000) / 60_000)
  const secs = Math.floor((diff % 60_000) / 1000)
  const passed = diff === 0
  const urgent = active.tone === "urgent" && days <= 30

  const dateLabel = new Date(active.date).toLocaleDateString("en-NG", {
    day: "numeric",
    month: "long",
    year: "numeric",
  })

  const units = [
    { v: days, l: "Days" },
    { v: hours, l: "Hrs" },
    { v: mins, l: "Min" },
    { v: secs, l: "Sec" },
  ]

  return (
    <div
      className={`rounded-2xl border p-5 ${
        urgent
          ? "bg-amber-500/[0.07] border-amber-400/30"
          : "bg-[#0f1929] border-white/10"
      }`}
    >
      <div className="flex items-center gap-2 mb-1">
        {urgent ? (
          <AlertTriangle className="h-4 w-4 text-amber-400" />
        ) : (
          <Clock className="h-4 w-4 text-cyan-400" />
        )}
        <span
          className={`text-xs font-semibold uppercase tracking-wider ${
            urgent ? "text-amber-400" : "text-cyan-400"
          }`}
        >
          {passed ? "Now in progress" : "Next deadline"}
        </span>
      </div>

      <p className="text-white font-bold text-sm md:text-base leading-snug mb-1">
        {active.label}
      </p>
      <p className="text-gray-400 text-xs mb-4">{dateLabel}</p>

      {!passed && (
        <div className="grid grid-cols-4 gap-2 mb-4">
          {units.map((u) => (
            <div
              key={u.l}
              className="bg-black/30 border border-white/10 rounded-xl py-2.5 text-center"
            >
              <div className="text-xl md:text-2xl font-bold text-white tabular-nums">
                {pad(u.v)}
              </div>
              <div className="text-[10px] text-gray-500 uppercase tracking-wider">{u.l}</div>
            </div>
          ))}
        </div>
      )}

      {!compact && (
        <a
          href={portalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="block w-full text-center bg-cyan-400 hover:bg-cyan-300 text-[#080d17] font-bold text-xs py-2.5 rounded-xl transition-colors"
        >
          Go to FUOYE Screening Portal
        </a>
      )}
    </div>
  )
}
