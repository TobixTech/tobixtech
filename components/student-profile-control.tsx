"use client"

import { useEffect, useRef, useState } from "react"
import { CheckCircle2, ChevronDown, Loader2, UserRound } from "lucide-react"
import { EmailGateModal } from "@/components/email-gate-modal"
import { ensureProfile, getDeviceId, getLocalEmail, getLocalUserInfo } from "@/lib/user-profile"

type StudentProfile = {
  email: string
  name: string | null
  whatsapp: string | null
}

export function StudentProfileControl({ pageKey }: { pageKey: "exam-practice" | "study-resources" }) {
  const [profile, setProfile] = useState<StudentProfile | null>(null)
  const [profileId, setProfileId] = useState<string | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let active = true
    const initialize = async () => {
      const email = getLocalEmail()
      const details = getLocalUserInfo()
      if (email) {
        setProfile({ email, name: details?.name ?? null, whatsapp: details?.whatsapp ?? null })
        try {
          const tracked = await ensureProfile()
          if (active && tracked) setProfileId(tracked.id)
          else if (active) setError("Your profile details are saved on this device, but profile sync did not complete.")
        } catch (profileError) {
          if (active) setError(profileError instanceof Error ? profileError.message : "Unable to load your saved profile.")
        }
      } else {
        try {
          const key = `tbx-profile-prompted-${pageKey}`
          if (!window.sessionStorage.getItem(key)) {
            window.sessionStorage.setItem(key, "1")
            setModalOpen(true)
          }
        } catch {
          setModalOpen(true)
        }
      }
      try {
        getDeviceId()
      } catch (deviceError) {
        if (active) setError(deviceError instanceof Error ? deviceError.message : "Unable to initialize this device profile.")
      }
      if (active) setLoading(false)
    }
    void initialize()
    return () => { active = false }
  }, [pageKey])

  useEffect(() => {
    if (!menuOpen) return
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setMenuOpen(false)
    }
    document.addEventListener("pointerdown", closeOnOutsideClick)
    return () => document.removeEventListener("pointerdown", closeOnOutsideClick)
  }, [menuOpen])

  const onProfileSaved = async (details: { email: string; name?: string; whatsapp?: string }) => {
    setProfile({ email: details.email.trim().toLowerCase(), name: details.name ?? null, whatsapp: details.whatsapp ?? null })
    setModalOpen(false)
    setError("")
    const tracked = await ensureProfile()
    if (!tracked) throw new Error("Your profile was saved, but could not be loaded. Please reopen the profile menu to retry.")
    setProfileId(tracked.id)
  }

  const initials = profile?.name?.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase()
    || profile?.email.slice(0, 1).toUpperCase()

  return (
    <div ref={rootRef} className="relative z-40">
      <button
        type="button"
        onClick={() => {
          setError("")
          if (!profile) setModalOpen(true)
          else setMenuOpen(value => !value)
        }}
        aria-label={profile ? `Student profile for ${profile.name || profile.email}` : "Create your student profile"}
        aria-expanded={menuOpen}
        className="inline-flex h-10 items-center gap-2 rounded-full border border-cyan-500/25 bg-white/90 px-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-cyan-500 hover:text-cyan-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-500 dark:bg-slate-900/90 dark:text-slate-200 dark:hover:text-cyan-200"
      >
        {loading ? <Loader2 size={17} className="animate-spin text-cyan-600 dark:text-cyan-300" /> : profile ? (
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-cyan-400 text-[10px] font-bold text-slate-950">{initials}</span>
        ) : <UserRound size={17} className="text-cyan-700 dark:text-cyan-300" />}
        <span className="hidden sm:inline">{profile?.name?.split(/\s+/)[0] || (profile ? "My profile" : "Create profile")}</span>
        {profile && <ChevronDown size={14} className={`transition-transform ${menuOpen ? "rotate-180" : ""}`} />}
      </button>

      {menuOpen && profile && (
        <div className="absolute right-0 top-full mt-2 w-72 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl dark:border-slate-700 dark:bg-slate-900">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-cyan-100 text-cyan-800 dark:bg-cyan-400/15 dark:text-cyan-200">
              {initials || <UserRound size={18} />}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">{profile.name || "Student profile"}</p>
              <p className="mt-0.5 break-all text-xs text-slate-500 dark:text-slate-400">{profile.email}</p>
            </div>
          </div>
          {profileId ? (
            <p className="mt-3 flex items-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-300"><CheckCircle2 size={14} /> Saved student profile connected</p>
          ) : (
            <button type="button" onClick={async () => {
              setLoading(true)
              try {
                const tracked = await ensureProfile()
                if (!tracked) throw new Error("Unable to load your saved profile.")
                setProfileId(tracked.id)
                setError("")
              } catch (profileError) {
                setError(profileError instanceof Error ? profileError.message : "Unable to load your saved profile.")
              } finally {
                setLoading(false)
              }
            }} className="mt-3 text-xs font-semibold text-cyan-800 underline underline-offset-4 dark:text-cyan-300">
              Retry profile connection
            </button>
          )}
          {error && <p role="alert" className="mt-2 text-xs text-rose-600 dark:text-rose-300">{error}</p>}
          <button type="button" onClick={() => { setMenuOpen(false); setModalOpen(true) }} className="mt-4 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-cyan-500 hover:text-cyan-800 dark:border-slate-700 dark:text-slate-200 dark:hover:text-cyan-200">
            Update profile
          </button>
        </div>
      )}

      {modalOpen && (
        <EmailGateModal
          context="general"
          onComplete={details => {
            void onProfileSaved(details).catch(profileError => {
              setError(profileError instanceof Error ? profileError.message : "Unable to load your saved profile.")
              setMenuOpen(true)
            })
          }}
          onSkip={() => setModalOpen(false)}
        />
      )}
    </div>
  )
}
