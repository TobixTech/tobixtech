"use client"

import { useState, useEffect, useRef, Suspense, useCallback } from "react"
import { useSearchParams } from "next/navigation"
import Link from "next/link"
import {
  Building2, ArrowLeft, Send, Clock, CheckCircle, XCircle,
  Image as ImageIcon, FileText, Video, Loader2, RefreshCw, MessageCircle,
  Plus, X, Upload, User, Users, GraduationCap, ChevronRight, ChevronLeft,
  MapPin, Home, Phone, MessageSquare, AlertCircle,
} from "lucide-react"

type Application = {
  id: string
  applicant_name: string
  applicant_email: string
  applicant_phone: string
  hostel_name: string
  location: string
  type: string
  min_price: number
  max_price: number
  rooms_available: number
  landlord_whatsapp: string
  status: "pending" | "approved" | "rejected"
  admin_notes: string | null
  image_urls: string[]
  video_url: string | null
  additional_files: string[]
  amenities: string[]
  description: string | null
  lister_type: string | null
  partner_token: string | null
  created_at: string
  messages: Message[]
}

type Message = {
  id: string
  application_id: string
  sender: "partner" | "admin"
  message: string
  created_at: string
}

type Partner = {
  name: string
  email: string
  phone: string
  lister_type: string
  token: string
}

const STATUS_CONFIG = {
  pending: { color: "text-yellow-400 bg-yellow-400/10 border-yellow-400/30", label: "Under Review", Icon: Clock },
  approved: { color: "text-green-400 bg-green-400/10 border-green-400/30", label: "Approved & Live", Icon: CheckCircle },
  rejected: { color: "text-red-400 bg-red-400/10 border-red-400/30", label: "Rejected", Icon: XCircle },
}

const LISTER_TYPE_LABELS: Record<string, { label: string; Icon: React.ElementType }> = {
  owner: { label: "Property Owner", Icon: User },
  agent: { label: "Agent / Manager", Icon: Users },
  student: { label: "Student Subletter", Icon: GraduationCap },
}

function getPartnerToken(): string | null {
  try { return localStorage.getItem("tobix_partner_token") } catch { return null }
}

// ---------- Single Listing Detail View ----------
function ListingDetail({
  app,
  onBack,
  onRefresh,
}: {
  app: Application
  onBack: () => void
  onRefresh: () => void
}) {
  const [messages, setMessages] = useState<Message[]>(app.messages ?? [])
  const [msgText, setMsgText] = useState("")
  const [sending, setSending] = useState(false)
  const [activeTab, setActiveTab] = useState<"overview" | "chat">("overview")
  const [uploading, setUploading] = useState(false)
  const [uploadedImgs, setUploadedImgs] = useState<string[]>([])
  const [uploadedVideo, setUploadedVideo] = useState<string | null>(null)
  const [uploadSaved, setUploadSaved] = useState(false)
  const imgInputRef = useRef<HTMLInputElement>(null)
  const videoInputRef = useRef<HTMLInputElement>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  const statusCfg = STATUS_CONFIG[app.status]
  const StatusIcon = statusCfg.Icon
  const unreadAdmin = messages.filter((m) => m.sender === "admin").length

  async function handleImageFiles(files: FileList | null) {
    if (!files || files.length === 0) return
    setUploading(true)
    setUploadSaved(false)
    try {
      const fd = new FormData()
      Array.from(files).forEach((f) => fd.append("files", f))
      const res = await fetch("/api/upload/media", { method: "POST", body: fd })
      const data = await res.json()
      if (res.ok) setUploadedImgs((prev) => [...prev, ...data.uploads.map((u: { url: string }) => u.url)])
    } finally { setUploading(false) }
  }

  async function handleVideoFile(files: FileList | null) {
    if (!files || files.length === 0) return
    setUploading(true)
    setUploadSaved(false)
    try {
      const fd = new FormData()
      fd.append("files", files[0])
      const res = await fetch("/api/upload/media", { method: "POST", body: fd })
      const data = await res.json()
      if (res.ok) setUploadedVideo(data.uploads[0]?.url ?? null)
    } finally { setUploading(false) }
  }

  async function saveUploadedMedia() {
    setUploading(true)
    try {
      const allImgs = [...(app.image_urls ?? []), ...uploadedImgs]
      const body: Record<string, unknown> = { id: app.id, image_urls: allImgs }
      if (uploadedVideo) body.video_url = uploadedVideo
      await fetch("/api/hostel-partner/application", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })
      setUploadSaved(true)
      setUploadedImgs([])
      setUploadedVideo(null)
      onRefresh()
    } finally { setUploading(false) }
  }

  async function sendMessage() {
    if (!msgText.trim()) return
    setSending(true)
    try {
      const res = await fetch("/api/hostel-partner/message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ application_id: app.id, sender: "partner", message: msgText.trim() }),
      })
      if (res.ok) {
        setMessages((prev) => [...prev, {
          id: Date.now().toString(),
          application_id: app.id,
          sender: "partner",
          message: msgText.trim(),
          created_at: new Date().toISOString(),
        }])
        setMsgText("")
      }
    } finally { setSending(false) }
  }

  return (
    <div className="space-y-4">
      {/* Back + listing header */}
      <div className="flex items-center gap-3">
        <button onClick={onBack} className="text-slate-400 hover:text-white transition-colors">
          <ChevronLeft size={20} />
        </button>
        <div className="flex-1 min-w-0">
          <h2 className="text-white font-semibold text-base truncate">{app.hostel_name}</h2>
          <p className="text-slate-500 text-xs flex items-center gap-1">
            <MapPin size={10} /> {app.location}
          </p>
        </div>
        <button onClick={onRefresh} className="text-slate-400 hover:text-white p-1">
          <RefreshCw size={14} />
        </button>
      </div>

      {/* Status badge */}
      <div className={`flex items-center gap-3 px-4 py-3 rounded-xl border ${statusCfg.color}`}>
        <StatusIcon size={17} />
        <div className="flex-1">
          <p className="font-semibold text-sm">{statusCfg.label}</p>
          {app.admin_notes && <p className="text-xs opacity-80 mt-0.5">{app.admin_notes}</p>}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-slate-900/60 border border-slate-700/50 rounded-xl p-1">
        {([["overview", "Overview"], ["chat", "Chat with Admin"]] as const).map(([tab, label]) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors relative ${
              activeTab === tab
                ? "bg-cyan-500/20 text-cyan-400 border border-cyan-400/30"
                : "text-slate-400 hover:text-white"
            }`}
          >
            {tab === "chat" && unreadAdmin > 0 && (
              <span className="w-1.5 h-1.5 bg-cyan-400 rounded-full inline-block mr-1.5 align-middle" />
            )}
            {label}
          </button>
        ))}
      </div>

      {/* Overview */}
      {activeTab === "overview" && (
        <div className="space-y-4">
          {app.status === "approved" && (
            <div className="bg-green-500/5 border border-green-400/20 rounded-xl p-4 flex items-start gap-3">
              <CheckCircle size={16} className="text-green-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-green-400 text-sm font-semibold">Your hostel is live!</p>
                <p className="text-slate-400 text-xs mt-0.5">Students can now find and contact you on the accommodation page.</p>
                <a
                  href={`https://wa.me/234${app.landlord_whatsapp.replace(/^0/, "")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-cyan-400 text-xs hover:underline mt-1 inline-flex items-center gap-1"
                >
                  <Phone size={10} /> WhatsApp: {app.landlord_whatsapp}
                </a>
              </div>
            </div>
          )}

          {/* Details */}
          <div className="bg-slate-900/60 border border-slate-700/40 rounded-2xl p-5 space-y-3">
            <h3 className="text-white font-semibold text-sm">Listing Details</h3>
            {[
              ["Type", app.type],
              ["Price Range", `NGN ${app.min_price.toLocaleString()} – ${app.max_price.toLocaleString()}/yr`],
              ["Rooms", String(app.rooms_available)],
              ["WhatsApp", app.landlord_whatsapp],
              ["Listed", new Date(app.created_at).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" })],
              ["Application ID", app.id.slice(0, 8).toUpperCase()],
            ].map(([label, value]) => (
              <div key={label} className="flex gap-3 text-xs">
                <span className="text-slate-500 w-24 shrink-0">{label}</span>
                <span className="text-slate-300 font-mono break-all">{value}</span>
              </div>
            ))}
            {app.amenities?.length > 0 && (
              <div className="flex gap-3 text-xs">
                <span className="text-slate-500 w-24 shrink-0">Amenities</span>
                <div className="flex flex-wrap gap-1">
                  {app.amenities.map((a) => (
                    <span key={a} className="bg-slate-800 text-slate-400 px-2 py-0.5 rounded-full text-[10px]">{a}</span>
                  ))}
                </div>
              </div>
            )}
            {app.description && (
              <div className="flex gap-3 text-xs">
                <span className="text-slate-500 w-24 shrink-0">Description</span>
                <span className="text-slate-300 leading-relaxed">{app.description}</span>
              </div>
            )}
          </div>

          {/* Media section */}
          <div className="bg-slate-900/60 border border-slate-700/40 rounded-2xl p-5 space-y-4">
            <h3 className="text-white font-semibold text-sm">Photos & Video</h3>

            {(app.image_urls?.length > 0 || uploadedImgs.length > 0) ? (
              <div>
                <p className="text-slate-400 text-xs mb-2 flex items-center gap-1.5">
                  <ImageIcon size={12} /> Photos ({(app.image_urls?.length ?? 0) + uploadedImgs.length})
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {(app.image_urls ?? []).map((url, i) => (
                    <a key={`saved-${i}`} href={url} target="_blank" rel="noopener noreferrer">
                      <img src={url} alt={`Hostel photo ${i + 1}`} className="w-full h-24 object-cover rounded-xl border border-slate-700/50 hover:border-cyan-400/40 transition-colors" />
                    </a>
                  ))}
                  {uploadedImgs.map((url, i) => (
                    <div key={`new-${i}`} className="relative group">
                      <img src={url} alt={`New photo ${i + 1}`} className="w-full h-24 object-cover rounded-xl border border-cyan-400/40" />
                      <div className="absolute top-1 right-1 bg-cyan-500 text-slate-900 text-[10px] font-bold px-1.5 rounded">NEW</div>
                      <button
                        onClick={() => setUploadedImgs((p) => p.filter((_, idx) => idx !== i))}
                        className="absolute top-1 left-1 bg-red-500/80 text-white rounded-full p-0.5 hidden group-hover:flex"
                      >
                        <X size={10} />
                      </button>
                    </div>
                  ))}
                  <button
                    onClick={() => imgInputRef.current?.click()}
                    disabled={uploading}
                    className="w-full h-24 border-2 border-dashed border-slate-700 hover:border-cyan-400/60 rounded-xl flex flex-col items-center justify-center gap-1 text-slate-500 hover:text-cyan-400 transition-colors"
                  >
                    {uploading ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
                    <span className="text-[10px]">Add photo</span>
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => imgInputRef.current?.click()}
                disabled={uploading}
                className="w-full border-2 border-dashed border-slate-700 hover:border-cyan-400/40 rounded-2xl py-8 flex flex-col items-center gap-2 text-slate-500 hover:text-slate-300 transition-colors"
              >
                {uploading ? <Loader2 size={24} className="animate-spin text-cyan-400" /> : <ImageIcon size={24} />}
                <span className="text-sm font-medium">Tap to add photos</span>
                <span className="text-xs text-slate-600">JPG, PNG, WEBP supported</span>
              </button>
            )}

            {/* Video */}
            <div>
              <p className="text-slate-400 text-xs mb-2 flex items-center gap-1.5"><Video size={12} /> Video Tour</p>
              {(uploadedVideo ?? app.video_url) ? (
                <div>
                  <video src={uploadedVideo ?? app.video_url ?? undefined} controls className="w-full rounded-xl border border-slate-700/50" />
                  {uploadedVideo && (
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-cyan-400 text-xs">New video — save to confirm</span>
                      <button onClick={() => setUploadedVideo(null)} className="text-red-400 text-xs hover:underline">Remove</button>
                    </div>
                  )}
                </div>
              ) : (
                <button
                  onClick={() => videoInputRef.current?.click()}
                  disabled={uploading}
                  className="w-full border-2 border-dashed border-slate-700 hover:border-cyan-400/40 rounded-2xl py-6 flex flex-col items-center gap-2 text-slate-500 hover:text-slate-300 transition-colors"
                >
                  <Video size={20} />
                  <span className="text-sm font-medium">Add a video tour</span>
                  <span className="text-xs text-slate-600">MP4, MOV, WEBM</span>
                </button>
              )}
            </div>

            {(uploadedImgs.length > 0 || uploadedVideo) && (
              <button
                onClick={saveUploadedMedia}
                disabled={uploading}
                className="w-full bg-cyan-500 hover:bg-cyan-400 disabled:opacity-60 text-slate-900 font-semibold py-3 rounded-xl text-sm transition-colors flex items-center justify-center gap-2"
              >
                {uploading ? <Loader2 size={15} className="animate-spin" /> : <Upload size={15} />}
                {uploading ? "Saving..." : `Save ${uploadedImgs.length + (uploadedVideo ? 1 : 0)} file(s)`}
              </button>
            )}
            {uploadSaved && <p className="text-green-400 text-xs text-center">Media saved successfully!</p>}

            {app.additional_files?.length > 0 && (
              <div>
                <p className="text-slate-400 text-xs mb-2 flex items-center gap-1.5"><FileText size={12} /> Additional Files</p>
                {app.additional_files.map((url, i) => (
                  <a key={i} href={url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-cyan-400 text-xs hover:underline mb-1">
                    <FileText size={11} /> Document {i + 1}
                  </a>
                ))}
              </div>
            )}

            <input ref={imgInputRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => handleImageFiles(e.target.files)} />
            <input ref={videoInputRef} type="file" accept="video/*" className="hidden" onChange={(e) => handleVideoFile(e.target.files)} />
          </div>
        </div>
      )}

      {/* Chat Tab */}
      {activeTab === "chat" && (
        <div className="bg-slate-900/60 border border-slate-700/40 rounded-2xl overflow-hidden flex flex-col" style={{ height: "440px" }}>
          <div className="px-4 py-3 border-b border-slate-700/50 flex items-center gap-2">
            <MessageCircle size={14} className="text-cyan-400" />
            <span className="text-white text-sm font-medium">Chat with Tobix Admin</span>
            <span className="ml-auto text-slate-600 text-xs truncate">{app.hostel_name}</span>
          </div>
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center">
                <MessageCircle size={28} className="text-slate-700 mb-2" />
                <p className="text-slate-500 text-sm">No messages yet.</p>
                <p className="text-slate-600 text-xs mt-1">Send a message to admin about this listing.</p>
              </div>
            ) : messages.map((m) => (
              <div key={m.id} className={`flex ${m.sender === "partner" ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                  m.sender === "partner"
                    ? "bg-cyan-500 text-slate-900 font-medium rounded-br-sm"
                    : "bg-slate-800 text-slate-200 rounded-bl-sm border border-slate-700/50"
                }`}>
                  {m.sender === "admin" && <p className="text-xs text-slate-400 mb-1 font-semibold">Tobix Admin</p>}
                  <p>{m.message}</p>
                  <p className={`text-xs mt-1 ${m.sender === "partner" ? "text-slate-700" : "text-slate-500"}`}>
                    {new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </p>
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
          <form
            onSubmit={(e) => { e.preventDefault(); sendMessage() }}
            className="px-3 py-3 border-t border-slate-700/50 flex gap-2"
          >
            <input
              value={msgText}
              onChange={(e) => setMsgText(e.target.value)}
              placeholder="Type a message to admin..."
              disabled={sending}
              className="flex-1 bg-slate-800/60 border border-slate-700/60 text-white placeholder-slate-500 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-cyan-400/50"
            />
            <button
              type="submit"
              disabled={!msgText.trim() || sending}
              className="bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-900 rounded-xl px-4 py-2.5 transition-colors"
            >
              {sending ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
            </button>
          </form>
        </div>
      )}
    </div>
  )
}

// ---------- Main Dashboard ----------
function PartnerDashboardInner() {
  const searchParams = useSearchParams()
  const urlToken = searchParams.get("token")
  const legacyId = searchParams.get("id") // backward-compat with old ?id= links

  const [token, setToken] = useState<string | null>(null)
  const [partner, setPartner] = useState<Partner | null>(null)
  const [applications, setApplications] = useState<Application[]>([])
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [selectedApp, setSelectedApp] = useState<Application | null>(null)
  const [manualToken, setManualToken] = useState("")
  const [inputToken, setInputToken] = useState("")

  // Resolve token: URL param > localStorage > null
  useEffect(() => {
    if (urlToken) {
      setToken(urlToken)
    } else if (legacyId) {
      // Old dashboard link — try to fetch the single app and get its token
      setToken(null)
      setLoading(false)
    } else {
      const stored = getPartnerToken()
      if (stored) setToken(stored)
      else setLoading(false)
    }
  }, [urlToken, legacyId])

  const fetchProfile = useCallback(async (t: string) => {
    setLoading(true)
    setNotFound(false)
    try {
      const res = await fetch(`/api/hostel-partner/profile?token=${t}`)
      if (res.status === 404) { setNotFound(true); setPartner(null); setApplications([]); return }
      const data = await res.json()
      setPartner(data.partner)
      setApplications(data.applications ?? [])
      // Update selected app data if one is open
      setSelectedApp((prev) => {
        if (!prev) return null
        return data.applications.find((a: Application) => a.id === prev.id) ?? null
      })
    } catch {
      setNotFound(true)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (token) fetchProfile(token)
  }, [token, fetchProfile])

  // Handle legacy ?id= link — show a lookup screen for the single app
  if (legacyId && !token) {
    return (
      <main className="min-h-screen bg-[#060b14] flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-slate-900/60 border border-slate-700/50 rounded-2xl p-8 text-center">
          <AlertCircle size={32} className="text-yellow-400 mx-auto mb-4" />
          <h1 className="text-white font-bold text-lg mb-2">Upgrade Your Dashboard Link</h1>
          <p className="text-slate-400 text-sm leading-relaxed mb-6">
            We have updated the partner dashboard to a full profile system.
            Open the dashboard from the same device you used to list your hostel,
            or enter your partner token below.
          </p>
          <Link
            href={`/partner/dashboard`}
            className="w-full bg-cyan-500 hover:bg-cyan-400 text-slate-900 font-semibold py-3 rounded-xl text-sm transition-colors text-center block"
          >
            Open Dashboard on This Device
          </Link>
        </div>
      </main>
    )
  }

  // No token at all — show entry screen
  if (!token && !loading) {
    return (
      <main className="min-h-screen bg-[#060b14] flex items-center justify-center px-4">
        <div className="max-w-md w-full">
          <div className="text-center mb-8">
            <Building2 size={40} className="text-cyan-400 mx-auto mb-3" />
            <h1 className="text-white font-bold text-xl mb-2">Partner Dashboard</h1>
            <p className="text-slate-400 text-sm">Open this page from the same browser/device you used to list your hostel. Or enter your partner token manually.</p>
          </div>
          {notFound && (
            <div className="bg-red-500/10 border border-red-400/20 rounded-xl p-3 mb-4 text-red-400 text-sm text-center">
              No profile found for this token.
            </div>
          )}
          <div className="bg-slate-900/60 border border-slate-700/50 rounded-2xl p-6 space-y-4">
            <div>
              <label className="text-slate-400 text-xs mb-1.5 block">Partner Token</label>
              <input
                value={inputToken}
                onChange={(e) => setInputToken(e.target.value.trim())}
                placeholder="Paste your partner token (UUID format)"
                className="w-full bg-slate-800/60 border border-slate-700/60 text-white placeholder-slate-600 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-cyan-400/60 font-mono"
              />
            </div>
            <button
              onClick={() => { setManualToken(inputToken); setToken(inputToken) }}
              disabled={!inputToken || loading}
              className="w-full bg-cyan-500 hover:bg-cyan-400 disabled:opacity-60 text-slate-900 font-semibold py-3 rounded-xl text-sm transition-colors flex items-center justify-center gap-2"
            >
              {loading ? <Loader2 size={15} className="animate-spin" /> : null}
              {loading ? "Loading..." : "View My Dashboard"}
            </button>
            <div className="text-center">
              <Link href="/list-hostel" className="text-slate-500 hover:text-cyan-400 text-xs transition-colors">
                New here? List your hostel
              </Link>
            </div>
          </div>
        </div>
      </main>
    )
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-[#060b14] flex items-center justify-center">
        <Loader2 size={28} className="text-cyan-400 animate-spin" />
      </main>
    )
  }

  if (notFound) {
    return (
      <main className="min-h-screen bg-[#060b14] flex items-center justify-center px-4">
        <div className="max-w-md w-full text-center">
          <AlertCircle size={36} className="text-red-400 mx-auto mb-4" />
          <h1 className="text-white font-bold text-lg mb-2">Profile Not Found</h1>
          <p className="text-slate-400 text-sm mb-6">No partner profile was found on this device. If you listed a hostel from a different device or browser, open the dashboard there.</p>
          <Link href="/list-hostel" className="inline-block bg-cyan-500 hover:bg-cyan-400 text-slate-900 font-semibold px-6 py-3 rounded-xl text-sm transition-colors">
            List a Hostel
          </Link>
        </div>
      </main>
    )
  }

  const listerInfo = LISTER_TYPE_LABELS[partner?.lister_type ?? "owner"] ?? LISTER_TYPE_LABELS.owner
  const ListerIcon = listerInfo.Icon
  const pendingCount = applications.filter((a) => a.status === "pending").length
  const approvedCount = applications.filter((a) => a.status === "approved").length

  return (
    <main className="min-h-screen bg-[#060b14] pb-16">
      {/* Sticky header */}
      <div className="border-b border-slate-800/60 bg-[#060b14]/80 sticky top-0 z-10 backdrop-blur-sm">
        <div className="max-w-2xl mx-auto px-4 py-3.5 flex items-center gap-3">
          {selectedApp ? (
            <button onClick={() => setSelectedApp(null)} className="text-slate-400 hover:text-white transition-colors">
              <ChevronLeft size={20} />
            </button>
          ) : (
            <Link href="/" className="text-slate-400 hover:text-white transition-colors">
              <ArrowLeft size={18} />
            </Link>
          )}
          <Building2 size={17} className="text-cyan-400" />
          <span className="font-semibold text-white text-sm flex-1 truncate">
            {selectedApp ? selectedApp.hostel_name : "Partner Dashboard"}
          </span>
          {!selectedApp && (
            <button onClick={() => token && fetchProfile(token)} className="text-slate-400 hover:text-white p-1">
              <RefreshCw size={14} />
            </button>
          )}
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 pt-6 space-y-5">
        {selectedApp ? (
          <ListingDetail
            app={selectedApp}
            onBack={() => setSelectedApp(null)}
            onRefresh={() => token && fetchProfile(token)}
          />
        ) : (
          <>
            {/* Profile card */}
            <div className="bg-slate-900/60 border border-slate-700/40 rounded-2xl p-5">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 bg-cyan-500/10 border border-cyan-400/30 rounded-2xl flex items-center justify-center shrink-0">
                  <ListerIcon size={22} className="text-cyan-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <h2 className="text-white font-bold text-base truncate">{partner?.name}</h2>
                  <p className="text-slate-400 text-xs mt-0.5">{partner?.email}</p>
                  <p className="text-slate-400 text-xs">{partner?.phone}</p>
                  <span className="inline-block mt-2 bg-cyan-500/10 border border-cyan-400/20 text-cyan-400 text-[10px] font-semibold px-2 py-0.5 rounded-full">
                    {listerInfo.label}
                  </span>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-2xl font-bold text-white">{applications.length}</p>
                  <p className="text-slate-500 text-xs">listing{applications.length !== 1 ? "s" : ""}</p>
                </div>
              </div>

              {/* Stats row */}
              <div className="grid grid-cols-3 gap-3 mt-4 pt-4 border-t border-slate-800/60">
                {[
                  { label: "Total", value: applications.length, color: "text-white" },
                  { label: "Live", value: approvedCount, color: "text-green-400" },
                  { label: "Pending", value: pendingCount, color: "text-yellow-400" },
                ].map(({ label, value, color }) => (
                  <div key={label} className="text-center">
                    <p className={`text-xl font-bold ${color}`}>{value}</p>
                    <p className="text-slate-500 text-xs">{label}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Add new listing CTA */}
            <Link
              href="/list-hostel"
              className="flex items-center gap-3 bg-cyan-500/10 border border-cyan-400/30 hover:border-cyan-400/60 text-cyan-300 rounded-xl px-4 py-3.5 transition-colors group"
            >
              <div className="w-8 h-8 bg-cyan-500/20 rounded-lg flex items-center justify-center shrink-0 group-hover:bg-cyan-500/30 transition-colors">
                <Plus size={16} className="text-cyan-400" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-white">Add Another Hostel</p>
                <p className="text-xs text-slate-400">List a new property to your profile</p>
              </div>
              <ChevronRight size={16} className="text-slate-500" />
            </Link>

            {/* Listings list */}
            <div>
              <h3 className="text-slate-400 text-xs font-semibold uppercase tracking-wider mb-3">Your Listings</h3>
              {applications.length === 0 ? (
                <div className="bg-slate-900/60 border border-slate-700/40 rounded-2xl p-8 text-center">
                  <Home size={28} className="text-slate-700 mx-auto mb-2" />
                  <p className="text-slate-500 text-sm">No listings yet.</p>
                  <Link href="/list-hostel" className="text-cyan-400 text-xs hover:underline mt-1 inline-block">
                    Submit your first hostel
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {applications.map((app) => {
                    const cfg = STATUS_CONFIG[app.status]
                    const SIcon = cfg.Icon
                    const hasUnread = app.messages?.some((m) => m.sender === "admin")
                    return (
                      <button
                        key={app.id}
                        onClick={() => setSelectedApp(app)}
                        className="w-full bg-slate-900/60 border border-slate-700/40 hover:border-slate-600/60 rounded-2xl p-4 text-left transition-colors group"
                      >
                        <div className="flex items-start gap-3">
                          {/* Thumbnail / placeholder */}
                          <div className="w-14 h-14 rounded-xl bg-slate-800 border border-slate-700/50 overflow-hidden shrink-0">
                            {app.image_urls?.[0] ? (
                              <img src={app.image_urls[0]} alt={app.hostel_name} className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center">
                                <Building2 size={20} className="text-slate-600" />
                              </div>
                            )}
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-0.5">
                              <h4 className="text-white font-semibold text-sm truncate">{app.hostel_name}</h4>
                              {hasUnread && (
                                <span className="w-2 h-2 bg-cyan-400 rounded-full shrink-0" title="Admin replied" />
                              )}
                            </div>
                            <p className="text-slate-500 text-xs flex items-center gap-1 truncate">
                              <MapPin size={10} className="shrink-0" /> {app.location}
                            </p>
                            <p className="text-slate-400 text-xs mt-1">
                              NGN {app.min_price.toLocaleString()} – {app.max_price.toLocaleString()}/yr &middot; {app.rooms_available} rooms
                            </p>
                          </div>

                          <div className="flex flex-col items-end gap-2 shrink-0">
                            <span className={`flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full border ${cfg.color}`}>
                              <SIcon size={10} />
                              {cfg.label}
                            </span>
                            {app.image_urls?.length === 0 && (
                              <span className="text-[10px] text-orange-400 flex items-center gap-0.5">
                                <ImageIcon size={9} /> No photos
                              </span>
                            )}
                            <ChevronRight size={14} className="text-slate-600 group-hover:text-slate-400 transition-colors" />
                          </div>
                        </div>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>

            {/* WhatsApp info note */}
            <div className="bg-slate-900/40 border border-slate-800/60 rounded-xl px-4 py-3 flex items-start gap-3">
              <MessageSquare size={14} className="text-slate-500 mt-0.5 shrink-0" />
              <p className="text-slate-500 text-xs leading-relaxed">
                Students connect with you directly via WhatsApp. Make sure your WhatsApp number is correct in each listing.
                Payment is handled between you and the student offline — Tobix acts as the trusted marketplace.
              </p>
            </div>
          </>
        )}
      </div>
    </main>
  )
}

export default function PartnerDashboardPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#060b14] flex items-center justify-center">
          <Loader2 size={28} className="text-cyan-400 animate-spin" />
        </main>
      }
    >
      <PartnerDashboardInner />
    </Suspense>
  )
}
