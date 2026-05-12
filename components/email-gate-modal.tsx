"use client"

import { useState, useEffect } from "react"
import { X, Mail, User, Phone, Sparkles, ArrowRight } from "lucide-react"
import { hasStoredEmail, saveUserInfo, getLocalUserInfo } from "@/lib/user-profile"

interface EmailGateModalProps {
  onComplete: (info: { email: string; name?: string; whatsapp?: string }) => void
  onSkip?: () => void
  context?: "ai_chat" | "booking" | "general"
  accommodationName?: string
}

export function EmailGateModal({ onComplete, onSkip, context = "general", accommodationName }: EmailGateModalProps) {
  const [email, setEmail] = useState("")
  const [name, setName] = useState("")
  const [whatsapp, setWhatsapp] = useState("")
  const [step, setStep] = useState<"email" | "details">("email")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")

  // Pre-fill from any existing local data
  useEffect(() => {
    const existing = getLocalUserInfo()
    if (existing) {
      if (existing.email) setEmail(existing.email)
      if (existing.name) setName(existing.name)
      if (existing.whatsapp) setWhatsapp(existing.whatsapp)
    }
  }, [])

  const validateEmail = (e: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)
  }

  const handleEmailSubmit = () => {
    if (!validateEmail(email)) {
      setError("Please enter a valid email address")
      return
    }
    setError("")
    setStep("details")
  }

  const handleComplete = async () => {
    setSaving(true)
    try {
      const source = context === "ai_chat" ? "ai_chat" : context === "booking" ? "booking" : "modal"
      await saveUserInfo({ email, name: name || undefined, whatsapp: whatsapp || undefined }, source)
      onComplete({ email, name: name || undefined, whatsapp: whatsapp || undefined })
    } catch {
      setError("Something went wrong. Please try again.")
    } finally {
      setSaving(false)
    }
  }

  const contextMessages = {
    ai_chat: {
      title: "Let Tobix AI remember you",
      subtitle: accommodationName 
        ? `Starting chat about ${accommodationName}`
        : "Get personalized help across all your conversations",
      emailLabel: "Your email helps us:",
      benefits: [
        "Save your chat history",
        "Send booking confirmations",
        "Notify you of price drops",
      ],
    },
    booking: {
      title: "Almost there!",
      subtitle: "We need your details to process your booking",
      emailLabel: "Your email is used for:",
      benefits: [
        "Payment receipts",
        "Booking confirmations",
        "Important updates",
      ],
    },
    general: {
      title: "Stay connected with Tobix",
      subtitle: "Get updates on accommodations and admission info",
      emailLabel: "Benefits:",
      benefits: [
        "Accommodation alerts",
        "Admission updates",
        "Exclusive offers",
      ],
    },
  }

  const content = contextMessages[context]

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="relative w-full max-w-md rounded-2xl border border-slate-700/80 bg-slate-900 shadow-2xl overflow-hidden">
        {/* Header gradient */}
        <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-cyan-500/10 to-transparent pointer-events-none" />
        
        {onSkip && (
          <button
            onClick={onSkip}
            className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white transition-colors z-10"
          >
            <X size={20} />
          </button>
        )}

        <div className="relative p-6 pt-8">
          {/* Icon */}
          <div className="flex justify-center mb-4">
            <div className="p-3 rounded-2xl bg-gradient-to-br from-cyan-500/20 to-violet-500/20 border border-cyan-500/30">
              <Sparkles size={28} className="text-cyan-300" />
            </div>
          </div>

          {/* Title */}
          <h2 className="text-xl font-semibold text-white text-center mb-1">
            {content.title}
          </h2>
          <p className="text-sm text-slate-400 text-center mb-6">
            {content.subtitle}
          </p>

          {step === "email" ? (
            <div className="space-y-4">
              {/* Email input */}
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Email address
                </label>
                <div className="relative">
                  <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => { setEmail(e.target.value); setError("") }}
                    onKeyDown={(e) => e.key === "Enter" && handleEmailSubmit()}
                    placeholder="you@email.com"
                    autoFocus
                    className="w-full bg-slate-950/60 border border-slate-700 rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/50 transition-colors"
                  />
                </div>
                {error && <p className="text-xs text-red-400 mt-1">{error}</p>}
              </div>

              {/* Benefits */}
              <div className="bg-slate-800/40 rounded-xl p-4 border border-slate-700/50">
                <p className="text-xs text-slate-400 mb-2">{content.emailLabel}</p>
                <ul className="space-y-1.5">
                  {content.benefits.map((b, i) => (
                    <li key={i} className="flex items-center gap-2 text-xs text-slate-300">
                      <span className="w-1 h-1 rounded-full bg-cyan-400" />
                      {b}
                    </li>
                  ))}
                </ul>
              </div>

              <button
                onClick={handleEmailSubmit}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-cyan-500/30 to-violet-500/30 hover:from-cyan-500/40 hover:to-violet-500/40 border border-cyan-500/50 text-white text-sm font-semibold transition-all flex items-center justify-center gap-2"
              >
                Continue <ArrowRight size={16} />
              </button>

              {onSkip && (
                <button
                  onClick={onSkip}
                  className="w-full text-xs text-slate-500 hover:text-slate-300 transition-colors"
                >
                  Skip for now
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-xs text-slate-400 text-center">
                A few more details help us serve you better (optional)
              </p>

              {/* Name */}
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Your name
                </label>
                <div className="relative">
                  <User size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="How should we call you?"
                    autoFocus
                    className="w-full bg-slate-950/60 border border-slate-700 rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/50 transition-colors"
                  />
                </div>
              </div>

              {/* WhatsApp */}
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  WhatsApp number
                </label>
                <div className="relative">
                  <Phone size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input
                    type="tel"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="08012345678"
                    className="w-full bg-slate-950/60 border border-slate-700 rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/50 transition-colors"
                  />
                </div>
              </div>

              {error && <p className="text-xs text-red-400">{error}</p>}

              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => setStep("email")}
                  className="px-4 py-3 rounded-xl text-sm text-slate-400 hover:text-white transition-colors"
                >
                  Back
                </button>
                <button
                  onClick={handleComplete}
                  disabled={saving}
                  className="flex-1 py-3 rounded-xl bg-gradient-to-r from-cyan-500/30 to-violet-500/30 hover:from-cyan-500/40 hover:to-violet-500/40 border border-cyan-500/50 text-white text-sm font-semibold transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Start chatting"}
                </button>
              </div>

              <button
                onClick={() => {
                  // Skip details but still save email
                  handleComplete()
                }}
                className="w-full text-xs text-slate-500 hover:text-slate-300 transition-colors"
              >
                Skip details, just use my email
              </button>
            </div>
          )}

          {/* Privacy note */}
          <p className="text-[10px] text-slate-600 text-center mt-4">
            Your data is secure. We never share your email with third parties.
          </p>
        </div>
      </div>
    </div>
  )
}

// Hook to check if we need to show the email gate
export function useEmailGate() {
  const [needsEmail, setNeedsEmail] = useState(false)
  const [isChecking, setIsChecking] = useState(true)

  useEffect(() => {
    setNeedsEmail(!hasStoredEmail())
    setIsChecking(false)
  }, [])

  return { needsEmail, isChecking, setNeedsEmail }
}
