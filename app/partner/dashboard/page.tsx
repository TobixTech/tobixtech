"use client"

import { useState, useEffect, useRef, Suspense } from "react"
import { useSearchParams } from "next/navigation"
import Link from "next/link"
import {
  Building2, ArrowLeft, Send, Clock, CheckCircle, XCircle,
  Image as ImageIcon, FileText, Video, Loader2, RefreshCw, MessageCircle
} from "lucide-react"

type Application = {
  id: string
  applicant_name: string
  applicant_email: string
  hostel_name: string
  location: string
  type: string
  min_price: number
  max_price: number
  rooms_available: number
  status: "pending" | "approved" | "rejected"
  admin_notes: string | null
  image_urls: string[]
  video_url: string | null
  additional_files: string[]
  created_at: string
}

type Message = {
  id: string
  sender: "partner" | "admin"
  message: string
  created_at: string
}

const STATUS_CONFIG = {
  pending: { color: "text-yellow-400 bg-yellow-400/10 border-yellow-400/30", label: "Under Review", Icon: Clock },
  approved: { color: "text-green-400 bg-green-400/10 border-green-400/30", label: "Approved", Icon: CheckCircle },
  rejected: { color: "text-red-400 bg-red-400/10 border-red-400/30", label: "Rejected", Icon: XCircle },
}

function PartnerDashboardInner() {
  const searchParams = useSearchParams()
  const appId = searchParams.get("id") ?? ""

  const [lookupId, setLookupId] = useState(appId)
  const [inputId, setInputId] = useState(appId)
  const [app, setApp] = useState<Application | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [loading, setLoading] = useState(false)
  const [notFound, setNotFound] = useState(false)
  const [msgText, setMsgText] = useState("")
  const [sending, setSending] = useState(false)
  const [activeTab, setActiveTab] = useState<"overview" | "chat">("overview")
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (lookupId) fetchApplication(lookupId)
  }, [lookupId])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  async function fetchApplication(id: string) {
    setLoading(true)
    setNotFound(false)
    try {
      const res = await fetch(`/api/hostel-partner/application?id=${id}`)
      if (res.status === 404) { setNotFound(true); setApp(null); return }
      const data = await res.json()
      setApp(data.application)
      setMessages(data.messages ?? [])
    } catch {
      setNotFound(true)
    } finally {
      setLoading(false)
    }
  }

  async function sendMessage() {
    if (!msgText.trim() || !app) return
    setSending(true)
    try {
      const res = await fetch("/api/hostel-partner/message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ application_id: app.id, sender: "partner", message: msgText.trim() }),
      })
      if (res.ok) {
        setMsgText("")
        fetchApplication(app.id)
      }
    } finally {
      setSending(false)
    }
  }

  if (!lookupId || notFound) {
    return (
      <main className="min-h-screen bg-[#060b14] flex items-center justify-center px-4">
        <div className="max-w-md w-full">
          <div className="text-center mb-8">
            <Building2 size={40} className="text-cyan-400 mx-auto mb-3" />
            <h1 className="text-white font-bold text-xl mb-2">Partner Dashboard</h1>
            <p className="text-slate-400 text-sm">Enter your Application ID to view your application status and chat with admin.</p>
          </div>
          {notFound && (
            <div className="bg-red-500/10 border border-red-400/20 rounded-xl p-3 mb-4 text-red-400 text-sm text-center">
              Application not found. Check your ID and try again.
            </div>
          )}
          <div className="bg-slate-900/60 border border-slate-700/50 rounded-2xl p-6 space-y-4">
            <div>
              <label className="text-slate-400 text-xs mb-1.5 block">Application ID</label>
              <input
                value={inputId}
                onChange={(e) => setInputId(e.target.value.trim())}
                placeholder="Paste your full Application ID"
                className="w-full bg-slate-800/60 border border-slate-700/60 text-white placeholder-slate-600 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-cyan-400/60 font-mono"
              />
            </div>
            <button
              onClick={() => setLookupId(inputId)}
              disabled={!inputId || loading}
              className="w-full bg-cyan-500 hover:bg-cyan-400 disabled:opacity-60 text-slate-900 font-semibold py-3 rounded-xl text-sm transition-colors flex items-center justify-center gap-2"
            >
              {loading ? <Loader2 size={15} className="animate-spin" /> : null}
              {loading ? "Loading..." : "View Application"}
            </button>
            <div className="text-center">
              <Link href="/list-hostel" className="text-slate-500 hover:text-cyan-400 text-xs transition-colors">
                Submit a new application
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

  if (!app) return null

  const statusCfg = STATUS_CONFIG[app.status]
  const StatusIcon = statusCfg.Icon

  return (
    <main className="min-h-screen bg-[#060b14] pb-16">
      {/* Header */}
      <div className="border-b border-slate-800/60 bg-[#060b14]/80 sticky top-0 z-10 backdrop-blur-sm">
        <div className="max-w-2xl mx-auto px-4 py-4 flex items-center gap-3">
          <Link href="/" className="text-slate-400 hover:text-white transition-colors">
            <ArrowLeft size={18} />
          </Link>
          <Building2 size={18} className="text-cyan-400" />
          <span className="font-semibold text-white text-sm flex-1 truncate">{app.hostel_name}</span>
          <button
            onClick={() => fetchApplication(app.id)}
            className="text-slate-400 hover:text-white transition-colors p-1"
            title="Refresh"
          >
            <RefreshCw size={15} />
          </button>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 pt-6 space-y-5">
        {/* Status card */}
        <div className={`flex items-center gap-3 px-4 py-3 rounded-xl border ${statusCfg.color}`}>
          <StatusIcon size={18} />
          <div>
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
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${
                activeTab === tab
                  ? "bg-cyan-500/20 text-cyan-400 border border-cyan-400/30"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              {tab === "chat" && messages.filter(m => m.sender === "admin").length > 0 && (
                <span className="w-1.5 h-1.5 bg-cyan-400 rounded-full inline-block mr-1.5 align-middle" />
              )}
              {label}
            </button>
          ))}
        </div>

        {/* Overview Tab */}
        {activeTab === "overview" && (
          <div className="space-y-4">
            <div className="bg-slate-900/60 border border-slate-700/40 rounded-2xl p-5 space-y-3">
              <h2 className="text-white font-semibold text-sm">Application Details</h2>
              {[
                ["Applicant", app.applicant_name],
                ["Email", app.applicant_email],
                ["Location", app.location],
                ["Type", app.type],
                ["Price Range", `NGN ${app.min_price.toLocaleString()} – ${app.max_price.toLocaleString()}/yr`],
                ["Rooms Listed", String(app.rooms_available)],
                ["Applied", new Date(app.created_at).toLocaleDateString()],
                ["Application ID", app.id],
              ].map(([label, value]) => (
                <div key={label} className="flex gap-3 text-sm">
                  <span className="text-slate-500 w-28 shrink-0 text-xs">{label}</span>
                  <span className="text-slate-300 text-xs font-mono break-all">{value}</span>
                </div>
              ))}
            </div>

            {/* Media section */}
            <div className="bg-slate-900/60 border border-slate-700/40 rounded-2xl p-5">
              <h2 className="text-white font-semibold text-sm mb-3">Media & Files</h2>
              {app.status !== "approved" ? (
                <p className="text-slate-500 text-sm">
                  Images and videos will be added by the admin after your application is approved.
                  You can request this via the chat tab.
                </p>
              ) : (
                <div className="space-y-3">
                  {app.image_urls?.length > 0 ? (
                    <div>
                      <p className="text-slate-400 text-xs mb-2 flex items-center gap-1.5"><ImageIcon size={12} /> Images ({app.image_urls.length})</p>
                      <div className="grid grid-cols-3 gap-2">
                        {app.image_urls.map((url, i) => (
                          <a key={i} href={url} target="_blank" rel="noopener noreferrer">
                            <img src={url} alt={`Hostel image ${i + 1}`} className="w-full h-20 object-cover rounded-lg border border-slate-700/50 hover:border-cyan-400/40 transition-colors" />
                          </a>
                        ))}
                      </div>
                    </div>
                  ) : <p className="text-slate-600 text-xs flex items-center gap-1.5"><ImageIcon size={12} /> No images uploaded yet</p>}

                  {app.video_url ? (
                    <div>
                      <p className="text-slate-400 text-xs mb-2 flex items-center gap-1.5"><Video size={12} /> Video Tour</p>
                      <video src={app.video_url} controls className="w-full rounded-xl border border-slate-700/50" />
                    </div>
                  ) : <p className="text-slate-600 text-xs flex items-center gap-1.5"><Video size={12} /> No video uploaded yet</p>}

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
                </div>
              )}
            </div>

            {app.status === "approved" && (
              <div className="bg-green-500/5 border border-green-400/20 rounded-xl p-4">
                <p className="text-green-400 text-sm font-semibold mb-1">Your hostel is live!</p>
                <p className="text-slate-400 text-xs">Students can now find and negotiate for your hostel on the accommodation page.</p>
                <Link href="/accommodation" className="text-cyan-400 text-xs hover:underline mt-2 inline-block">
                  View on accommodation page
                </Link>
              </div>
            )}
          </div>
        )}

        {/* Chat Tab */}
        {activeTab === "chat" && (
          <div className="bg-slate-900/60 border border-slate-700/40 rounded-2xl overflow-hidden flex flex-col" style={{ height: "440px" }}>
            <div className="px-4 py-3 border-b border-slate-700/50 flex items-center gap-2">
              <MessageCircle size={14} className="text-cyan-400" />
              <span className="text-white text-sm font-medium">Chat with Tobix Admin</span>
            </div>
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
              {messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center">
                  <MessageCircle size={28} className="text-slate-700 mb-2" />
                  <p className="text-slate-500 text-sm">No messages yet.</p>
                  <p className="text-slate-600 text-xs mt-1">Send a message to the admin about your application.</p>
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
