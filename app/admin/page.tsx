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
  ShieldCheck,
  Newspaper,
  MonitorPlay,
  History,
  Eye,
  EyeOff,
  Star,
} from "lucide-react"

type Tab = "accommodations" | "blog" | "courses" | "faculties" | "departments" | "ai_prompts" | "agreements" | "chat_history"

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
  ai_rules: string | null
}

interface BlogPost {
  id: string
  title: string
  slug: string
  excerpt: string
  content: string
  cover_image_url: string
  tags: string[]
  published: boolean
  views: number
  created_at: string
}

interface Course {
  id: string
  title: string
  slug: string
  description: string
  price: number
  duration: string
  level: string
  category: string
  cover_image_url: string
  whatsapp_link: string
  is_published: boolean
  is_featured: boolean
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

interface ChatHistory {
  id: string
  session_id: string
  accommodation_id: string
  accommodation_name: string
  messages: unknown[]
  created_at: string
  updated_at: string
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-slate-400 text-xs mb-1">{label}</label>
      {children}
    </div>
  )
}

const inputCls = "w-full bg-slate-800 border border-slate-700 text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-cyan-400/60"
const textareaCls = "w-full bg-slate-800 border border-slate-700 text-white rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-cyan-400/60 resize-none"

export default function AdminPage() {
  const supabase = createClient()
  const router = useRouter()
  const [tab, setTab] = useState<Tab>("accommodations")
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState("")

  // Data
  const [accommodations, setAccommodations] = useState<Accommodation[]>([])
  const [blogPosts, setBlogPosts] = useState<BlogPost[]>([])
  const [courses, setCourses] = useState<Course[]>([])
  const [faculties, setFaculties] = useState<Faculty[]>([])
  const [departments, setDepartments] = useState<Department[]>([])
  const [aiPrompts, setAiPrompts] = useState<AiPrompt[]>([])
  const [agreements, setAgreements] = useState<AgreementCode[]>([])
  const [chatHistories, setChatHistories] = useState<ChatHistory[]>([])
  const [expandedChat, setExpandedChat] = useState<string | null>(null)

  // Editing states
  const [editingAccom, setEditingAccom] = useState<Partial<Accommodation> | null>(null)
  const [editingBlog, setEditingBlog] = useState<Partial<BlogPost> | null>(null)
  const [editingCourse, setEditingCourse] = useState<Partial<Course> | null>(null)
  const [editingFaculty, setEditingFaculty] = useState<Partial<Faculty> | null>(null)
  const [editingDept, setEditingDept] = useState<Partial<Department> | null>(null)
  const [editingPrompt, setEditingPrompt] = useState<Partial<AiPrompt> | null>(null)

  useEffect(() => {
    fetchAll()
  }, [])

  async function fetchAll() {
    setLoading(true)
    const [accoms, posts, courseData, facs, depts, prompts, codes, chats] = await Promise.all([
      supabase.from("accommodations").select("*").order("created_at", { ascending: false }),
      supabase.from("blog_posts").select("*").order("created_at", { ascending: false }),
      supabase.from("courses").select("*").order("created_at", { ascending: false }),
      supabase.from("faculties").select("*").order("name"),
      supabase.from("departments").select("*").order("name"),
      supabase.from("ai_prompts").select("*"),
      supabase.from("agreement_codes").select("*").order("created_at", { ascending: false }),
      supabase.from("chat_histories").select("*").order("updated_at", { ascending: false }),
    ])
    setAccommodations(accoms.data || [])
    setBlogPosts(posts.data || [])
    setCourses(courseData.data || [])
    setFaculties(facs.data || [])
    setDepartments(depts.data || [])
    setAiPrompts(prompts.data || [])
    setAgreements(codes.data || [])
    setChatHistories(chats.data || [])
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
    const amenities =
      typeof editingAccom.amenities === "string"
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

  // --- BLOG ---
  async function saveBlog() {
    if (!editingBlog) return
    setSaving(true)
    const tags =
      typeof editingBlog.tags === "string"
        ? (editingBlog.tags as unknown as string).split(",").map((s) => s.trim()).filter(Boolean)
        : editingBlog.tags
    const slug = editingBlog.slug || editingBlog.title?.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "") || ""
    const payload = { ...editingBlog, tags, slug, updated_at: new Date().toISOString() }
    if (editingBlog.id) {
      await supabase.from("blog_posts").update(payload).eq("id", editingBlog.id)
    } else {
      await supabase.from("blog_posts").insert(payload)
    }
    setEditingBlog(null)
    await fetchAll()
    flash("Blog post saved!")
    setSaving(false)
  }

  async function deleteBlog(id: string) {
    if (!confirm("Delete this blog post?")) return
    await supabase.from("blog_posts").delete().eq("id", id)
    await fetchAll()
    flash("Deleted.")
  }

  async function togglePublishBlog(post: BlogPost) {
    await supabase.from("blog_posts").update({ published: !post.published }).eq("id", post.id)
    await fetchAll()
    flash(post.published ? "Post unpublished." : "Post published!")
  }

  // --- COURSES ---
  async function saveCourse() {
    if (!editingCourse) return
    setSaving(true)
    const slug = editingCourse.slug || editingCourse.title?.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "") || ""
    const payload = { ...editingCourse, slug, updated_at: new Date().toISOString() }
    if (editingCourse.id) {
      await supabase.from("courses").update(payload).eq("id", editingCourse.id)
    } else {
      await supabase.from("courses").insert(payload)
    }
    setEditingCourse(null)
    await fetchAll()
    flash("Course saved!")
    setSaving(false)
  }

  async function deleteCourse(id: string) {
    if (!confirm("Delete this course?")) return
    await supabase.from("courses").delete().eq("id", id)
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
    if (!confirm("Delete this faculty?")) return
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
    await supabase
      .from("ai_prompts")
      .update({ prompt: editingPrompt.prompt, updated_at: new Date().toISOString() })
      .eq("id", editingPrompt.id)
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
    { id: "accommodations", label: "Accommodations", icon: <Building2 size={14} />, count: accommodations.length },
    { id: "blog", label: "Blog", icon: <Newspaper size={14} />, count: blogPosts.length },
    { id: "courses", label: "Courses", icon: <MonitorPlay size={14} />, count: courses.length },
    { id: "faculties", label: "Faculties", icon: <Home size={14} />, count: faculties.length },
    { id: "departments", label: "Departments", icon: <GraduationCap size={14} />, count: departments.length },
    { id: "ai_prompts", label: "AI Prompts", icon: <Bot size={14} />, count: aiPrompts.length },
    { id: "agreements", label: "Agreements", icon: <ShieldCheck size={14} />, count: agreements.filter((a) => !a.is_verified).length },
    { id: "chat_history", label: "Chat History", icon: <History size={14} />, count: chatHistories.length },
  ]

  const SaveCancel = ({ onSave, onCancel }: { onSave: () => void; onCancel: () => void }) => (
    <div className="flex gap-3 pt-2">
      <button onClick={onSave} disabled={saving} className="flex items-center gap-2 bg-cyan-500 hover:bg-cyan-400 text-slate-900 font-semibold text-sm px-5 py-2 rounded-xl transition-colors">
        <Check size={14} /> {saving ? "Saving..." : "Save"}
      </button>
      <button onClick={onCancel} className="flex items-center gap-2 bg-slate-700 hover:bg-slate-600 text-white text-sm px-5 py-2 rounded-xl transition-colors">
        <X size={14} /> Cancel
      </button>
    </div>
  )

  return (
    <div className="min-h-screen bg-[#080d17] text-white">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/60 sticky top-0 z-50 backdrop-blur-sm">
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
              <p className="font-bold text-sm text-white">Tobix Tech Admin</p>
              <p className="text-slate-500 text-xs">Dashboard — Ikeh Dominion</p>
            </div>
          </div>
          <button onClick={signOut} className="flex items-center gap-2 text-slate-400 hover:text-rose-400 text-sm transition-colors">
            <LogOut size={15} /> Sign Out
          </button>
        </div>
      </header>

      {msg && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-cyan-500 text-slate-900 font-semibold text-sm px-5 py-2.5 rounded-full shadow-lg animate-in fade-in">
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
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium transition-colors ${
                tab === t.id ? "bg-cyan-500 text-slate-900" : "bg-slate-800/60 text-slate-300 hover:bg-slate-700/60"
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
          <div className="flex items-center gap-3 text-slate-400 text-sm py-20 justify-center">
            <div className="w-5 h-5 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
            Loading...
          </div>
        ) : (
          <>
            {/* ===== ACCOMMODATIONS ===== */}
            {tab === "accommodations" && (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-bold">Accommodations</h2>
                    <p className="text-slate-500 text-xs mt-0.5">Each listing has its own AI rules that TobixAI uses when students negotiate.</p>
                  </div>
                  <button
                    onClick={() => setEditingAccom({ is_available: true, amenities: [], rooms_available: 1, min_price: 10000, max_price: 30000, ai_rules: "" })}
                    className="flex items-center gap-2 bg-cyan-500 hover:bg-cyan-400 text-slate-900 font-semibold text-sm px-4 py-2 rounded-xl transition-colors"
                  >
                    <Plus size={15} /> Add Listing
                  </button>
                </div>

                {editingAccom && (
                  <div className="bg-slate-900/80 border border-cyan-400/20 rounded-2xl p-6 space-y-5">
                    <h3 className="font-semibold text-cyan-400 text-base">{editingAccom.id ? "Edit" : "New"} Accommodation</h3>

                    {/* Basic info */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <Field label="Name">
                        <input type="text" value={editingAccom.name ?? ""} onChange={(e) => setEditingAccom({ ...editingAccom, name: e.target.value })} className={inputCls} placeholder="e.g. Peace Hostel" />
                      </Field>
                      <Field label="Location">
                        <input type="text" value={editingAccom.location ?? ""} onChange={(e) => setEditingAccom({ ...editingAccom, location: e.target.value })} className={inputCls} placeholder="e.g. Off-campus, Oye-Ekiti" />
                      </Field>
                      <Field label="Type">
                        <input type="text" value={editingAccom.type ?? ""} onChange={(e) => setEditingAccom({ ...editingAccom, type: e.target.value })} className={inputCls} placeholder="e.g. Self-contain, Room & Parlour" />
                      </Field>
                      <Field label="Rooms Available">
                        <input type="number" value={editingAccom.rooms_available ?? 1} onChange={(e) => setEditingAccom({ ...editingAccom, rooms_available: Number(e.target.value) })} className={inputCls} />
                      </Field>
                      <Field label="Min Price (₦) — AI will never go below this">
                        <input type="number" value={editingAccom.min_price ?? 0} onChange={(e) => setEditingAccom({ ...editingAccom, min_price: Number(e.target.value) })} className={inputCls} />
                      </Field>
                      <Field label="Max Price (₦) — Starting listed price">
                        <input type="number" value={editingAccom.max_price ?? 0} onChange={(e) => setEditingAccom({ ...editingAccom, max_price: Number(e.target.value) })} className={inputCls} />
                      </Field>
                      <Field label="Landlord WhatsApp">
                        <input type="text" value={editingAccom.landlord_whatsapp ?? ""} onChange={(e) => setEditingAccom({ ...editingAccom, landlord_whatsapp: e.target.value })} className={inputCls} placeholder="+2348012345678" />
                      </Field>
                      <Field label="Image URL">
                        <input type="text" value={editingAccom.image_url ?? ""} onChange={(e) => setEditingAccom({ ...editingAccom, image_url: e.target.value })} className={inputCls} placeholder="https://..." />
                      </Field>
                      <Field label="Amenities (comma-separated)">
                        <input
                          type="text"
                          value={Array.isArray(editingAccom.amenities) ? editingAccom.amenities.join(", ") : (editingAccom.amenities ?? "")}
                          onChange={(e) => setEditingAccom({ ...editingAccom, amenities: e.target.value as unknown as string[] })}
                          className={inputCls}
                          placeholder="Water, Electricity, Wifi, Security"
                        />
                      </Field>
                      <Field label="Available">
                        <div className="flex items-center gap-3 h-9">
                          <button
                            onClick={() => setEditingAccom({ ...editingAccom, is_available: !editingAccom.is_available })}
                            className={`w-10 h-5 rounded-full transition-colors relative ${editingAccom.is_available ? "bg-cyan-500" : "bg-slate-600"}`}
                          >
                            <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full transition-all ${editingAccom.is_available ? "left-5" : "left-0.5"}`} />
                          </button>
                          <span className="text-sm text-slate-300">{editingAccom.is_available ? "Available" : "Unavailable"}</span>
                        </div>
                      </Field>
                    </div>

                    <Field label="Description">
                      <textarea value={editingAccom.description ?? ""} onChange={(e) => setEditingAccom({ ...editingAccom, description: e.target.value })} rows={3} className={textareaCls} placeholder="Describe the apartment..." />
                    </Field>

                    {/* AI Settings for this listing */}
                    <div className="border border-cyan-400/20 rounded-xl p-4 bg-cyan-400/3 space-y-3">
                      <div className="flex items-center gap-2 mb-1">
                        <Bot size={15} className="text-cyan-400" />
                        <h4 className="text-cyan-400 font-semibold text-sm">TobixAI Rules for This Listing</h4>
                      </div>
                      <p className="text-slate-400 text-xs leading-relaxed">
                        Write specific instructions for TobixAI when students negotiate <strong>this apartment</strong>. 
                        Examples: max discount %, payment terms, special offers, what to say if asked about utilities, etc.
                        The AI already knows the min/max prices above — these rules add more context.
                      </p>
                      <textarea
                        value={editingAccom.ai_rules ?? ""}
                        onChange={(e) => setEditingAccom({ ...editingAccom, ai_rules: e.target.value })}
                        rows={6}
                        className={`${textareaCls} font-mono text-xs`}
                        placeholder={`Example rules:
- Maximum discount allowed: 10% off the listed price
- Full year payment upfront gets the best deal
- If student mentions FUOYE student ID, offer 5% extra discount
- Utilities (water + light) are included in the price
- Move-in date is flexible, but minimum 6-month lease
- If asked about security, mention 24hr security guard on-site`}
                      />
                    </div>

                    <SaveCancel onSave={saveAccom} onCancel={() => setEditingAccom(null)} />
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {accommodations.map((a) => (
                    <div key={a.id} className="bg-slate-900/60 border border-slate-700/50 rounded-2xl p-5">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <h3 className="font-semibold text-white">{a.name}</h3>
                          <p className="text-slate-400 text-xs">{a.location} · {a.type}</p>
                        </div>
                        <span className={`text-xs px-2 py-1 rounded-full font-medium ${a.is_available ? "bg-cyan-400/10 text-cyan-400" : "bg-slate-700 text-slate-400"}`}>
                          {a.is_available ? "Available" : "Unavailable"}
                        </span>
                      </div>
                      <p className="text-cyan-400 text-sm font-semibold mb-1">₦{a.min_price.toLocaleString()} – ₦{a.max_price.toLocaleString()}</p>
                      <p className="text-slate-500 text-xs mb-2">{a.rooms_available} room(s) · {a.amenities?.join(", ")}</p>
                      {a.ai_rules && (
                        <div className="flex items-center gap-1.5 text-xs text-cyan-400/70 mb-3">
                          <Bot size={11} />
                          <span>AI rules configured</span>
                        </div>
                      )}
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

            {/* ===== BLOG ===== */}
            {tab === "blog" && (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-bold">Blog Posts</h2>
                    <p className="text-slate-500 text-xs mt-0.5">Manage all blog articles. Published posts appear on the public blog page.</p>
                  </div>
                  <button
                    onClick={() => setEditingBlog({ published: false, tags: [] })}
                    className="flex items-center gap-2 bg-cyan-500 hover:bg-cyan-400 text-slate-900 font-semibold text-sm px-4 py-2 rounded-xl transition-colors"
                  >
                    <Plus size={15} /> New Post
                  </button>
                </div>

                {editingBlog && (
                  <div className="bg-slate-900/80 border border-cyan-400/20 rounded-2xl p-6 space-y-4">
                    <h3 className="font-semibold text-cyan-400">{editingBlog.id ? "Edit" : "New"} Blog Post</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <Field label="Title">
                        <input type="text" value={editingBlog.title ?? ""} onChange={(e) => setEditingBlog({ ...editingBlog, title: e.target.value })} className={inputCls} placeholder="Post title..." />
                      </Field>
                      <Field label="Slug (auto-generated if empty)">
                        <input type="text" value={editingBlog.slug ?? ""} onChange={(e) => setEditingBlog({ ...editingBlog, slug: e.target.value })} className={inputCls} placeholder="post-url-slug" />
                      </Field>
                      <Field label="Cover Image URL">
                        <input type="text" value={editingBlog.cover_image_url ?? ""} onChange={(e) => setEditingBlog({ ...editingBlog, cover_image_url: e.target.value })} className={inputCls} placeholder="https://..." />
                      </Field>
                      <Field label="Tags (comma-separated)">
                        <input
                          type="text"
                          value={Array.isArray(editingBlog.tags) ? editingBlog.tags.join(", ") : (editingBlog.tags ?? "")}
                          onChange={(e) => setEditingBlog({ ...editingBlog, tags: e.target.value as unknown as string[] })}
                          className={inputCls}
                          placeholder="fuoye, web development, student life"
                        />
                      </Field>
                    </div>
                    <Field label="Excerpt (short summary shown on blog list)">
                      <textarea value={editingBlog.excerpt ?? ""} onChange={(e) => setEditingBlog({ ...editingBlog, excerpt: e.target.value })} rows={2} className={textareaCls} placeholder="A short summary of the post..." />
                    </Field>
                    <Field label="Content (full article — supports markdown-style writing)">
                      <textarea value={editingBlog.content ?? ""} onChange={(e) => setEditingBlog({ ...editingBlog, content: e.target.value })} rows={12} className={`${textareaCls} font-mono text-xs`} placeholder="Write the full blog post here..." />
                    </Field>
                    <div className="flex items-center gap-3">
                      <label className="text-slate-400 text-xs">Publish immediately</label>
                      <button
                        onClick={() => setEditingBlog({ ...editingBlog, published: !editingBlog.published })}
                        className={`w-10 h-5 rounded-full transition-colors relative ${editingBlog.published ? "bg-cyan-500" : "bg-slate-600"}`}
                      >
                        <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full transition-all ${editingBlog.published ? "left-5" : "left-0.5"}`} />
                      </button>
                    </div>
                    <SaveCancel onSave={saveBlog} onCancel={() => setEditingBlog(null)} />
                  </div>
                )}

                <div className="space-y-3">
                  {blogPosts.map((p) => (
                    <div key={p.id} className="bg-slate-900/60 border border-slate-700/50 rounded-2xl p-5 flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${p.published ? "bg-cyan-400/10 text-cyan-400" : "bg-slate-700 text-slate-400"}`}>
                            {p.published ? "Published" : "Draft"}
                          </span>
                          <span className="text-slate-600 text-xs">{p.views} views</span>
                        </div>
                        <h3 className="font-semibold text-white text-sm">{p.title}</h3>
                        <p className="text-slate-400 text-xs mt-1 line-clamp-1">{p.excerpt}</p>
                        <div className="flex flex-wrap gap-1 mt-2">
                          {p.tags?.map((tag) => (
                            <span key={tag} className="text-xs bg-slate-800 text-slate-400 px-2 py-0.5 rounded-full">{tag}</span>
                          ))}
                        </div>
                      </div>
                      <div className="flex gap-2 shrink-0">
                        <button onClick={() => togglePublishBlog(p)} className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg transition-colors ${p.published ? "bg-slate-800 hover:bg-slate-700 text-slate-300" : "bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400"}`}>
                          {p.published ? <EyeOff size={12} /> : <Eye size={12} />}
                          {p.published ? "Unpublish" : "Publish"}
                        </button>
                        <button onClick={() => setEditingBlog(p)} className="flex items-center gap-1.5 text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-1.5 rounded-lg transition-colors">
                          <Pencil size={12} /> Edit
                        </button>
                        <button onClick={() => deleteBlog(p.id)} className="flex items-center gap-1.5 text-xs bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 px-3 py-1.5 rounded-lg transition-colors">
                          <Trash2 size={12} /> Delete
                        </button>
                      </div>
                    </div>
                  ))}
                  {blogPosts.length === 0 && <p className="text-slate-500 text-sm text-center py-8">No blog posts yet. Click &quot;New Post&quot; to create one.</p>}
                </div>
              </div>
            )}

            {/* ===== COURSES ===== */}
            {tab === "courses" && (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-bold">Courses</h2>
                    <p className="text-slate-500 text-xs mt-0.5">Manage Tobix Tech courses. Published courses appear on the courses page.</p>
                  </div>
                  <button
                    onClick={() => setEditingCourse({ is_published: false, is_featured: false, price: 0, level: "Beginner" })}
                    className="flex items-center gap-2 bg-cyan-500 hover:bg-cyan-400 text-slate-900 font-semibold text-sm px-4 py-2 rounded-xl transition-colors"
                  >
                    <Plus size={15} /> Add Course
                  </button>
                </div>

                {editingCourse && (
                  <div className="bg-slate-900/80 border border-cyan-400/20 rounded-2xl p-6 space-y-4">
                    <h3 className="font-semibold text-cyan-400">{editingCourse.id ? "Edit" : "New"} Course</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <Field label="Title">
                        <input type="text" value={editingCourse.title ?? ""} onChange={(e) => setEditingCourse({ ...editingCourse, title: e.target.value })} className={inputCls} placeholder="Course title..." />
                      </Field>
                      <Field label="Slug (auto-generated if empty)">
                        <input type="text" value={editingCourse.slug ?? ""} onChange={(e) => setEditingCourse({ ...editingCourse, slug: e.target.value })} className={inputCls} placeholder="course-url-slug" />
                      </Field>
                      <Field label="Price (₦) — 0 = Free">
                        <input type="number" value={editingCourse.price ?? 0} onChange={(e) => setEditingCourse({ ...editingCourse, price: Number(e.target.value) })} className={inputCls} />
                      </Field>
                      <Field label="Duration">
                        <input type="text" value={editingCourse.duration ?? ""} onChange={(e) => setEditingCourse({ ...editingCourse, duration: e.target.value })} className={inputCls} placeholder="e.g. 4 weeks" />
                      </Field>
                      <Field label="Level">
                        <select value={editingCourse.level ?? "Beginner"} onChange={(e) => setEditingCourse({ ...editingCourse, level: e.target.value })} className={inputCls}>
                          <option>Beginner</option>
                          <option>Intermediate</option>
                          <option>Advanced</option>
                        </select>
                      </Field>
                      <Field label="Category">
                        <input type="text" value={editingCourse.category ?? ""} onChange={(e) => setEditingCourse({ ...editingCourse, category: e.target.value })} className={inputCls} placeholder="e.g. Web Development, Digital Marketing" />
                      </Field>
                      <Field label="Cover Image URL">
                        <input type="text" value={editingCourse.cover_image_url ?? ""} onChange={(e) => setEditingCourse({ ...editingCourse, cover_image_url: e.target.value })} className={inputCls} placeholder="https://..." />
                      </Field>
                      <Field label="WhatsApp Enroll Link">
                        <input type="text" value={editingCourse.whatsapp_link ?? ""} onChange={(e) => setEditingCourse({ ...editingCourse, whatsapp_link: e.target.value })} className={inputCls} placeholder="https://wa.me/234..." />
                      </Field>
                    </div>
                    <Field label="Description">
                      <textarea value={editingCourse.description ?? ""} onChange={(e) => setEditingCourse({ ...editingCourse, description: e.target.value })} rows={3} className={textareaCls} placeholder="What will students learn?" />
                    </Field>
                    <div className="flex items-center gap-6">
                      <div className="flex items-center gap-3">
                        <label className="text-slate-400 text-xs">Published</label>
                        <button onClick={() => setEditingCourse({ ...editingCourse, is_published: !editingCourse.is_published })} className={`w-10 h-5 rounded-full transition-colors relative ${editingCourse.is_published ? "bg-cyan-500" : "bg-slate-600"}`}>
                          <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full transition-all ${editingCourse.is_published ? "left-5" : "left-0.5"}`} />
                        </button>
                      </div>
                      <div className="flex items-center gap-3">
                        <label className="text-slate-400 text-xs">Featured</label>
                        <button onClick={() => setEditingCourse({ ...editingCourse, is_featured: !editingCourse.is_featured })} className={`w-10 h-5 rounded-full transition-colors relative ${editingCourse.is_featured ? "bg-cyan-500" : "bg-slate-600"}`}>
                          <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full transition-all ${editingCourse.is_featured ? "left-5" : "left-0.5"}`} />
                        </button>
                      </div>
                    </div>
                    <SaveCancel onSave={saveCourse} onCancel={() => setEditingCourse(null)} />
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {courses.map((c) => (
                    <div key={c.id} className="bg-slate-900/60 border border-slate-700/50 rounded-2xl p-5">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1 flex-wrap">
                            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${c.is_published ? "bg-cyan-400/10 text-cyan-400" : "bg-slate-700 text-slate-400"}`}>
                              {c.is_published ? "Published" : "Draft"}
                            </span>
                            {c.is_featured && (
                              <span className="flex items-center gap-1 text-xs bg-yellow-500/10 text-yellow-400 px-2 py-0.5 rounded-full">
                                <Star size={10} /> Featured
                              </span>
                            )}
                          </div>
                          <h3 className="font-semibold text-white text-sm">{c.title}</h3>
                          <p className="text-slate-400 text-xs mt-0.5">{c.category} · {c.level} · {c.duration}</p>
                        </div>
                        <span className="text-cyan-400 font-bold text-sm ml-3 shrink-0">
                          {c.price === 0 ? "Free" : `₦${c.price.toLocaleString()}`}
                        </span>
                      </div>
                      <p className="text-slate-500 text-xs line-clamp-2 mb-3">{c.description}</p>
                      <div className="flex gap-2">
                        <button onClick={() => setEditingCourse(c)} className="flex items-center gap-1.5 text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-1.5 rounded-lg transition-colors">
                          <Pencil size={12} /> Edit
                        </button>
                        <button onClick={() => deleteCourse(c.id)} className="flex items-center gap-1.5 text-xs bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 px-3 py-1.5 rounded-lg transition-colors">
                          <Trash2 size={12} /> Delete
                        </button>
                      </div>
                    </div>
                  ))}
                  {courses.length === 0 && <p className="text-slate-500 text-sm col-span-2 text-center py-8">No courses yet. Click &quot;Add Course&quot; to create one.</p>}
                </div>
              </div>
            )}

            {/* ===== FACULTIES ===== */}
            {tab === "faculties" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold">Faculties</h2>
                  <button onClick={() => setEditingFaculty({ color_class: "text-cyan-400", border_class: "border-cyan-400/20", bg_class: "bg-cyan-400/5" })} className="flex items-center gap-2 bg-cyan-500 hover:bg-cyan-400 text-slate-900 font-semibold text-sm px-4 py-2 rounded-xl transition-colors">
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
                        <Field key={key} label={label}>
                          <input type="text" value={(editingFaculty as Record<string, unknown>)[key] as string ?? ""} onChange={(e) => setEditingFaculty({ ...editingFaculty, [key]: e.target.value })} className={inputCls} />
                        </Field>
                      ))}
                    </div>
                    <SaveCancel onSave={saveFaculty} onCancel={() => setEditingFaculty(null)} />
                  </div>
                )}
                <div className="space-y-2">
                  {faculties.map((f) => (
                    <div key={f.id} className="bg-slate-900/60 border border-slate-700/50 rounded-xl px-5 py-3 flex items-center justify-between">
                      <span className={`font-medium text-sm ${f.color_class}`}>{f.name}</span>
                      <div className="flex gap-2">
                        <button onClick={() => setEditingFaculty(f)} className="flex items-center gap-1.5 text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-1.5 rounded-lg transition-colors"><Pencil size={12} /> Edit</button>
                        <button onClick={() => deleteFaculty(f.id)} className="flex items-center gap-1.5 text-xs bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 px-3 py-1.5 rounded-lg transition-colors"><Trash2 size={12} /> Delete</button>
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
                  <button onClick={() => setEditingDept({ jamb_cutoff: 160, post_utme: 40, duration: "4 years" })} className="flex items-center gap-2 bg-cyan-500 hover:bg-cyan-400 text-slate-900 font-semibold text-sm px-4 py-2 rounded-xl transition-colors">
                    <Plus size={15} /> Add Department
                  </button>
                </div>
                {editingDept && (
                  <div className="bg-slate-900/80 border border-cyan-400/20 rounded-2xl p-6 space-y-4">
                    <h3 className="font-semibold text-cyan-400">{editingDept.id ? "Edit" : "New"} Department</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <Field label="Faculty">
                        <select value={editingDept.faculty_id ?? ""} onChange={(e) => setEditingDept({ ...editingDept, faculty_id: e.target.value })} className={inputCls}>
                          <option value="">Select Faculty</option>
                          {faculties.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
                        </select>
                      </Field>
                      {[
                        { label: "Department Name", key: "name", type: "text" },
                        { label: "JAMB Cut-off", key: "jamb_cutoff", type: "number" },
                        { label: "Post-UTME Score", key: "post_utme", type: "number" },
                        { label: "Duration", key: "duration", type: "text" },
                        { label: "Career Paths", key: "careers", type: "text" },
                      ].map(({ label, key, type }) => (
                        <Field key={key} label={label}>
                          <input type={type} value={(editingDept as Record<string, unknown>)[key] as string ?? ""} onChange={(e) => setEditingDept({ ...editingDept, [key]: type === "number" ? Number(e.target.value) : e.target.value })} className={inputCls} />
                        </Field>
                      ))}
                    </div>
                    <Field label="Description">
                      <textarea value={editingDept.description ?? ""} onChange={(e) => setEditingDept({ ...editingDept, description: e.target.value })} rows={2} className={textareaCls} />
                    </Field>
                    <SaveCancel onSave={saveDept} onCancel={() => setEditingDept(null)} />
                  </div>
                )}
                <div className="space-y-2">
                  {departments.map((d) => {
                    const faculty = faculties.find((f) => f.id === d.faculty_id)
                    return (
                      <div key={d.id} className="bg-slate-900/60 border border-slate-700/50 rounded-xl px-5 py-3 flex items-center justify-between">
                        <div>
                          <p className="font-medium text-sm text-white">{d.name}</p>
                          <p className="text-slate-500 text-xs">{faculty?.name} · JAMB: {d.jamb_cutoff} · {d.duration}</p>
                        </div>
                        <div className="flex gap-2">
                          <button onClick={() => setEditingDept(d)} className="flex items-center gap-1.5 text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-1.5 rounded-lg transition-colors"><Pencil size={12} /> Edit</button>
                          <button onClick={() => deleteDept(d.id)} className="flex items-center gap-1.5 text-xs bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 px-3 py-1.5 rounded-lg transition-colors"><Trash2 size={12} /> Delete</button>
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
                <p className="text-slate-400 text-sm">Control what TobixAI knows and how it behaves globally. Per-listing rules are set on each accommodation above.</p>
                {editingPrompt ? (
                  <div className="bg-slate-900/80 border border-cyan-400/20 rounded-2xl p-6 space-y-4">
                    <h3 className="font-semibold text-cyan-400">Editing: {editingPrompt.name}</h3>
                    <p className="text-slate-500 text-xs">{editingPrompt.description}</p>
                    <textarea value={editingPrompt.prompt ?? ""} onChange={(e) => setEditingPrompt({ ...editingPrompt, prompt: e.target.value })} rows={14} className={`${textareaCls} font-mono text-xs`} />
                    <SaveCancel onSave={savePrompt} onCancel={() => setEditingPrompt(null)} />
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
                <p className="text-slate-400 text-sm">Generated when students negotiate via TobixAI. Verify after landlord confirms payment.</p>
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
                          <p className="text-slate-600 text-xs mt-1">{new Date(a.created_at).toLocaleDateString("en-NG", { dateStyle: "medium" })}</p>
                        </div>
                        {!a.is_verified && (
                          <button onClick={() => verifyAgreement(a.id)} className="flex items-center gap-1.5 text-xs bg-cyan-500 hover:bg-cyan-400 text-slate-900 font-semibold px-3 py-1.5 rounded-lg transition-colors">
                            <ShieldCheck size={12} /> Verify
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                  {agreements.length === 0 && <p className="text-slate-500 text-sm text-center py-8">No agreement codes yet.</p>}
                </div>
              </div>
            )}

            {/* ===== CHAT HISTORY ===== */}
            {tab === "chat_history" && (
              <div className="space-y-4">
                <h2 className="text-lg font-bold">Chat History</h2>
                <p className="text-slate-400 text-sm">All TobixAI negotiation conversations from students. Click a session to read the full chat.</p>
                <div className="space-y-3">
                  {chatHistories.map((h) => {
                    const msgCount = Array.isArray(h.messages) ? h.messages.length : 0
                    const isExpanded = expandedChat === h.id
                    return (
                      <div key={h.id} className="bg-slate-900/60 border border-slate-700/50 rounded-2xl overflow-hidden">
                        <button
                          onClick={() => setExpandedChat(isExpanded ? null : h.id)}
                          className="w-full flex items-center justify-between px-5 py-4 hover:bg-slate-800/40 transition-colors text-left"
                        >
                          <div>
                            <p className="font-semibold text-white text-sm">{h.accommodation_name}</p>
                            <p className="text-slate-500 text-xs mt-0.5">
                              {msgCount} messages · Session: {h.session_id.slice(0, 8)}... ·{" "}
                              {new Date(h.updated_at).toLocaleDateString("en-NG", { dateStyle: "medium" })}
                            </p>
                          </div>
                          <BookOpen size={15} className={`text-slate-500 transition-transform ${isExpanded ? "rotate-180" : ""}`} />
                        </button>
                        {isExpanded && (
                          <div className="border-t border-slate-700/50 px-5 py-4 space-y-3 max-h-80 overflow-y-auto">
                            {(h.messages as Array<{ role: string; parts?: Array<{ type: string; text: string }> }>).map((m, i) => {
                              const text = m.parts?.filter((p) => p.type === "text").map((p) => p.text).join("") ?? ""
                              return (
                                <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                                  <div className={`max-w-[80%] rounded-xl px-4 py-2 text-xs leading-relaxed ${m.role === "user" ? "bg-cyan-500/20 text-cyan-100" : "bg-slate-800 text-slate-300"}`}>
                                    <span className="block text-xs font-semibold mb-1 opacity-60">{m.role === "user" ? "Student" : "TobixAI"}</span>
                                    {text}
                                  </div>
                                </div>
                              )
                            })}
                          </div>
                        )}
                      </div>
                    )
                  })}
                  {chatHistories.length === 0 && <p className="text-slate-500 text-sm text-center py-8">No chat history yet. Histories appear after students negotiate with TobixAI.</p>}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
