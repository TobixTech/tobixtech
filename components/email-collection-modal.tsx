"use client"

import { useState, useEffect } from "react"
import { X, Mail, Sparkles, Bell } from "lucide-react"
import { collectEmail, getOrCreateProfile, shouldShowEmailModal } from "@/lib/user-profile"

type Variant = "default" | "accommodation" | "admission" | "ai"

interface EmailCollectionModalProps {
  variant?: Variant
  accommodationName?: string
  onClose?: () => void
  onSuccess?: (email: string) => void
  forceShow?: boolean
}

const variantConfig: Record<Variant, {
  title: string
  subtitle: string
  icon: typeof Mail
  buttonText: string
  source: "modal" | "notify_me" | "admission" | "ai_chat"
}> = {
  default: {
    title: "Stay in the loop",
    subtitle: "Get notified about accommodation deals, admission updates, and important FUOYE news.",
    icon: Bell,
    buttonText: "Keep me updated",
    source: "modal",
  },
  accommodation: {
    title: "Get notified",
    subtitle: "We'll email you when prices drop or new apartments matching your interests become available.",
    icon: Bell,
    buttonText: "Notify me",
    source: "notify_me",
  },
  admission: {
    title: "Email my results",
    subtitle: "Get your screening score and admission chances sent to your inbox.",
    icon: Mail,
    buttonText: "Send my results",
    source: "admission",
  },
  ai: {
    title: "Save our chat",
    subtitle: "Get a copy of our conversation and future updates from Tobix.",
    icon: Sparkles,
    buttonText: "Save to email",
    source: "ai_chat",
  },
}

export function EmailCollectionModal({
  variant = "default",
  accommodationName,
  onClose,
  onSuccess,
  forceShow = false,
}: EmailCollectionModalProps) {
  const [show, setShow] = useState(forceShow)
  const [email, setEmail] = useState("")
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState("")
  const [dismissed, setDismissed] = useState(false)

  const config = variantConfig[variant]

  useEffect(() => {
    if (forceShow) {
      setShow(true)
      return
    }

    // Check if should show based on engagement
    const checkShow = async () => {
      // Don't show if recently dismissed
      const lastDismissed = localStorage.getItem("tbx_email_dismissed")
      if (lastDismissed) {
        const hoursSince = (Date.now() - Number(lastDismissed)) / (1000 * 60 * 60)
        if (hoursSince < 24) return // Don't show for 24 hours after dismiss
      }

      const profile = await getOrCreateProfile()
      if (shouldShowEmailModal(profile)) {
        // Small delay before showing
        setTimeout(() => setShow(true), 2000)
      }
    }

    checkShow()
  }, [forceShow])

  const handleClose = () => {
    setShow(false)
    setDismissed(true)
    localStorage.setItem("tbx_email_dismissed", String(Date.now()))
    onClose?.()
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim() || loading) return

    // Basic email validation
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Please enter a valid email address")
      return
    }

    setLoading(true)
    setError("")

    try {
      const result = await collectEmail(email, config.source, {
        trigger: variant === "accommodation" ? `notify_${accommodationName}` : variant,
      })

      if (result.success) {
        setSuccess(true)
        onSuccess?.(email)
        // Auto-close after success
        setTimeout(() => {
          setShow(false)
          onClose?.()
        }, 2000)
      }
    } catch {
      setError("Something went wrong. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  if (!show || dismissed) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={handleClose}
      />

      {/* Modal */}
      <div className="relative w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900/95 p-6 shadow-xl animate-in fade-in zoom-in-95 duration-200">
        {/* Close button */}
        <button
          onClick={handleClose}
          className="absolute top-4 right-4 p-1 text-slate-500 hover:text-slate-300 transition-colors"
        >
          <X size={18} />
        </button>

        {/* Icon */}
        <div className="mb-4 flex justify-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-cyan-500/10 border border-cyan-500/20">
            <config.icon size={24} className="text-cyan-400" />
          </div>
        </div>

        {/* Content */}
        <div className="text-center mb-6">
          <h3 className="text-lg font-semibold text-white mb-2">{config.title}</h3>
          <p className="text-sm text-slate-400">
            {accommodationName 
              ? config.subtitle.replace("your interests", accommodationName)
              : config.subtitle}
          </p>
        </div>

        {success ? (
          <div className="text-center py-4">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm">
              <Sparkles size={16} />
              <span>You&apos;re all set!</span>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your@email.com"
                className="w-full bg-slate-950/60 border border-slate-700 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/50 transition-colors"
                autoFocus
              />
              {error && (
                <p className="mt-2 text-xs text-red-400">{error}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading || !email.trim()}
              className="w-full px-4 py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 disabled:cursor-not-allowed text-slate-900 font-medium text-sm transition-colors"
            >
              {loading ? "..." : config.buttonText}
            </button>

            <p className="text-xs text-slate-500 text-center">
              No spam, ever. Unsubscribe anytime.
            </p>
          </form>
        )}
      </div>
    </div>
  )
}

// Hook to trigger email collection modal
export function useEmailCollection() {
  const [showModal, setShowModal] = useState(false)
  const [variant, setVariant] = useState<Variant>("default")
  const [accommodationName, setAccommodationName] = useState<string>()

  const trigger = (v: Variant = "default", accomName?: string) => {
    setVariant(v)
    setAccommodationName(accomName)
    setShowModal(true)
  }

  const Modal = showModal ? (
    <EmailCollectionModal
      variant={variant}
      accommodationName={accommodationName}
      forceShow
      onClose={() => setShowModal(false)}
    />
  ) : null

  return { trigger, Modal }
}
