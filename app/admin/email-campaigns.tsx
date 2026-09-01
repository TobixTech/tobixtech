"use client"

import { useEffect, useMemo, useState } from "react"
import { FileText, Mail, RefreshCw, Send, ShieldCheck, Sparkles } from "lucide-react"

type Campaign = { id: string; name: string; template_type: string; subject: string; content: string; status: string; recipient_count: number; sent_count: number; failed_count: number; created_at: string }
const templates = {
  custom: { name: "Custom announcement", subject: "", headline: "An update from Tobix Tech", content: "Write your message here.", ctaLabel: "Learn more", ctaUrl: "https://tobixfuoye.com.ng" },
  september: { name: "September new month", subject: "Welcome to September from Tobix Tech", headline: "Welcome to a new month", content: "Happy new month. May September bring you clarity, progress, and good news as you continue your FUOYE journey. We are here to help you make confident decisions about accommodation, admissions, and student life.", ctaLabel: "Explore Tobix Tech", ctaUrl: "https://tobixfuoye.com.ng" },
  screening: { name: "FUOYE screening results", subject: "FUOYE screening results: check the official portal", headline: "Your FUOYE screening update", content: "FUOYE candidates should check the official admission screening portal for the latest result status and follow the instructions shown there. Use only the official FUOYE portal and keep your login details private. Replace this message with the exact verified result wording before sending.", ctaLabel: "Open official FUOYE portal", ctaUrl: "https://ecampus.fuoye.edu.ng/putme/" },
  accommodation: { name: "New accommodation", subject: "New student accommodation is available", headline: "A new place to stay is available", content: "A new accommodation listing is now available for FUOYE students. View the details, compare your options, and contact the listing partner through the secure Tobix Tech flow.", ctaLabel: "View accommodation", ctaUrl: "https://tobixfuoye.com.ng/accommodation" },
  event: { name: "Event or important update", subject: "Important update from Tobix Tech", headline: "Please read this important update", content: "Add the event details, date, location, and any action students need to take before sending.", ctaLabel: "View update", ctaUrl: "https://tobixfuoye.com.ng" },
} as const

type CampaignForm = { name: string; subject: string; headline: string; content: string; ctaLabel: string; ctaUrl: string; preheader: string }

export function EmailCampaignsTab() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [template, setTemplate] = useState<keyof typeof templates>("custom")
  const [form, setForm] = useState<CampaignForm>({ ...templates.custom, preheader: "" })
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState("")
  const [audienceCount, setAudienceCount] = useState<number | null>(null)

  const update = (key: string, value: string) => setForm((current) => ({ ...current, [key]: value }))
  const loadTemplate = (value: keyof typeof templates) => { setTemplate(value); setForm({ ...templates[value], preheader: "" }) }
  const load = async () => { const res = await fetch("/api/admin/email/campaigns", { cache: "no-store" }); if (res.ok) setCampaigns((await res.json()).campaigns || []) }
  useEffect(() => { void load() }, [])
  const wordCount = useMemo(() => form.content.trim().split(/\s+/).filter(Boolean).length, [form.content])
  const save = async (action: "draft" | "send") => {
    setSaving(true); setMessage("")
    const res = await fetch("/api/admin/email/campaigns", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, ...form, templateType: template }) })
    const data = await res.json().catch(() => ({}))
    setSaving(false)
    if (!res.ok) { setMessage(data.error || "Could not save campaign"); return }
    setMessage(action === "send" ? `Sent to ${data.sent} recipients${data.failed ? `; ${data.failed} failed` : ""}.` : "Draft saved.")
    if (action === "draft") await load()
  }
  return <div className="space-y-5">
    <div className="flex items-start justify-between gap-3"><div><h2 className="text-lg font-bold text-white">Email campaigns</h2><p className="mt-1 text-xs leading-5 text-slate-400">Draft, preview, and send useful updates to opted-in users. Every campaign includes unsubscribe controls.</p></div><button onClick={() => void load()} className="rounded-lg bg-slate-800 p-2 text-slate-300" aria-label="Refresh campaigns"><RefreshCw size={15} /></button></div>
    <div className="grid gap-5 xl:grid-cols-[1fr_360px]">
      <section className="rounded-2xl border border-cyan-400/20 bg-slate-900/70 p-5 space-y-4"><div className="flex items-center gap-2 text-cyan-300"><Sparkles size={16} /><span className="text-sm font-semibold">Campaign composer</span></div>
        <div className="grid gap-4 sm:grid-cols-2"><label className="text-xs text-slate-400">Template<select value={template} onChange={(e) => loadTemplate(e.target.value as keyof typeof templates)} className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white">{Object.entries(templates).map(([key, value]) => <option key={key} value={key}>{value.name}</option>)}</select></label><label className="text-xs text-slate-400">Campaign name<input value={form.name} onChange={(e) => update("name", e.target.value)} className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white" /></label></div>
        <label className="block text-xs text-slate-400">Subject<input value={form.subject} onChange={(e) => update("subject", e.target.value)} maxLength={180} className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white" /></label>
        <label className="block text-xs text-slate-400">Preheader<input value={form.preheader} onChange={(e) => update("preheader", e.target.value)} maxLength={180} placeholder="Short preview shown in inboxes" className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white" /></label>
        <label className="block text-xs text-slate-400">Headline<input value={form.headline} onChange={(e) => update("headline", e.target.value)} className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white" /></label>
        <label className="block text-xs text-slate-400">Message<textarea value={form.content} onChange={(e) => update("content", e.target.value)} rows={8} className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm leading-6 text-white" /><span className="mt-1 block text-right text-[11px] text-slate-500">{wordCount} words</span></label>
        <div className="grid gap-4 sm:grid-cols-2"><label className="text-xs text-slate-400">Button label<input value={form.ctaLabel} onChange={(e) => update("ctaLabel", e.target.value)} className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white" /></label><label className="text-xs text-slate-400">Button URL<input value={form.ctaUrl} onChange={(e) => update("ctaUrl", e.target.value)} className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white" /></label></div>
        <div className="flex flex-wrap items-center gap-3"><button disabled={saving} onClick={() => void save("draft")} className="inline-flex items-center gap-2 rounded-xl bg-slate-800 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"><FileText size={15} /> Save draft</button><button disabled={saving} onClick={() => { if (confirm("Send this campaign now to all opted-in users?")) void save("send") }} className="inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-4 py-2.5 text-sm font-bold text-slate-950 disabled:opacity-50"><Send size={15} /> {saving ? "Working…" : "Send now"}</button>{message && <span className="text-xs text-cyan-300">{message}</span>}</div>
      </section>
      <aside className="space-y-4"><div className="rounded-2xl border border-slate-700 bg-slate-900/70 p-5"><div className="flex items-center gap-2 text-sm font-semibold text-white"><ShieldCheck size={16} className="text-cyan-300" /> Sending safeguards</div><ul className="mt-3 space-y-2 text-xs leading-5 text-slate-400"><li>Only opted-in users with valid, unique email addresses.</li><li>Maximum 2,000 recipients per campaign.</li><li>Maximum 10 campaigns in a rolling hour.</li><li>Unsubscribe link is included automatically.</li><li>FUOYE draft uses the official portal and requires your review.</li></ul></div><div className="rounded-2xl border border-slate-700 bg-slate-900/70 p-5"><h3 className="text-sm font-semibold text-white">Live preview</h3><div className="mt-3 overflow-hidden rounded-xl border border-slate-700 bg-[#0f1c2e] p-4"><div className="text-[10px] font-bold tracking-widest text-cyan-300">TOBIX TECH</div><p className="mt-4 text-[10px] text-cyan-300">Hi Student,</p><h4 className="mt-2 text-lg font-bold leading-tight text-white">{form.headline || "Your headline"}</h4><p className="mt-3 whitespace-pre-wrap text-xs leading-5 text-slate-300">{form.content || "Your message preview"}</p><div className="mt-4 inline-block rounded-lg bg-cyan-300 px-3 py-2 text-[10px] font-bold text-slate-950">{form.ctaLabel || "Read more"}</div><p className="mt-5 border-t border-slate-700 pt-3 text-[9px] text-slate-500">Opted-in update · Unsubscribe link included</p></div></div></aside>
    </div>
    <section className="rounded-2xl border border-slate-700 bg-slate-900/60 p-5"><h3 className="flex items-center gap-2 text-sm font-semibold text-white"><Mail size={15} className="text-cyan-300" /> Campaign history</h3><div className="mt-3 space-y-2">{campaigns.map((campaign) => <div key={campaign.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 px-3 py-3 text-xs"><div><p className="font-semibold text-white">{campaign.name}</p><p className="mt-1 text-slate-500">{campaign.template_type} · {new Date(campaign.created_at).toLocaleString()}</p></div><span className="rounded-full bg-slate-800 px-2 py-1 text-slate-300">{campaign.status} · {campaign.sent_count || 0}/{campaign.recipient_count || 0}</span></div>)}{campaigns.length === 0 && <p className="py-5 text-center text-xs text-slate-500">No campaigns yet.</p>}</div></section>
  </div>
}
