"use client"
import {ShareButton} from "@/components/talk/share-button"

import { AccommodationStudyLink } from "@/components/accommodation-study-link"

import { uploadToMediaStorage } from "@/lib/media/client"

import { useState, useEffect, useCallback, useRef } from "react"
import { createClient } from "@/lib/supabase/client"
import { getLocalEmail, getLocalUserInfo } from "@/lib/user-profile"
import Link from "next/link"
import {
  Users,
  Camera,
  Upload,
  CheckCircle2,
  Heart,
  X,
  MessageCircle,
  Send,
  ArrowLeft,
  Loader2,
  Sparkles,
  User,
  GraduationCap,
  BookOpen,
  Moon,
  Sun,
  Globe,
  Church,
  Home,
  Percent,
} from "lucide-react"

// ── Types ──
interface RoommateSeeker {
  id: string
  session_id: string
  full_name: string
  whatsapp: string
  gender: string
  level: string
  faculty: string
  department: string
  tribe: string
  religion: string
  language: string
  sleep_schedule: string
  study_preference: string
  open_to_other_genders: boolean
  open_to_other_tribes: boolean
  open_to_other_religions: boolean
  photo_url: string | null
  bio: string | null
  compatibility_score: number | null
  status: string
  matched_with: string | null
  accommodation_id: string | null
  accommodation_name: string | null
  budget_negotiated?: number | null
  notes?: string | null
  user_consent?: string | null
  partner_consent?: string | null
  admin_matched?: boolean
  match_proposed_by?: string | null
  has_chat_message?: boolean
  created_at: string
}

interface RoommateMessage {
  id: string
  seeker_id: string
  partner_id: string
  sender_id: string
  message: string
  is_read: boolean
  created_at: string
}

type HostelProposal = { accommodation_id: string | null; accommodation_name: string; price: number | null; message: string; status: string }
function parseHostelProposal(message: string): HostelProposal | null {
  const match = message.match(/^\[HOSTEL_PROPOSAL:(\{[\s\S]*\})\]$/)
  if (!match) return null
  try { return JSON.parse(match[1]) as HostelProposal } catch { return null }
}

// ── Compatibility Calculator ──
function calculateCompatibility(seeker: RoommateSeeker, partner: RoommateSeeker): number {
  let score = 0
  let total = 0

  // Same gender preference (weight: 20)
  total += 20
  if (seeker.gender === partner.gender) score += 20
  else if (seeker.open_to_other_genders && partner.open_to_other_genders) score += 10

  // Same level (weight: 15)
  total += 15
  if (seeker.level === partner.level) score += 15

  // Same faculty (weight: 15)
  total += 15
  if (seeker.faculty === partner.faculty) score += 15
  else if (seeker.department === partner.department) score += 10

  // Same sleep schedule (weight: 20)
  total += 20
  if (seeker.sleep_schedule === partner.sleep_schedule) score += 20

  // Same study preference (weight: 15)
  total += 15
  if (seeker.study_preference === partner.study_preference) score += 15

  // Same tribe (weight: 10)
  total += 10
  if (seeker.tribe === partner.tribe) score += 10
  else if (seeker.open_to_other_tribes && partner.open_to_other_tribes) score += 5

  // Same religion (weight: 5)
  total += 5
  if (seeker.religion === partner.religion) score += 5
  else if (seeker.open_to_other_religions && partner.open_to_other_religions) score += 2

  return Math.round((score / total) * 100)
}

// ── Profile Card ──
function ProfileCard({
  seeker,
  currentUser,
  onChat,
  onMatch,
}: {
  seeker: RoommateSeeker
  currentUser: RoommateSeeker | null
  onChat: () => void
  onMatch: () => void
}) {
  const compatibility = currentUser ? calculateCompatibility(currentUser, seeker) : null

  return (
    <div className="bg-[#0f1929] border border-white/8 rounded-2xl p-5 hover:border-cyan-400/30 transition-all">
      {/* Header with photo */}
      <div className="flex items-start gap-4 mb-4">
        <div className="relative">
          {seeker.photo_url ? (
            <img
              src={seeker.photo_url}
              alt={seeker.full_name}
              className="w-16 h-16 rounded-xl object-cover border-2 border-cyan-400/30"
            />
          ) : (
            <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-cyan-500/20 to-teal-500/20 border border-cyan-400/30 flex items-center justify-center">
              <User className="w-6 h-6 text-cyan-400" />
            </div>
          )}
          {compatibility !== null && (
            <div className="absolute -bottom-2 -right-2 bg-gradient-to-br from-cyan-500 to-teal-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full flex items-center gap-0.5">
              <Percent className="w-2.5 h-2.5" />
              {compatibility}
            </div>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-white font-semibold text-sm truncate">{seeker.full_name}</h3>
          <p className="text-slate-400 text-xs">{seeker.level} · {seeker.faculty}</p>
          {seeker.department && (
            <p className="text-slate-500 text-[11px] truncate">{seeker.department}</p>
          )}
        </div>
      </div>

      {/* Bio */}
      {seeker.bio && (
        <p className="text-slate-400 text-xs leading-relaxed mb-4 line-clamp-2">{seeker.bio}</p>
      )}

      {/* Quick info chips */}
      <div className="flex flex-wrap gap-1.5 mb-4">
        <span className="inline-flex items-center gap-1 text-[10px] text-slate-400 bg-white/5 border border-white/8 px-2 py-1 rounded-full">
          <User className="w-2.5 h-2.5" />
          {seeker.gender}
        </span>
        <span className="inline-flex items-center gap-1 text-[10px] text-slate-400 bg-white/5 border border-white/8 px-2 py-1 rounded-full">
          {seeker.sleep_schedule === "early" ? <Sun className="w-2.5 h-2.5" /> : <Moon className="w-2.5 h-2.5" />}
          {seeker.sleep_schedule === "early" ? "Early bird" : seeker.sleep_schedule === "late" ? "Night owl" : "Flexible"}
        </span>
        <span className="inline-flex items-center gap-1 text-[10px] text-slate-400 bg-white/5 border border-white/8 px-2 py-1 rounded-full">
          <Globe className="w-2.5 h-2.5" />
          {seeker.tribe || "Any tribe"}
        </span>
      </div>

      {/* Actions */}
      <div className="flex gap-2">
        <button
          onClick={onChat}
          className="flex-1 flex items-center justify-center gap-1.5 bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 text-xs font-medium py-2.5 rounded-xl transition-colors"
        >
          <span className="relative"><MessageCircle className="w-3.5 h-3.5" />{seeker.has_chat_message && <span className="absolute -right-2 -top-2 h-2 w-2 rounded-full bg-rose-400 ring-2 ring-[#0a1628] animate-pulse" aria-label="Unread roommate message" />}</span>
          Chat
        </button>
        <button
          onClick={onMatch}
          className="flex-1 flex items-center justify-center gap-1.5 bg-gradient-to-r from-cyan-500 to-teal-500 hover:from-cyan-400 hover:to-teal-400 text-white text-xs font-bold py-2.5 rounded-xl transition-all shadow-lg shadow-cyan-500/20"
        >
          <Heart className="w-3.5 h-3.5" />
          Match
        </button>
      </div>
    </div>
  )
}

// ── Chat Modal ──
function ChatModal({
  seeker,
  partner,
  onClose,
}: {
  seeker: RoommateSeeker
  partner: RoommateSeeker
  onClose: () => void
}) {
  const [messages, setMessages] = useState<RoommateMessage[]>([])
  const [input, setInput] = useState("")
  const [sending, setSending] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const supabase = createClient()

  const loadMessages = useCallback(async () => {
    const { data } = await supabase
      .from("roommate_messages")
      .select("*")
      .or(`and(seeker_id.eq.${seeker.id},partner_id.eq.${partner.id}),and(seeker_id.eq.${partner.id},partner_id.eq.${seeker.id})`)
      .order("created_at", { ascending: true })
    if (data) setMessages(data)
  }, [seeker.id, partner.id, supabase])

  useEffect(() => {
    loadMessages()
    const interval = setInterval(loadMessages, 3000)
    return () => clearInterval(interval)
  }, [loadMessages])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  const sendMessage = async () => {
    if (!input.trim() || sending) return
    setSending(true)
    const { error } = await supabase.from("roommate_messages").insert({
      seeker_id: seeker.id,
      partner_id: partner.id,
      sender_id: seeker.id,
      message: input.trim(),
    })
    if (!error) {
      setInput("")
      loadMessages()
    }
    setSending(false)
  }

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-[#0a1628] border border-white/10 rounded-3xl w-full max-w-md max-h-[80vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center gap-3 p-4 border-b border-white/8">
          <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </button>
          {partner.photo_url ? (
            <img src={partner.photo_url} alt={partner.full_name} className="w-10 h-10 rounded-full object-cover" />
          ) : (
            <div className="w-10 h-10 rounded-full bg-cyan-500/20 flex items-center justify-center">
              <User className="w-5 h-5 text-cyan-400" />
            </div>
          )}
          <div className="flex-1 min-w-0">
            <p className="text-white font-semibold text-sm truncate">{partner.full_name}</p>
            <p className="text-slate-500 text-xs">{partner.level} · {partner.faculty}</p>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {messages.length === 0 ? (
            <div className="text-center py-8">
              <MessageCircle className="w-8 h-8 text-slate-600 mx-auto mb-2" />
              <p className="text-slate-500 text-sm">Start the conversation</p>
              <p className="text-slate-600 text-xs mt-1">Say hello to {partner.full_name.split(" ")[0]}!</p>
            </div>
          ) : (
            messages.map((msg) => {
              const isMine = msg.sender_id === seeker.id
              const proposal = parseHostelProposal(msg.message)
              return (
                <div key={msg.id} className={`flex ${isMine ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[85%] px-3 py-2 rounded-2xl text-sm ${
                      isMine
                        ? "bg-gradient-to-br from-cyan-500 to-teal-500 text-white rounded-br-sm"
                        : "bg-white/8 text-slate-200 rounded-bl-sm"
                    }`}
                  >
                    {proposal ? (
                      <div className="space-y-2">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-cyan-300">Hostel proposal</p>
                        <p className="font-semibold">{proposal.accommodation_name}</p>
                        {proposal.price != null && <p className="text-xs opacity-80">₦{proposal.price.toLocaleString()}</p>}
                        <p className="text-xs opacity-80">{proposal.message}</p>
                        {!isMine && proposal.status === "pending" && (
                          <div className="flex gap-2 pt-1">
                            {(["accept", "decline"] as const).map((action) => (
                              <button key={action} onClick={async () => { await fetch("/api/accommodation/roommate-proposal", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sessionId: seeker.session_id, messageId: msg.id, action, accommodationId: proposal.accommodation_id, accommodationName: proposal.accommodation_name, price: proposal.price, message: `${action === "accept" ? "I agree" : "I do not agree"} to ${proposal.accommodation_name}.` }) }); loadMessages() }} className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${action === "accept" ? "bg-emerald-500 text-white" : "bg-white/10 text-slate-300"}`}>{action === "accept" ? "Agree" : "Decline"}</button>
                            ))}
                          </div>
                        )}
                      </div>
                    ) : msg.message}
                  </div>
                </div>
              )
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="p-4 border-t border-white/8">
          <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-3 py-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && sendMessage()}
              placeholder="Type a message..."
              className="flex-1 bg-transparent text-sm text-white placeholder-slate-500 focus:outline-none"
            />
            <button
              onClick={sendMessage}
              disabled={!input.trim() || sending}
              className="w-8 h-8 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:bg-white/10 disabled:text-slate-500 text-white flex items-center justify-center transition-colors"
            >
              {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ── Profile Setup Form ──
function ProfileSetupForm({
  onComplete,
  sessionId,
}: {
  onComplete: (seeker: RoommateSeeker) => void
  sessionId: string
}) {
  const [step, setStep] = useState(1)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [form, setForm] = useState({
    full_name: "",
    whatsapp: "",
    gender: "",
    level: "",
    faculty: "",
    department: "",
    tribe: "",
    religion: "",
    sleep_schedule: "",
    study_preference: "",
    open_to_other_genders: false,
    open_to_other_tribes: true,
    open_to_other_religions: true,
    photo_url: "",
    bio: "",
    housing_plan: "",
    budget: "",
  })
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const profile = getLocalUserInfo()
    if (!profile) return
    setForm((current) => ({ ...current, full_name: current.full_name || profile.name || "", whatsapp: current.whatsapp || profile.whatsapp || "", gender: current.gender || profile.gender || "", level: current.level || profile.level || "", faculty: current.faculty || profile.faculty || "" }))
  }, [])

  const handlePhotoUpload = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      setUploadError("Please choose an image file.")
      return
    }
    if (file.size > 3 * 1024 * 1024) {
      setUploadError("Profile photo must be smaller than 3MB.")
      return
    }
    setUploadError(null)
    setUploading(true)
    try {
      const uploaded = await uploadToMediaStorage(file,"profile")
      setForm((f) => ({ ...f, photo_url: uploaded.url }))
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : "Upload failed. Please try again.")
    } finally {
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ""
    }
  }

  const handleSubmit = async () => {
    setSaving(true)
    setSaveError(null)
    try {
      const supabase = createClient()
      const { housing_plan, budget, bio, ...profileFields } = form
      const { data, error } = await supabase
        .from("roommate_seekers")
        .insert({
          ...profileFields,
          session_id: sessionId,
          preferences: { email: getLocalEmail() || null },
          budget_negotiated: budget ? Number(budget) : null,
          notes: [housing_plan ? `Housing plan: ${housing_plan}` : "", bio].filter(Boolean).join("\n"),
          status: "seeking",
        })
        .select()
        .single()
      if (!error && data) onComplete(data)
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "We could not create your roommate profile. Please try again.")
    }
    setSaving(false)
  }

  return (
    <div className="bg-[#0f1929] border border-white/8 rounded-3xl p-6 max-w-md mx-auto">
      <div className="text-center mb-6">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-cyan-500/20 to-teal-500/20 border border-cyan-400/30 flex items-center justify-center mx-auto mb-3">
          <Users className="w-6 h-6 text-cyan-400" />
        </div>
        <h2 className="text-xl font-bold text-white mb-1">Find Your Roommate</h2>
        <p className="text-slate-400 text-sm">Complete your profile to match with compatible roommates</p>
      </div>

      {/* Progress */}
      <div className="flex items-center gap-2 mb-6">
        {[1, 2, 3].map((s) => (
          <div
            key={s}
            className={`flex-1 h-1.5 rounded-full transition-colors ${
              s <= step ? "bg-cyan-400" : "bg-white/10"
            }`}
          />
        ))}
      </div>

      {step === 1 && (
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Full Name</label>
            <input
              type="text"
              value={form.full_name}
              onChange={(e) => setForm((f) => ({ ...f, full_name: e.target.value }))}
              placeholder="Enter your full name"
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400/50"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">WhatsApp Number</label>
            <input
              type="tel"
              value={form.whatsapp}
              onChange={(e) => setForm((f) => ({ ...f, whatsapp: e.target.value }))}
              placeholder="08012345678"
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400/50"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Gender</label>
              <select
                value={form.gender}
                onChange={(e) => setForm((f) => ({ ...f, gender: e.target.value }))}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-400/50"
              >
                <option value="">Select</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Level</label>
              <select
                value={form.level}
                onChange={(e) => setForm((f) => ({ ...f, level: e.target.value }))}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-400/50"
              >
                <option value="">Select</option>
                <option value="100">100 Level</option>
                <option value="200">200 Level</option>
                <option value="300">300 Level</option>
                <option value="400">400 Level</option>
                <option value="500">500 Level</option>
              </select>
            </div>
          </div>
          <button
            onClick={() => setStep(2)}
            disabled={!form.full_name || !form.whatsapp || !form.gender || !form.level}
            className="w-full bg-gradient-to-r from-cyan-500 to-teal-500 hover:from-cyan-400 hover:to-teal-400 disabled:from-white/10 disabled:to-white/10 disabled:text-slate-500 text-white font-bold py-3 rounded-xl transition-all"
          >
            Continue
          </button>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Faculty</label>
            <input
              type="text"
              value={form.faculty}
              onChange={(e) => setForm((f) => ({ ...f, faculty: e.target.value }))}
              placeholder="e.g. Computing, Engineering"
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400/50"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Department</label>
            <input
              type="text"
              value={form.department}
              onChange={(e) => setForm((f) => ({ ...f, department: e.target.value }))}
              placeholder="e.g. Software Engineering"
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400/50"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Sleep Schedule</label>
              <select
                value={form.sleep_schedule}
                onChange={(e) => setForm((f) => ({ ...f, sleep_schedule: e.target.value }))}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-400/50"
              >
                <option value="">Select</option>
                <option value="early">Early bird</option>
                <option value="late">Night owl</option>
                <option value="flexible">Flexible</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Study Style</label>
              <select
                value={form.study_preference}
                onChange={(e) => setForm((f) => ({ ...f, study_preference: e.target.value }))}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-400/50"
              >
                <option value="">Select</option>
                <option value="quiet">Quiet</option>
                <option value="social">Social</option>
                <option value="flexible">Flexible</option>
              </select>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setStep(1)}
              className="flex-1 bg-white/5 border border-white/10 text-slate-300 font-medium py-3 rounded-xl"
            >
              Back
            </button>
            <button
              onClick={() => setStep(3)}
              disabled={!form.faculty || !form.sleep_schedule}
              className="flex-1 bg-gradient-to-r from-cyan-500 to-teal-500 hover:from-cyan-400 hover:to-teal-400 disabled:from-white/10 disabled:to-white/10 disabled:text-slate-500 text-white font-bold py-3 rounded-xl transition-all"
            >
              Continue
            </button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-4">
          {/* Photo upload */}
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Profile Photo</label>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && handlePhotoUpload(e.target.files[0])}
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="w-full bg-white/5 border border-dashed border-white/20 hover:border-cyan-400/50 rounded-xl py-8 flex flex-col items-center gap-2 transition-colors"
            >
              {form.photo_url ? (
                <img src={form.photo_url} alt="Profile" className="w-20 h-20 rounded-xl object-cover" />
              ) : uploading ? (
                <Loader2 className="w-8 h-8 text-cyan-400 animate-spin" />
              ) : (
                <Camera className="w-8 h-8 text-slate-500" />
              )}
              <span className="text-xs text-slate-500">
                {uploading ? "Uploading..." : form.photo_url ? "Change photo" : "Add a profile photo"}
              </span>
            </button>
            {uploadError && <p role="alert" className="mt-2 text-xs text-rose-400">{uploadError}</p>}
            {form.photo_url && <p className="mt-2 flex items-center gap-1.5 text-xs text-emerald-400"><CheckCircle2 className="h-3.5 w-3.5" />Photo uploaded and ready to show matches</p>}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Housing plan</label>
              <select value={form.housing_plan} onChange={(e) => setForm((f) => ({ ...f, housing_plan: e.target.value }))} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-400/50">
                <option value="">Select</option>
                <option value="already_has_room">I already have a room</option>
                <option value="need_accommodation">I need accommodation and a roommate</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Yearly budget (NGN)</label>
              <input type="number" min="0" value={form.budget} onChange={(e) => setForm((f) => ({ ...f, budget: e.target.value }))} placeholder="e.g. 180000" className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400/50" />
            </div>
          </div>

          {/* Bio */}
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Short Bio (optional)</label>
            <textarea
              value={form.bio}
              onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))}
              placeholder="Tell potential roommates about yourself..."
              rows={3}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400/50 resize-none"
            />
          </div>

          {/* Preferences */}
          <div className="space-y-2">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={form.open_to_other_tribes}
                onChange={(e) => setForm((f) => ({ ...f, open_to_other_tribes: e.target.checked }))}
                className="w-4 h-4 rounded bg-white/10 border-white/20 text-cyan-400 focus:ring-cyan-400/50"
              />
              <span className="text-sm text-slate-300">Open to roommates from other tribes</span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={form.open_to_other_religions}
                onChange={(e) => setForm((f) => ({ ...f, open_to_other_religions: e.target.checked }))}
                className="w-4 h-4 rounded bg-white/10 border-white/20 text-cyan-400 focus:ring-cyan-400/50"
              />
              <span className="text-sm text-slate-300">Open to roommates of other religions</span>
            </label>
          </div>

          {saveError && <p role="alert" className="mb-3 rounded-xl border border-red-400/30 bg-red-400/10 px-3 py-2 text-sm text-red-200">{saveError}</p>}
          <div className="flex gap-2">
            <button
              onClick={() => setStep(2)}
              className="flex-1 bg-white/5 border border-white/10 text-slate-300 font-medium py-3 rounded-xl"
            >
              Back
            </button>
            <button
              onClick={handleSubmit}
              disabled={saving}
              className="flex-1 bg-gradient-to-r from-cyan-500 to-teal-500 hover:from-cyan-400 hover:to-teal-400 text-white font-bold py-3 rounded-xl transition-all flex items-center justify-center gap-2"
            >
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Find Roommates
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

// ── Main Page ──
export default function RoommateFinderPage() {
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [currentUser, setCurrentUser] = useState<RoommateSeeker | null>(null)
  const [seekers, setSeekers] = useState<RoommateSeeker[]>([])
  const [loading, setLoading] = useState(true)
  const [chatPartner, setChatPartner] = useState<RoommateSeeker | null>(null)
  const [matchState, setMatchState] = useState<string | null>(null)
  const [matchError, setMatchError] = useState<string | null>(null)
  const [proposedMatch, setProposedMatch] = useState<RoommateSeeker | null>(null)
  const [consentSaving, setConsentSaving] = useState(false)

  useEffect(() => {
  // Roommate and accommodation AI must share one browser session identity.
  // Older builds used tobix_session_id while AI used tobixai_session, which
  // made the same person look like two unrelated users.
  let sid = localStorage.getItem("tobixai_session") || localStorage.getItem("tobix_session_id")
  if (!sid) sid = crypto.randomUUID()
  localStorage.setItem("tobixai_session", sid)
  localStorage.setItem("tobix_session_id", sid)
    setSessionId(sid)
  }, [])

  const loadData = useCallback(async () => {
    if (!sessionId) return
    const supabase = createClient()

    // Check if user has a profile
    const { data: myProfile } = await supabase
      .from("roommate_seekers")
      .select("*")
      .eq("session_id", sessionId)
      .in("status", ["seeking", "pending_match", "matched"])
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle()

    if (myProfile) {
      setCurrentUser(myProfile)
      setMatchState(myProfile.status === "matched" ? "matched" : myProfile.status)
      const pendingResponse = await fetch(`/api/accommodation/pending-match?sessionId=${encodeURIComponent(sessionId)}`)
      const pendingPayload = await pendingResponse.json().catch(() => ({}))
      if (pendingPayload.match?.partner_id) {
        setProposedMatch({
          id: pendingPayload.match.partner_id,
          session_id: "",
          full_name: pendingPayload.match.partner_name || "Your proposed roommate",
          whatsapp: "",
          gender: pendingPayload.match.partner_gender || "",
          level: pendingPayload.match.partner_level || "",
          faculty: pendingPayload.match.partner_faculty || "",
          department: pendingPayload.match.partner_department || "",
          tribe: pendingPayload.match.partner_tribe || "",
          religion: pendingPayload.match.partner_religion || "",
          language: pendingPayload.match.partner_language || "",
          sleep_schedule: pendingPayload.match.partner_sleep_schedule || "",
          study_preference: pendingPayload.match.partner_study_preference || "",
          open_to_other_genders: true,
          open_to_other_tribes: true,
          open_to_other_religions: true,
          photo_url: pendingPayload.match.partner_photo_url || null,
          bio: pendingPayload.match.partner_notes || null,
          status: "matched",
          matched_with: myProfile.id,
          accommodation_id: pendingPayload.match.accommodation_id || null,
          accommodation_name: myProfile.accommodation_name,
          budget_negotiated: pendingPayload.match.partner_budget || null,
          compatibility_score: null,
          created_at: new Date().toISOString(),
        })
        setMatchState("matched")
      }

      // Load other seekers
      const { data: others } = await supabase
        .from("roommate_seekers")
        .select("*")
        .eq("status", "seeking")
        .neq("session_id", sessionId)
        .order("created_at", { ascending: false })
        .limit(50)

      if (others) {
        // Sort by compatibility
        const sorted = others
          .map((s) => ({ ...s, compatibility_score: calculateCompatibility(myProfile, s) }))
          .sort((a, b) => (b.compatibility_score ?? 0) - (a.compatibility_score ?? 0))
        setSeekers(sorted)
      }
    }

    setLoading(false)
  }, [sessionId])

  useEffect(() => {
    loadData()
  }, [loadData])

  const respondToMatch = async (decision: "agreed" | "disagreed") => {
    if (!currentUser || !proposedMatch || consentSaving) return
    setConsentSaving(true)
    setMatchError(null)
    try {
      const response = await fetch("/api/accommodation/roommate-consent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ seekerId: currentUser.id, partnerId: proposedMatch.id, sessionId, decision }),
      })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(payload.error || "Could not update your match response")
      if (decision === "disagreed") {
        setProposedMatch(null)
        setMatchState("seeking")
      } else {
        setMatchState("matched")
      }
      await loadData()
    } catch (error) {
      setMatchError(error instanceof Error ? error.message : "Could not update your match response")
    } finally {
      setConsentSaving(false)
    }
  }

  const handleMatch = async (partner: RoommateSeeker) => {
    if (!currentUser || matchState === "pending_match") return
    setMatchError(null)
    setMatchState("sending")
    try {
      const response = await fetch("/api/accommodation/roommate/match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ session_id: sessionId, partner_id: partner.id }),
      })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(payload.error ?? "We could not send the match request.")
      setCurrentUser((user) => user ? { ...user, matched_with: partner.id, status: "pending_match" } : user)
      setMatchState("pending_match")
      await loadData()
    } catch (error) {
      setMatchState(null)
      setMatchError(error instanceof Error ? error.message : "We could not send the match request.")
    }
  }

  if (loading || !sessionId) {
    return (
      <div className="min-h-screen bg-[#080d17] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-cyan-400 animate-spin" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#080d17] text-white pt-20">
      {/* Header */}
      <section className="px-4 md:px-12 lg:px-24 py-10 border-b border-white/5">
        <div className="max-w-5xl mx-auto">
          <Link
            href="/accommodation"
            className="inline-flex items-center gap-2 text-slate-400 hover:text-white text-sm mb-6 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Accommodation
          </Link>

          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-cyan-500/20 to-teal-500/20 border border-cyan-400/30 flex items-center justify-center">
              <Users className="w-5 h-5 text-cyan-400" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-bold">Roommate Finder</h1>
              <div className="my-2"><ShareButton title="FUOYE Roommate Finder" url="https://tobixfuoye.com.ng/accommodation/roommate" label="Share Roommate Finder"/></div>
              <p className="text-slate-400 text-sm">Find compatible roommates for FUOYE accommodation</p>
              <p className="mt-2 max-w-2xl text-xs leading-relaxed text-slate-500">Flow: create your profile → accept a match → chat privately → either roommate sends a hostel proposal from the accommodation chat. The proposal appears here for the other roommate to accept or decline; accommodation is only shared after both agree.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Content */}
      <section className="px-4 md:px-12 lg:px-24 py-10">
        <div className="max-w-5xl mx-auto">
          {!currentUser ? (
            <ProfileSetupForm sessionId={sessionId} onComplete={setCurrentUser} />
          ) : (
            <>
              {/* Your profile summary */}
              <div className="bg-gradient-to-r from-cyan-500/10 to-teal-500/10 border border-cyan-400/20 rounded-2xl p-4 mb-8 flex items-center gap-4">
                {currentUser.photo_url ? (
                  <img src={currentUser.photo_url} alt="" className="w-12 h-12 rounded-xl object-cover" />
                ) : (
                  <div className="w-12 h-12 rounded-xl bg-cyan-500/20 flex items-center justify-center">
                    <User className="w-5 h-5 text-cyan-400" />
                  </div>
                )}
                <div className="flex-1">
                  <p className="text-white font-semibold">{currentUser.full_name}</p>
                  <p className="text-cyan-400/80 text-xs">Your profile is live — browse compatible roommates below</p>
                </div>
                <CheckCircle2 className="w-5 h-5 text-cyan-400" />
              </div>

              {proposedMatch && (
                <div className="mb-6 rounded-2xl border border-cyan-400/25 bg-cyan-400/10 p-5">
                  <div className="flex items-start gap-3">
                    {proposedMatch.photo_url ? <img src={proposedMatch.photo_url} alt="" className="h-12 w-12 rounded-xl object-cover" /> : <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-cyan-400/15"><Users className="h-5 w-5 text-cyan-300" /></div>}
                    <div className="min-w-0 flex-1"><p className="text-xs font-semibold uppercase tracking-wide text-cyan-300">Admin proposed a roommate match</p><h2 className="mt-1 font-bold text-white">{proposedMatch.full_name}</h2><p className="text-xs text-slate-300">{proposedMatch.level} · {proposedMatch.faculty}</p><p className="mt-2 text-sm text-slate-300">Review all shared profile details before deciding. Contact details stay private until both students agree.</p></div>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-2 text-sm text-slate-200">
                    <div><span className="text-slate-500">Department</span><p>{proposedMatch.department || "Not stated"}</p></div>
                    <div><span className="text-slate-500">Gender</span><p>{proposedMatch.gender || "Not stated"}</p></div>
                    <div><span className="text-slate-500">Tribe</span><p>{proposedMatch.tribe || "Not stated"}</p></div>
                    <div><span className="text-slate-500">Religion</span><p>{proposedMatch.religion || "Not stated"}</p></div>
                    <div><span className="text-slate-500">Budget</span><p>{proposedMatch.budget_negotiated ? `₦${Number(proposedMatch.budget_negotiated).toLocaleString()}` : "Not stated"}</p></div>
                    <div><span className="text-slate-500">Accommodation</span><p>{proposedMatch.accommodation_name || "Not selected yet"}</p></div>
                    <div><span className="text-slate-500">Sleep schedule</span><p>{proposedMatch.sleep_schedule || "Not stated"}</p></div>
                    <div><span className="text-slate-500">Study preference</span><p>{proposedMatch.study_preference || "Not stated"}</p></div>
                  </div>
                  {proposedMatch.bio && <p className="mt-3 rounded-xl bg-black/15 p-3 text-sm text-slate-300"><span className="text-slate-500">About: </span>{proposedMatch.bio}</p>}
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button onClick={() => respondToMatch("agreed")} disabled={consentSaving || currentUser.user_consent === "agreed"} className="rounded-xl bg-cyan-400 px-4 py-2 text-sm font-bold text-slate-950 disabled:opacity-50">{currentUser.user_consent === "agreed" ? "Accepted" : "Accept match"}</button>
                    <button onClick={() => respondToMatch("disagreed")} disabled={consentSaving} className="rounded-xl border border-white/15 px-4 py-2 text-sm text-slate-200 disabled:opacity-50">Decline</button>
                    {currentUser.user_consent === "agreed" && <button onClick={() => setChatPartner(proposedMatch)} className="inline-flex items-center gap-2 rounded-xl border border-cyan-300/30 px-4 py-2 text-sm font-semibold text-cyan-200"><MessageCircle className="h-4 w-4" /> Chat with roommate</button>}
                  </div>
                </div>
              )}
              {matchState === "pending_match" && !proposedMatch && (
                <div role="status" className="mb-6 rounded-2xl border border-cyan-400/25 bg-cyan-400/10 px-4 py-3 text-sm text-cyan-200">
                  Match request sent. Your profile will stay here while the other student responds.
                </div>
              )}
              {matchError && <p role="alert" className="mb-6 text-sm text-rose-300">{matchError}</p>}
              {matchState === "matched" && <AccommodationStudyLink />}

              {/* Seekers grid */}
              {seekers.length === 0 ? (
                <div className="text-center py-16">
                  <Users className="w-12 h-12 text-slate-600 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-slate-300 mb-2">No roommates found yet</h3>
                  <p className="text-slate-500 text-sm">Check back soon — more students join every day!</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {seekers.map((seeker) => (
                    <ProfileCard
                      key={seeker.id}
                      seeker={seeker}
                      currentUser={currentUser}
                      onChat={() => setChatPartner(seeker)}
                      onMatch={() => handleMatch(seeker)}
                    />
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {/* Chat modal */}
      {chatPartner && currentUser && (
        <ChatModal
          seeker={currentUser}
          partner={chatPartner}
          onClose={() => setChatPartner(null)}
        />
      )}
    </div>
  )
}
