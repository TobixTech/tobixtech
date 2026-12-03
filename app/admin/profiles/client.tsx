"use client"

import { Fragment, useState } from "react"
import Link from "next/link"
import { Search, Mail, MessageCircle, ChevronDown, ChevronUp, Send, Loader2 } from "lucide-react"

type Profile = {
  id: string
  email: string | null
  device_fingerprint: string
  name: string | null
  whatsapp: string | null
  gender: string | null
  level: string | null
  faculty: string | null
  first_seen_at: string
  last_seen_at: string
  email_collected_at: string | null
  email_source: string | null
  interests: Record<string, string[]> | null
  page_views: number
  ai_conversations: number
  engagement_score: number
  metadata: Record<string, string> | null
  sharing?: {shares:number;visitors:number;newProfiles:number;links:number}
}

export function UserProfilesAdmin({ initialProfiles }: { initialProfiles: Profile[] }) {
  const [profiles, setProfiles] = useState(initialProfiles)
  const [search, setSearch] = useState("")
  const [filter, setFilter] = useState<"all" | "with_email" | "no_email" | "high_engagement">("all")
  const [expanded, setExpanded] = useState<string | null>(null)
  const [sendingEmail, setSendingEmail] = useState<string | null>(null)
  const [emailSubject, setEmailSubject] = useState("")
  const [emailBody, setEmailBody] = useState("")

  const filteredProfiles = profiles.filter((p) => {
    // Search filter
    const searchLower = search.toLowerCase()
    const matchesSearch =
      !search ||
      p.email?.toLowerCase().includes(searchLower) ||
      p.name?.toLowerCase().includes(searchLower) ||
      p.whatsapp?.includes(search) ||
      p.device_fingerprint.includes(search)

    // Category filter
    const matchesFilter =
      filter === "all" ||
      (filter === "with_email" && p.email) ||
      (filter === "no_email" && !p.email) ||
      (filter === "high_engagement" && p.engagement_score >= 10)

    return matchesSearch && matchesFilter
  })

  const sendEmail = async (profile: Profile) => {
    if (!profile.email || !emailSubject.trim() || !emailBody.trim()) return
    setSendingEmail(profile.id)

    try {
      const res = await fetch("/api/admin/email/broadcast", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          type: "custom",
          emails: [profile.email],
          subject: emailSubject,
          body: emailBody,
        }),
      })

      if (res.ok) {
        alert("Email sent successfully!")
        setEmailSubject("")
        setEmailBody("")
        setExpanded(null)
      } else {
        alert("Failed to send email")
      }
    } catch {
      alert("Error sending email")
    } finally {
      setSendingEmail(null)
    }
  }

  return (
    <div>
      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by email, name, or fingerprint..."
            className="w-full bg-slate-900/60 border border-slate-700 rounded-lg pl-10 pr-4 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/50"
          />
        </div>
        <div className="flex gap-2">
          {(["all", "with_email", "no_email", "high_engagement"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-2 text-xs rounded-lg border transition-colors ${
                filter === f
                  ? "bg-cyan-500/20 border-cyan-500/50 text-cyan-300"
                  : "bg-slate-900/60 border-slate-700 text-slate-400 hover:text-white"
              }`}
            >
              {f === "all" && "All"}
              {f === "with_email" && "Has Email"}
              {f === "no_email" && "No Email"}
              {f === "high_engagement" && "Engaged"}
            </button>
          ))}
        </div>
      </div>

      {/* Profiles table */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-800">
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-400 uppercase tracking-wide">
                  User
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-400 uppercase tracking-wide">
                  Email
                </th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-slate-400 uppercase tracking-wide">
                  Engagement
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-400 uppercase tracking-wide">
                  Source
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-400 uppercase tracking-wide">
                  Last Seen
                </th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-slate-400 uppercase tracking-wide">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {filteredProfiles.map((p) => (
                <Fragment key={p.id}>
                  <tr className="hover:bg-slate-800/40 transition-colors">
                    <td className="px-4 py-3">
                      <div>
                        <p className="text-sm text-white font-medium">
                          <Link className="text-cyan-200 underline-offset-4 hover:underline" href={`/admin/profiles/${encodeURIComponent(p.id)}`}>{p.name || "Anonymous"}</Link>
                        </p>
                        <p className="text-xs text-slate-500 font-mono">
                          {p.device_fingerprint.slice(0, 12)}...
                        </p>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {p.email ? (
                        <span className="text-sm text-emerald-400">{p.email}</span>
                      ) : (
                        <span className="text-sm text-slate-500">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <div className="inline-flex items-center gap-2">
                        <span
                          className={`px-2 py-1 rounded text-xs font-medium ${
                            p.engagement_score >= 20
                              ? "bg-emerald-500/20 text-emerald-300"
                              : p.engagement_score >= 10
                                ? "bg-cyan-500/20 text-cyan-300"
                                : "bg-slate-700 text-slate-400"
                          }`}
                        >
                          {p.engagement_score}
                        </span>
                        <span className="text-xs text-slate-500">
                          {p.page_views}pv / {p.ai_conversations}ai
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {p.email_source ? (
                        <span className="text-xs px-2 py-1 rounded bg-violet-500/20 text-violet-300">
                          {p.email_source}
                        </span>
                      ) : (
                        <span className="text-slate-500">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-sm text-slate-400">
                        {new Date(p.last_seen_at).toLocaleDateString("en-NG", {
                          day: "numeric",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <Link className="inline-flex min-h-11 items-center rounded px-2 text-xs text-cyan-200 hover:bg-slate-800" href={`/admin/profiles/${encodeURIComponent(p.id)}`}>Activity</Link>
                        {p.email && (
                          <button
                            onClick={() => setExpanded(expanded === p.id ? null : p.id)}
                            className="p-1.5 rounded hover:bg-slate-700 text-slate-400 hover:text-cyan-400 transition-colors"
                            title="Send email"
                          >
                            <Mail size={14} />
                          </button>
                        )}
                        {p.whatsapp && (
                          <a
                            href={`https://wa.me/${p.whatsapp.replace(/\D/g, "")}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 rounded hover:bg-slate-700 text-slate-400 hover:text-emerald-400 transition-colors"
                            title="WhatsApp"
                          >
                            <MessageCircle size={14} />
                          </a>
                        )}
                        <button
                          onClick={() => setExpanded(expanded === p.id ? null : p.id)}
                          className="p-1.5 rounded hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
                        >
                          {expanded === p.id ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                        </button>
                      </div>
                    </td>
                  </tr>
                  {expanded === p.id && (
                    <tr key={`${p.id}-expanded`}>
                      <td colSpan={6} className="px-4 py-4 bg-slate-800/40">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          {/* Profile details */}
                          <div className="space-y-3">
                            <h4 className="text-sm font-semibold text-white">Profile Details</h4>
                            <div className="mt-3 rounded-xl border border-cyan-500/20 bg-cyan-400/5 p-3"><p className="text-xs font-semibold text-cyan-300">Exam sharing impact</p><div className="mt-3 grid grid-cols-3 gap-2 text-center"><div><strong className="block text-lg text-white">{p.sharing?.shares??0}</strong><span className="text-[10px] text-slate-400">Shares</span></div><div><strong className="block text-lg text-white">{p.sharing?.visitors??0}</strong><span className="text-[10px] text-slate-400">Visitors</span></div><div><strong className="block text-lg text-white">{p.sharing?.newProfiles??0}</strong><span className="text-[10px] text-slate-400">New profiles</span></div></div><p className="mt-2 text-[11px] text-slate-400">{p.sharing?.links??0} attributed exam links. Counts are not verified social posts.</p></div>
                            <div className="grid grid-cols-2 gap-2 text-xs">
                              <div>
                                <span className="text-slate-500">Gender:</span>
                                <span className="ml-2 text-slate-300">{p.gender || "—"}</span>
                              </div>
                              <div>
                                <span className="text-slate-500">Level:</span>
                                <span className="ml-2 text-slate-300">{p.level || "—"}</span>
                              </div>
                              <div>
                                <span className="text-slate-500">Faculty:</span>
                                <span className="ml-2 text-slate-300">{p.faculty || "—"}</span>
                              </div>
                              <div>
                                <span className="text-slate-500">Device:</span>
                                <span className="ml-2 text-slate-300">
                                  {p.metadata?.device || "—"}
                                </span>
                              </div>
                            </div>
                            {p.interests && Object.keys(p.interests).length > 0 && (
                              <div>
                                <span className="text-slate-500 text-xs">Interests:</span>
                                <div className="flex flex-wrap gap-1 mt-1">
                                  {Object.entries(p.interests).map(([key, values]) =>
                                    values.slice(0, 3).map((v) => (
                                      <span
                                        key={`${key}-${v}`}
                                        className="px-2 py-0.5 text-xs rounded bg-slate-700 text-slate-300"
                                      >
                                        {v}
                                      </span>
                                    ))
                                  )}
                                </div>
                              </div>
                            )}
                          </div>

                          {/* Send email form */}
                          {p.email && (
                            <div className="space-y-3">
                              <h4 className="text-sm font-semibold text-white">Send Email</h4>
                              <input
                                type="text"
                                value={emailSubject}
                                onChange={(e) => setEmailSubject(e.target.value)}
                                placeholder="Subject"
                                className="w-full bg-slate-900/60 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/50"
                              />
                              <textarea
                                value={emailBody}
                                onChange={(e) => setEmailBody(e.target.value)}
                                placeholder="Email body (supports markdown)"
                                rows={3}
                                className="w-full bg-slate-900/60 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/50 resize-none"
                              />
                              <button
                                onClick={() => sendEmail(p)}
                                disabled={
                                  sendingEmail === p.id || !emailSubject.trim() || !emailBody.trim()
                                }
                                className="w-full px-4 py-2 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 disabled:opacity-50 border border-cyan-500/40 text-cyan-100 text-sm font-medium flex items-center justify-center gap-2"
                              >
                                {sendingEmail === p.id ? (
                                  <Loader2 size={14} className="animate-spin" />
                                ) : (
                                  <Send size={14} />
                                )}
                                Send to {p.email}
                              </button>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>

        {filteredProfiles.length === 0 && (
          <div className="py-12 text-center">
            <p className="text-slate-500">No profiles found</p>
          </div>
        )}
      </div>

      <p className="mt-4 text-xs text-slate-500">
        Showing {filteredProfiles.length} of {profiles.length} profiles
      </p>
    </div>
  )
}
