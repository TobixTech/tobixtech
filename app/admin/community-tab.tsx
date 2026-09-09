"use client"

import { useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { Check, Plus, Trash2 } from "lucide-react"

type CommunityTopic = { title: string; desc: string; posts: number; whatsappUrl: string }
export type CommunityConfig = { whatsappUrl: string; topics: CommunityTopic[] }

const DEFAULT_TOPICS: CommunityTopic[] = [
  { title: "Accommodation Tips", desc: "Real reviews of hostels near FUOYE, pricing info, and advice from students already on campus", posts: 48, whatsappUrl: "https://wa.me" },
  { title: "Admission & JAMB", desc: "Questions and answers about JAMB, post-UTME, clearance, and the admission process", posts: 73, whatsappUrl: "https://wa.me" },
  { title: "Academics & Courses", desc: "Study tips, course reviews, textbook recommendations, and department-specific advice", posts: 61, whatsappUrl: "https://wa.me" },
  { title: "Tech & Development", desc: "Web development, programming resources, tech clubs at FUOYE, and Tobix Tech opportunities", posts: 34, whatsappUrl: "https://wa.me" },
  { title: "Campus Life", desc: "Events, social activities, clubs, food spots, and everything about life at FUOYE", posts: 92, whatsappUrl: "https://wa.me" },
  { title: "Student Opportunities", desc: "Internships, scholarships, freelancing tips, and ways to earn while studying at FUOYE", posts: 27, whatsappUrl: "https://wa.me" },
]

export function CommunityTab({ initialConfig }: { initialConfig: CommunityConfig }) {
  const supabase = createClient()
  const [config, setConfig] = useState({ whatsappUrl: initialConfig.whatsappUrl || "https://wa.me", topics: initialConfig.topics.length ? initialConfig.topics : DEFAULT_TOPICS })
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  function updateTopic(index: number, key: keyof CommunityTopic, value: string) {
    setConfig((current) => ({ ...current, topics: current.topics.map((topic, i) => i === index ? { ...topic, [key]: key === "posts" ? Number(value) || 0 : value } : topic) }))
    setSaved(false)
  }

  async function save() {
    setSaving(true)
    const { error } = await supabase.from("site_settings").upsert({ key: "community_config", value: JSON.stringify(config), updated_at: new Date().toISOString() })
    setSaving(false)
    if (error) { alert(error.message); return }
    setSaved(true)
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <div><h2 className="text-lg font-bold">Community page</h2><p className="mt-1 text-xs text-slate-500">Manage the live WhatsApp destinations and topic cards shown at /community.</p></div>
        <button onClick={save} disabled={saving} className="flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 disabled:opacity-60">{saved ? <Check size={15} /> : null}{saving ? "Saving..." : saved ? "Saved" : "Save changes"}</button>
      </div>
      <div className="rounded-2xl border border-slate-700/60 bg-slate-900/50 p-5">
        <label className="mb-2 block text-xs font-medium text-slate-400">Main WhatsApp group link</label>
        <input value={config.whatsappUrl} onChange={(e) => { setConfig({ ...config, whatsappUrl: e.target.value }); setSaved(false) }} placeholder="https://chat.whatsapp.com/..." className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-400" />
      </div>
      <div className="space-y-3">
        {config.topics.map((topic, index) => <div key={`${index}-${topic.title}`} className="rounded-2xl border border-slate-700/60 bg-slate-900/50 p-5">
          <div className="mb-4 flex items-center justify-between"><p className="text-sm font-semibold text-white">Topic card {index + 1}</p><button onClick={() => { setConfig({ ...config, topics: config.topics.filter((_, i) => i !== index) }); setSaved(false) }} className="rounded-lg p-2 text-slate-500 hover:bg-red-500/10 hover:text-red-400" aria-label="Delete topic"><Trash2 size={15} /></button></div>
          <div className="grid gap-3 md:grid-cols-2">
            <input value={topic.title} onChange={(e) => updateTopic(index, "title", e.target.value)} placeholder="Topic name" className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-400" />
            <input value={topic.posts} onChange={(e) => updateTopic(index, "posts", e.target.value)} type="number" min="0" placeholder="Post count" className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-400" />
            <textarea value={topic.desc} onChange={(e) => updateTopic(index, "desc", e.target.value)} placeholder="Description" rows={3} className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-400 md:col-span-2" />
            <input value={topic.whatsappUrl} onChange={(e) => updateTopic(index, "whatsappUrl", e.target.value)} placeholder="Topic WhatsApp link (optional)" className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-400 md:col-span-2" />
          </div>
        </div>)}
        <button onClick={() => { setConfig({ ...config, topics: [...config.topics, { title: "New topic", desc: "", posts: 0, whatsappUrl: config.whatsappUrl }] }); setSaved(false) }} className="flex items-center gap-2 rounded-xl border border-dashed border-slate-600 px-4 py-3 text-sm font-medium text-slate-300 hover:border-cyan-400 hover:text-cyan-400"><Plus size={15} /> Add topic card</button>
      </div>
    </div>
  )
}
