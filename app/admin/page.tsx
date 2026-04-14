"use client"

import { useEffect, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"
import Image from "next/image"
import {
  Home,
  Building2,
  GraduationCap,
  BookOpen,
  Bot,
  LogOut,
  Plus,
  Pencil,
  Trash2,
  Check,
  X,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
} from "lucide-react"

type Tab = "accommodations" | "faculties" | "departments" | "ai_prompts" | "agreements"

interface Accommodation {
  id: string
  name: string
  location: string
  type: string
  min_price: number
  max_price: number
  rooms_available: number
  amenities: string[]
  description: string
  image_url: string
  landlord_whatsapp: string
  is_available: boolean
}

interface Faculty {
  id: string
  name: string
  color_class: string
  border_class: string
  bg_class: string
}

interface Department {
  id: string
  faculty_id: string
  name: string
  jamb_cutoff: number
  post_utme: number
  duration: string
  careers: string
  description: string
}

interface AiPrompt {
  id: string
  name: string
  prompt: string
  description: string
}

interface AgreementCode {
  id: string
  code: string
  accommodation_name: string
  agreed_price: number
  student_name: string
  student_contact: string
  is_verified: boolean
  created_at: string
}

export default function AdminPage() {
  const supabase = createClient()
  const router = useRouter()
  const [tab, setTab] = useState<Tab>("accommodations")
  const [loading, setLoading] = useState(true)

  // Data
  const [accommodations, setAccommodations] = useState<Accommodation[]>([])
  const [faculties, setFaculties] = useState<Faculty[]>([])
  const [departments, setDepartments] = useState<Department[]>([])
  const [aiPrompts, setAiPrompts] = useState<AiPrompt[]>([])
  const [agreements, setAgreements] = useState<AgreementCode[]>([])

  // Form states
  const [editingAccom, setEditingAccom] = useState<Partial<Accommodation> | null>(null)
  const [editingFaculty, setEditingFaculty] = useState<Partial<Faculty> | null>(null)
  const [editingDept, setEditingDept] = useState<Partial<Department> | null>(null)
  const [editingPrompt, setEditingPrompt] = useState<Partial<AiPrompt> | null>(null)
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState("")

  useEffect(() => {
    fetchAll()
  }, [])

  async function fetchAll() {
    setLoading(true)
    const [accoms, facs, depts, prompts, codes] = await Promise.all([
      supabase.from("accommodations").select("*").order("created_at", { ascending: false }),
      supabase.from("faculties").select("*").order("name"),
      supabase.from("departments").select("*").order("name"),
      supabase.from("ai_prompts").select("*"),
      supabase.from("agreement_codes").select("*").order("created_at", { ascending: false }),
    ])
    setAccommodations(accoms.data || [])
    setFaculties(facs.data || [])
    setDepartments(depts.data || [])
    setAiPrompts(prompts.data || [])
    setAgreements(codes.data || [])
    setLoading(false)
  }

  async function signOut() {
    await supabase.auth.signOut()
    router.push("/auth/login")
    router.refresh()
  }

  function flash(m: string) {
    setMsg(m)
    setTimeout(() => setMsg(""), 3000)
  }

  // --- ACCOMMODATIONS ---
  async function saveAccom() {
    if (!editingAccom) return
    setSaving(true)
    const amenities = typeof editingAccom.amenities === "string"
      ? (editingAccom.amenities as unknown as string).split(",").map((s) => s.trim()).filter(Boolean)
      : editingAccom.amenities
    const payload = { ...editingAccom, amenities }
    if (editingAccom.id) {
      await supabase.from("accommodations").update(payload).eq("id", editingAccom.id)
    } else {
      await supabase.from("accommodations").insert(payload)
    }
    setEditingAccom(null)
    await fetchAll()
    flash("Accommodation saved!")
    setSaving(false)
  }

  async function deleteAccom(id: string) {
    if (!confirm("Delete this accommodation?")) return
    await supabase.from("accommodations").delete().eq("id", id)
    await fetchAll()
    flash("Deleted.")
  }

  // --- FACULTIES ---
  async function saveFaculty() {
    if (!editingFaculty) return
    setSaving(true)
    if (editingFaculty.id) {
      await supabase.from("faculties").update(editingFaculty).eq("id", editingFaculty.id)
    } else {
      await supabase.from("faculties").insert(editingFaculty)
    }
    setEditingFaculty(null)
    await fetchAll()
    flash("Faculty saved!")
    setSaving(false)
  }

  async function deleteFaculty(id: string) {
    if (!confirm("Delete this faculty and all its departments?")) return
    await supabase.from("faculties").delete().eq("id", id)
    await fetchAll()
    flash("Deleted.")
  }

  // --- DEPARTMENTS ---
  async function saveDept() {
    if (!editingDept) return
    setSaving(true)
    if (editingDept.id) {
      await supabase.from("departments").update(editingDept).eq("id", editingDept.id)
    } else {
      await supabase.from("departments").insert(editingDept)
    }
    setEditingDept(null)
    await fetchAll()
    flash("Department saved!")
    setSaving(false)
  }

  async function deleteDept(id: string) {
    if (!confirm("Delete this department?")) return
    await supabase.from("departments").delete().eq("id", id)
    await fetchAll()
    flash("Deleted.")
  }

  // --- AI PROMPTS ---
  async function savePrompt() {
    if (!editingPrompt) return
    setSaving(true)
    await supabase.from("ai_prompts").update({ prompt: editingPrompt.prompt, updated_at: new Date().toISOString() }).eq("id", editingPrompt.id)
    setEditingPrompt(null)
    await fetchAll()
    flash("AI prompt updated!")
    setSaving(false)
  }

  // --- AGREEMENTS ---
  async function verifyAgreement(id: string) {
    await supabase.from("agreement_codes").update({ is_verified: true }).eq("id", id)
    await fetchAll()
    flash("Agreement verified!")
  }

  const tabs: { id: Tab; label: string; icon: React.ReactNode; count?: number }[] = [
    { id: "accommodations", label: "Accommodations", icon: <Building2 size={15} />, count: accommodations.length },
    { id: "faculties", label: "Faculties", icon: <Home size={15} />, count: faculties.length },
    { id: "departments", label: "Departments", icon: <GraduationCap size={15} />, count: departments.length },
    { id: "ai_prompts", label: "AI Prompts", icon: <Bot size={15} />, count: aiPrompts.length },
    { id: "agreements", label: "Agreements", icon: <ShieldCheck size={15} />, count: agreements.filter(a => !a.is_verified).length },
  ]

  return (
    <div className="min-h-screen bg-[#080d17] text-white">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/60 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Image
              src="https://qostiwggpzrf0n5i.public.blob.vercel-storage.com/1002834394-dmIxWDzCRXfYkPAI0aJxHDDrEtbN24.jpg"
              alt="Tobix Tech"
              width={32}
              height={32}
              className="rounded-lg object-cover"
            />
            <div>
              <div className="flex items-center gap-1.5 font-bold text-sm">
                <span className="text-white">TobixTech</span>
                <span className="text-cyan-400">×</span>
                <span className="text-cyan-400">FUOYE</span>
              </div>
              <p className="text-slate-500 text-xs">Admin Dashboard</p>
            </div>
          </div>
          <button onClick={signOut} className="flex items-center gap-2 text-slate-400 hover:text-rose-400 text-sm transition-colors">
            <LogOut size={15} />
            Sign Out
          </button>
        </div>
      </header>

      {/* Flash message */}
      {msg && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-cyan-500 text-slate-900 font-semibold text-sm px-5 py-2.5 rounded-full shadow-lg">
          {msg}
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Tabs */}
        <div className="flex flex-wrap gap-2 mb-8">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
                tab === t.id
                  ? "bg-cyan-500 text-slate-900"
                  : "bg-slate-800/60 text-slate-300 hover:bg-slate-700/60"
              }`}
            >
              {t.icon}
              {t.label}
              {t.count !== undefined && (
                <span className={`text-xs px-1.5 py-0.5 rounded-full font-bold ${tab === t.id ? "bg-slate-900/30" : "bg-slate-700"}`}>
                  {t.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="text-slate-400 text-sm">Loading...</div>
        ) : (
          <>
            {/* ===== ACCOMMODATIONS ===== */}
            {tab === "accommodations" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold">Accommodations</h2>
                  <button
                    onClick={() => setEditingAccom({ is_available: true, amenities: [], rooms_available: 1, min_price: 10000, max_price: 30000 })}
                    className="flex items-center gap-2 bg-cyan-500 hover:bg-cyan-400 text-slate-900 font-semibold text-sm px-4 py-2 rounded-xl transition-colors"
                  >
                    <Plus size={15} /> Add Listing
                  </button>
                </div>

                {editingAccom && (
                  <div className="bg-slate-900/80 border border-cyan-400/20 rounded-2xl p-6 space-y-4">
                    <h3 className="font-semibold text-cyan-400">{editingAccom.id ? "Edit" : "New"} Accommodation</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {[
                        { label: "Name", key: "name", type: "text" },
                        { label: "Location", key: "location", type: "text" },
                        { label: "Type (e.g. Self-contain)", key: "type", type: "text" },
                        { label: "Min Price (₦)", key: "min_price", type: "number" },
                        { label: "Max Price (₦)", key: "max_price", type: "number" },
                        { label: "Rooms Available", key: "rooms_available", type: "number" },
                        { label: "Landlord WhatsApp", key: "landlord_whatsapp", type: "text" },
                        { label: "Image URL", key: "image_url", type: "text" },
                      ].map(({ label, key, type }) => (
                        <div key={key}>
                          <label className="block text-slate-400 text-xs mb-1">{label}</label>
                          <input
                            type={type}
                            value={(editingAccom as Record<string, unknown>)[key] as string ?? ""}
                            onChange={(e) => setEditingAccom({ ...editingAccom, [key]: type === "number" ? Number(e.target.value) : e.target.value })}
                            className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-cyan-400/60"
                          />
                        </div>
                      ))}
                      <div>
                        <label className="block text-slate-400 text-xs mb-1">Amenities (comma-separated)</label>
                        <input
                          type="text"
                          value={Array.isArray(editingAccom.amenities) ? editingAccom.amenities.join(", ") : editingAccom.amenities ?? ""}
                          onChange={(e) => setEditingAccom({ ...editingAccom, amenities: e.target.value as unknown as string[] })}
                          className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-cyan-400/60"
                          placeholder="Water, Electricity, Wifi, Security"
                        />
                      </div>
                      <div className="flex items-center gap-3 pt-4">
                        <label className="text-slate-400 text-xs">Available</label>
                        <button
                          onClick={() => setEditingAccom({ ...editingAccom, is_available: !editingAccom.is_available })}
                          className={`w-10 h-5 rounded-full transition-colors ${editingAccom.is_available ? "bg-cyan-500" : "bg-slate-600"}`}
                        >
                          <span className={`block w-4 h-4 bg-white rounded-full mx-0.5 transition-transform ${editingAccom.is_available ? "translate-x-5" : ""}`} />
                        </button>
                      </div>
                    </div>
                    <div>
                      <label className="block text-slate-400 text-xs mb-1">Description</label>
                      <textarea
                        value={editingAccom.description ?? ""}
                        onChange={(e) => setEditingAccom({ ...editingAccom, description: e.target.value })}
                        rows={3}
                        className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-cyan-400/60"
                      />
                    </div>
                    <div className="flex gap-3">
                      <button onClick={saveAccom} disabled={saving} className="bg-cyan-500 hover:bg-cyan-400 text-slate-900 font-semibold text-sm px-5 py-2 rounded-xl transition-colors flex items-center gap-2">
                        <Check size={14} /> {saving ? "Saving..." : "Save"}
                      </button>
                      <button onClick={() => setEditingAccom(null)} className="bg-slate-700 hover:bg-slate-600 text-white text-sm px-5 py-2 rounded-xl transition-colors flex items-center gap-2">
                        <X size={14} /> Cancel
                      </button>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {accommodations.map((a) => (
                    <div key={a.id} className="bg-slate-900/60 border border-slate-700/50 rounded-2xl p-5">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <h3 className="font-semibold text-white">{a.name}</h3>
                          <p className="text-slate-400 text-xs">{a.location} • {a.type}</p>
                        </div>
                        <span className={`text-xs px-2 py-1 rounded-full font-medium ${a.is_available ? "bg-cyan-400/10 text-cyan-400" : "bg-slate-700 text-slate-400"}`}>
                          {a.is_available ? "Available" : "Unavailable"}
                        </span>
                      </div>
                      <p className="text-cyan-400 text-sm font-semibold mb-1">₦{a.min_price.toLocaleString()} – ₦{a.max_price.toLocaleString()}</p>
                      <p className="text-slate-500 text-xs mb-3">{a.rooms_available} room(s) • {a.amenities?.join(", ")}</p>
                      <div className="flex gap-2">
                        <button onClick={() => setEditingAccom(a)} className="flex items-center gap-1.5 text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-1.5 rounded-lg transition-colors">
                          <Pencil size={12} /> Edit
                        </button>
                        <button onClick={() => deleteAccom(a.id)} className="flex items-center gap-1.5 text-xs bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 px-3 py-1.5 rounded-lg transition-colors">
                          <Trash2 size={12} /> Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ===== FACULTIES ===== */}
            {tab === "faculties" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold">Faculties</h2>
                  <button
                    onClick={() => setEditingFaculty({ color_class: "text-cyan-400", border_class: "border-cyan-400/20", bg_class: "bg-cyan-400/5" })}
                    className="flex items-center gap-2 bg-cyan-500 hover:bg-cyan-400 text-slate-900 font-semibold text-sm px-4 py-2 rounded-xl transition-colors"
                  >
                    <Plus size={15} /> Add Faculty
                  </button>
                </div>

                {editingFaculty && (
                  <div className="bg-slate-900/80 border border-cyan-400/20 rounded-2xl p-6 space-y-4">
                    <h3 className="font-semibold text-cyan-400">{editingFaculty.id ? "Edit" : "New"} Faculty</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {[
                        { label: "Faculty Name", key: "name" },
                        { label: "Color Class (e.g. text-cyan-400)", key: "color_class" },
                        { label: "Border Class (e.g. border-cyan-400/20)", key: "border_class" },
                        { label: "BG Class (e.g. bg-cyan-400/5)", key: "bg_class" },
                      ].map(({ label, key }) => (
                        <div key={key}>
                          <label className="block text-slate-400 text-xs mb-1">{label}</label>
                          <input
                            type="text"
                            value={(editingFaculty as Record<string, unknown>)[key] as string ?? ""}
                            onChange={(e) => setEditingFaculty({ ...editingFaculty, [key]: e.target.value })}
                            className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-cyan-400/60"
                          />
                        </div>
                      ))}
                    </div>
                    <div className="flex gap-3">
                      <button onClick={saveFaculty} disabled={saving} className="bg-cyan-500 hover:bg-cyan-400 text-slate-900 font-semibold text-sm px-5 py-2 rounded-xl flex items-center gap-2">
                        <Check size={14} /> {saving ? "Saving..." : "Save"}
                      </button>
                      <button onClick={() => setEditingFaculty(null)} className="bg-slate-700 hover:bg-slate-600 text-white text-sm px-5 py-2 rounded-xl flex items-center gap-2">
                        <X size={14} /> Cancel
                      </button>
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  {faculties.map((f) => (
                    <div key={f.id} className="bg-slate-900/60 border border-slate-700/50 rounded-xl px-5 py-3 flex items-center justify-between">
                      <span className={`font-medium text-sm ${f.color_class}`}>{f.name}</span>
                      <div className="flex gap-2">
                        <button onClick={() => setEditingFaculty(f)} className="flex items-center gap-1.5 text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-1.5 rounded-lg transition-colors">
                          <Pencil size={12} /> Edit
                        </button>
                        <button onClick={() => deleteFaculty(f.id)} className="flex items-center gap-1.5 text-xs bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 px-3 py-1.5 rounded-lg transition-colors">
                          <Trash2 size={12} /> Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ===== DEPARTMENTS ===== */}
            {tab === "departments" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold">Departments</h2>
                  <button
                    onClick={() => setEditingDept({ jamb_cutoff: 160, post_utme: 40, duration: "4 years" })}
                    className="flex items-center gap-2 bg-cyan-500 hover:bg-cyan-400 text-slate-900 font-semibold text-sm px-4 py-2 rounded-xl transition-colors"
                  >
                    <Plus size={15} /> Add Department
                  </button>
                </div>

                {editingDept && (
                  <div className="bg-slate-900/80 border border-cyan-400/20 rounded-2xl p-6 space-y-4">
                    <h3 className="font-semibold text-cyan-400">{editingDept.id ? "Edit" : "New"} Department</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-slate-400 text-xs mb-1">Faculty</label>
                        <select
                          value={editingDept.faculty_id ?? ""}
                          onChange={(e) => setEditingDept({ ...editingDept, faculty_id: e.target.value })}
                          className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-cyan-400/60"
                        >
                          <option value="">Select Faculty</option>
                          {faculties.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
                        </select>
                      </div>
                      {[
                        { label: "Department Name", key: "name", type: "text" },
                        { label: "JAMB Cut-off", key: "jamb_cutoff", type: "number" },
                        { label: "Post-UTME Score", key: "post_utme", type: "number" },
                        { label: "Duration (e.g. 4 years)", key: "duration", type: "text" },
                        { label: "Career Paths", key: "careers", type: "text" },
                      ].map(({ label, key, type }) => (
                        <div key={key}>
                          <label className="block text-slate-400 text-xs mb-1">{label}</label>
                          <input
                            type={type}
                            value={(editingDept as Record<string, unknown>)[key] as string ?? ""}
                            onChange={(e) => setEditingDept({ ...editingDept, [key]: type === "number" ? Number(e.target.value) : e.target.value })}
                            className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-cyan-400/60"
                          />
                        </div>
                      ))}
                    </div>
                    <div>
                      <label className="block text-slate-400 text-xs mb-1">Description</label>
                      <textarea
                        value={editingDept.description ?? ""}
                        onChange={(e) => setEditingDept({ ...editingDept, description: e.target.value })}
                        rows={2}
                        className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-cyan-400/60"
                      />
                    </div>
                    <div className="flex gap-3">
                      <button onClick={saveDept} disabled={saving} className="bg-cyan-500 hover:bg-cyan-400 text-slate-900 font-semibold text-sm px-5 py-2 rounded-xl flex items-center gap-2">
                        <Check size={14} /> {saving ? "Saving..." : "Save"}
                      </button>
                      <button onClick={() => setEditingDept(null)} className="bg-slate-700 hover:bg-slate-600 text-white text-sm px-5 py-2 rounded-xl flex items-center gap-2">
                        <X size={14} /> Cancel
                      </button>
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  {departments.map((d) => {
                    const faculty = faculties.find(f => f.id === d.faculty_id)
                    return (
                      <div key={d.id} className="bg-slate-900/60 border border-slate-700/50 rounded-xl px-5 py-3 flex items-center justify-between">
                        <div>
                          <p className="font-medium text-sm text-white">{d.name}</p>
                          <p className="text-slate-500 text-xs">{faculty?.name} • JAMB: {d.jamb_cutoff} • {d.duration}</p>
                        </div>
                        <div className="flex gap-2">
                          <button onClick={() => setEditingDept(d)} className="flex items-center gap-1.5 text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-1.5 rounded-lg transition-colors">
                            <Pencil size={12} /> Edit
                          </button>
                          <button onClick={() => deleteDept(d.id)} className="flex items-center gap-1.5 text-xs bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 px-3 py-1.5 rounded-lg transition-colors">
                            <Trash2 size={12} /> Delete
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* ===== AI PROMPTS ===== */}
            {tab === "ai_prompts" && (
              <div className="space-y-4">
                <h2 className="text-lg font-bold">AI System Prompts</h2>
                <p className="text-slate-400 text-sm">Control what TobixAI knows and how it behaves. Changes take effect immediately.</p>

                {editingPrompt ? (
                  <div className="bg-slate-900/80 border border-cyan-400/20 rounded-2xl p-6 space-y-4">
                    <h3 className="font-semibold text-cyan-400">Editing: {editingPrompt.name}</h3>
                    <p className="text-slate-500 text-xs">{editingPrompt.description}</p>
                    <textarea
                      value={editingPrompt.prompt ?? ""}
                      onChange={(e) => setEditingPrompt({ ...editingPrompt, prompt: e.target.value })}
                      rows={14}
                      className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl px-4 py-3 text-sm font-mono focus:outline-none focus:border-cyan-400/60"
                    />
                    <div className="flex gap-3">
                      <button onClick={savePrompt} disabled={saving} className="bg-cyan-500 hover:bg-cyan-400 text-slate-900 font-semibold text-sm px-5 py-2 rounded-xl flex items-center gap-2">
                        <Check size={14} /> {saving ? "Saving..." : "Save Prompt"}
                      </button>
                      <button onClick={() => setEditingPrompt(null)} className="bg-slate-700 hover:bg-slate-600 text-white text-sm px-5 py-2 rounded-xl flex items-center gap-2">
                        <X size={14} /> Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {aiPrompts.map((p) => (
                      <div key={p.id} className="bg-slate-900/60 border border-slate-700/50 rounded-2xl p-5">
                        <div className="flex items-center justify-between mb-2">
                          <div>
                            <h3 className="font-semibold text-white capitalize">{p.name.replace(/_/g, " ")}</h3>
                            <p className="text-slate-500 text-xs">{p.description}</p>
                          </div>
                          <button onClick={() => setEditingPrompt(p)} className="flex items-center gap-1.5 text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-1.5 rounded-lg transition-colors">
                            <Pencil size={12} /> Edit Prompt
                          </button>
                        </div>
                        <pre className="text-slate-400 text-xs font-mono bg-slate-800/50 rounded-xl p-4 overflow-auto max-h-32 whitespace-pre-wrap">{p.prompt.slice(0, 300)}...</pre>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ===== AGREEMENT CODES ===== */}
            {tab === "agreements" && (
              <div className="space-y-4">
                <h2 className="text-lg font-bold">Agreement Codes</h2>
                <p className="text-slate-400 text-sm">These are generated when students negotiate with TobixAI. Verify codes after landlord confirms payment.</p>
                <div className="space-y-3">
                  {agreements.map((a) => (
                    <div key={a.id} className={`border rounded-2xl p-5 ${a.is_verified ? "bg-slate-900/40 border-slate-700/30" : "bg-slate-900/80 border-cyan-400/20"}`}>
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-mono font-bold text-cyan-400 text-lg">{a.code}</span>
                            {a.is_verified && <span className="text-xs bg-cyan-400/10 text-cyan-400 px-2 py-0.5 rounded-full">Verified</span>}
                          </div>
                          <p className="text-white text-sm font-medium">{a.accommodation_name}</p>
                          <p className="text-slate-400 text-xs">Agreed: ₦{a.agreed_price?.toLocaleString()}</p>
                          {a.student_name && <p className="text-slate-400 text-xs">Student: {a.student_name}</p>}
                          {a.student_contact && <p className="text-slate-400 text-xs">Contact: {a.student_contact}</p>}
                          <p className="text-slate-600 text-xs mt-1">{new Date(a.created_at).toLocaleDateString("en-NG", { dateStyle: "medium" })}</p>
                        </div>
                        {!a.is_verified && (
                          <button
                            onClick={() => verifyAgreement(a.id)}
                            className="flex items-center gap-1.5 text-xs bg-cyan-500 hover:bg-cyan-400 text-slate-900 font-semibold px-3 py-1.5 rounded-lg transition-colors"
                          >
                            <ShieldCheck size={12} /> Verify
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                  {agreements.length === 0 && (
                    <p className="text-slate-500 text-sm text-center py-8">No agreement codes yet. They appear when students negotiate via TobixAI.</p>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
