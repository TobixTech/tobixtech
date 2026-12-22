"use client"

import { useEffect, useId, useRef, useState } from "react"
import { Mail, User, Phone, Sparkles, ArrowRight } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { getDeviceId, getLocalUserInfo, restoreUserProfile, saveUserInfo } from "@/lib/user-profile"

type SavedProfile = { email: string; name: string; whatsapp?: string }
type SubscriptionIssue = { canRetry: boolean; message: string }

const preferenceEndpoint = "/api/email/preferences"
const choiceButton = "min-h-12 w-full rounded-xl border border-cyan-500/45 bg-cyan-500/10 px-3 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-cyan-500/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 disabled:cursor-not-allowed disabled:opacity-50"

interface EmailGateModalProps {
  campusAccount?: boolean
  verifiedEmail?: string
  profileToEdit?: { email: string; name: string | null; whatsapp: string | null }
  onComplete: (info: { email: string; name?: string; whatsapp?: string }) => void
  context?: "ai_chat" | "booking" | "exam" | "general"
  accommodationName?: string
}

export function EmailGateModal({ onComplete, context = "general", accommodationName, profileToEdit, campusAccount=false, verifiedEmail }: EmailGateModalProps) {
  const [email, setEmail] = useState(profileToEdit?.email ?? verifiedEmail ?? "")
  const [resume,setResume]=useState(!!verifiedEmail&&!profileToEdit)
  const [cbtSelected, setCbtSelected] = useState(true)
  const [name, setName] = useState(profileToEdit?.name ?? "")
  const [whatsapp, setWhatsapp] = useState(profileToEdit?.whatsapp ?? "")
  const [step, setStep] = useState<"email" | "verify" | "details">(profileToEdit ? "details" : "email")
  const [otp, setOtp] = useState("")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [savedProfile, setSavedProfile] = useState<SavedProfile | null>(null)
  const [subscriptionIssue, setSubscriptionIssue] = useState<SubscriptionIssue | null>(null)
  const inFlight = useRef(false)
  const modalTitleId = useId()
  const modalDescriptionId = useId()
  const nameFieldId = useId()
  const phoneFieldId = useId()

  function begin() {
    if (inFlight.current) return false
    inFlight.current = true
    setSaving(true)
    setError("")
    return true
  }

  function finish() {
    inFlight.current = false
    setSaving(false)
  }

  // Pre-fill from any existing local data
  useEffect(() => {
    if (profileToEdit || verifiedEmail || campusAccount) return
    const existing = getLocalUserInfo()
    if (existing?.email) setEmail(existing.email)
  }, [profileToEdit,verifiedEmail,campusAccount])

  const validateEmail = (e: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)
  }

  const handleEmailSubmit = async () => {
    const normalizedEmail=email.trim().toLowerCase()
    if(!validateEmail(normalizedEmail)){setError("Enter a valid email address");return}
    if (!begin()) return
    try{
      const supabase=createClient()
      const {error}=await supabase.auth.signInWithOtp({email:normalizedEmail,options:{shouldCreateUser:true,emailRedirectTo:window.location.origin==="https://app.unibix.com.ng"?"https://app.unibix.com.ng/auth/callback":"https://tobixfuoye.com.ng/auth/callback"}})
      if(error)throw error
      setEmail(normalizedEmail)
      setStep("verify")
    }catch(e){setError(e instanceof Error?e.message:"Could not send verification code")}
    finally{finish()}
  }

  const handleExistingProfileVerify = async (existing=false) => {
    if(!existing&&!/^(?:\d{6}|\d{8})$/.test(otp)){setError("Enter the complete 6- or 8-digit code from your email");return}
    if (!begin()) return
    try{
      const supabase=createClient()
      if(existing){
        const {data:{user},error}=await supabase.auth.getUser()
        if(error||!user?.email_confirmed_at||user.is_anonymous||user.email!==verifiedEmail){
          setResume(false)
          throw new Error("Your session changed. Verify your email to continue.")
        }
      }else{
        const {error:authError}=await supabase.auth.verifyOtp({email,token:otp,type:"email"})
        if(authError)throw authError
      }
      const response=await fetch("/api/profile/lookup",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({deviceId:getDeviceId()})})
      const result=await response.json()
      if(!response.ok)throw new Error(result.error||"Could not restore profile")
      if(!result.exists){setName("");setWhatsapp("");setStep("details");return}
      const profile=result.profile as {id:string;email:string;name:string|null;whatsapp:string|null}
      restoreUserProfile(profile)
      if(!profile.name?.trim()) {
        setName("")
        setWhatsapp(profile.whatsapp ?? "")
        setStep("details")
        return
      }
      onComplete({email:profile.email,name:profile.name??undefined,whatsapp:profile.whatsapp??undefined})
    }catch(e){setError(e instanceof Error?e.message:"Verification failed")}
    finally{finish()}
  }

  // This helper is only reached by an explicit subscribe button, after the profile is saved.
  async function subscribeToCbt(profile: SavedProfile) {
    setSubscriptionIssue(null)
    try {
      const { data: { user }, error: authError } = await createClient().auth.getUser()
      if (authError || !user?.email_confirmed_at || user.email?.trim().toLowerCase() !== profile.email) {
        setSubscriptionIssue({ canRetry: false, message: "Your profile is saved. Sign in to the same account under Email preferences to change subscriptions." })
        return
      }
      const current = await fetch(preferenceEndpoint, { credentials: "same-origin", cache: "no-store" })
      if (!current.ok) throw new Error("Could not read your existing email preferences")
      const { preferences } = await current.json()
      if (typeof preferences?.cbt_updates !== "boolean") throw new Error("Unexpected preference response")
      if (preferences.cbt_updates === true && preferences.opted_in === true && preferences.consent_source === "student_opt_in") {
        onComplete(profile)
        return
      }
      // A new default row has every channel off and no consent source. Leave older
      // decisions alone; individual channels can be changed in Email preferences.
      if (preferences.consent_source) {
        setSubscriptionIssue({ canRetry: false, message: "Your profile is saved and your existing email preferences were kept. You can change them later under Email preferences." })
        return
      }
      const response = await fetch(preferenceEndpoint, {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ intent: "prompt_cbt_opt_in", opted_in: true, cbt_updates: true }),
      })
      if (response.status === 401) {
        setSubscriptionIssue({ canRetry: false, message: "Your profile is saved. Sign in to the same account under Email preferences to change subscriptions." })
        return
      }
      const outcome = await response.json().catch(() => null)
      if (!response.ok || outcome?.ok !== true) throw new Error("Could not save your CBT email choice")
      onComplete(profile)
    } catch {
      // The account was already saved. Don't roll it back or change consent on
      // an ambiguous response. A user-requested retry will first read preferences.
      setSubscriptionIssue({ canRetry: true, message: "Your profile is saved, but we couldn’t confirm your CBT email subscription." })
    }
  }

  async function handleComplete(subscribe: boolean) {
    const fullName = name.trim()
    if (!fullName) {
      setError("Enter your name to personalise your student profile.")
      return
    }
    if (!begin()) return
    try {
      const source = context === "ai_chat" ? "ai_chat" : context === "booking" ? "booking" : "modal"
      const profile: SavedProfile = { email: email.trim().toLowerCase(), name: fullName, whatsapp: whatsapp.trim() || undefined }
      const saved = await saveUserInfo(profile, source)
      if (!saved?.success) throw new Error("Unable to confirm your profile")
      setSavedProfile(profile)
      if (subscribe) await subscribeToCbt(profile)
      else onComplete(profile)
    } catch {
      setError("We couldn’t create your profile. Please try again.")
    } finally {
      finish()
    }
  }

  async function retrySubscription() {
    if (!savedProfile || !subscriptionIssue?.canRetry || !begin()) return
    try {
      await subscribeToCbt(savedProfile)
    } finally {
      finish()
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
        "Restore your profile when you sign in",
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
    exam: {
      title: "Save your exam progress",
      subtitle: "Connect your student profile to start this practice exam",
      emailLabel: "Your profile helps us:",
      benefits: [
        "Save your exam results",
        "Keep your learning progress together",
        "Show your review and topic breakdown",
      ],
    },
    general: {
      title: "Create or restore your profile",
      subtitle: "Verify your email to connect your TobixFuoye student account.",
      emailLabel: "Your student profile lets you:",
      benefits: [
        "Keep your study progress together",
        "Connect your saved student details",
        "Restore access with a secure code",
      ],
    },
  }

  const content = contextMessages[context]

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-4">
      <div role="dialog" aria-modal="true" aria-labelledby={modalTitleId} aria-describedby={modalDescriptionId} className="relative max-h-[calc(100dvh-1.5rem)] w-full max-w-md overflow-y-auto overscroll-contain rounded-2xl border border-slate-700/80 bg-slate-900 shadow-2xl">
        {/* Header gradient */}
        <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-cyan-500/10 to-transparent pointer-events-none" />
        
        <div className="relative p-6 pt-8">
          {/* Icon */}
          <div className="flex justify-center mb-4">
            <div className="p-3 rounded-2xl bg-gradient-to-br from-cyan-500/20 to-violet-500/20 border border-cyan-500/30">
              <Sparkles size={28} className="text-cyan-300" />
            </div>
          </div>

          {/* Title */}
          <h2 id={modalTitleId} className="text-xl font-semibold text-white text-center mb-1">
            {savedProfile ? "Your profile is ready" : step === "details" ? (profileToEdit ? "Update your profile" : "Create your profile") : campusAccount ? (step==="verify"?"Check your inbox":"Continue with TobixFUOYE") : content.title}
          </h2>
          <p id={modalDescriptionId} className="text-sm text-slate-400 text-center mb-6">
            {savedProfile ? "Your account and optional email settings are separate." : step === "details" ? (profileToEdit ? "Change the name shown on your student profile." : "Your email is verified. Add your name to finish.") : campusAccount ? (resume?"Confirm your signed-in student account to open UniBix.":step==="verify"?"Enter your email code to open UniBix.":"Use your TobixFUOYE email to bring your profile, CBT history and Plus access into UniBix.") : content.subtitle}
          </p>

          {savedProfile ? (
            <div className="space-y-3">
              {subscriptionIssue && <p role={subscriptionIssue.canRetry ? "alert" : "status"} className="rounded-xl border border-slate-700 bg-slate-950/60 p-3 text-sm leading-6 text-slate-200">{subscriptionIssue.message}</p>}
              {saving && !subscriptionIssue && <p role="status" className="text-sm text-slate-300">Saving your CBT email choice…</p>}
              {subscriptionIssue?.canRetry && <button type="button" disabled={saving} onClick={() => void retrySubscription()} className={choiceButton}>Retry CBT email subscription</button>}
              {subscriptionIssue && <button type="button" disabled={saving} onClick={() => onComplete(savedProfile)} className={choiceButton}>Continue to my profile</button>}
            </div>
          ) : step==="email" && resume ? (
            <div className="space-y-4">
              <p className="break-all rounded-xl border border-slate-700 p-4 text-center text-white">{verifiedEmail}</p>
              {error&&<p role="alert" className="text-sm text-red-300">{error}</p>}
              <button type="button" disabled={saving} className={choiceButton} onClick={()=>void handleExistingProfileVerify(true)}>{saving?"Connecting…":"Continue to UniBix"}</button>
              <button type="button" className="min-h-11 w-full text-sm text-cyan-200" disabled={saving} onClick={()=>{setEmail("");setResume(false);setError("")}}>Use another email</button>
            </div>
          ) : step === "email" ? (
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
                    onKeyDown={(e) => { if (e.key === "Enter") void handleEmailSubmit() }}
                    placeholder="you@email.com"
                    autoFocus
                    className="w-full bg-slate-950/60 border border-slate-700 rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/50 transition-colors"
                  />
                </div>
                {error && <p className="text-xs text-red-400 mt-1">{error}</p>}
              </div>

              {campusAccount ? <p className="rounded-xl bg-cyan-500/5 p-4 text-sm leading-6 text-slate-300">We’ll send a one-time code. If you already use TobixFUOYE, you won’t need to register again. New students can set up a profile after verification.</p> :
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
              </div>}

              <button
                onClick={() => void handleEmailSubmit()}
                disabled={saving}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-cyan-500/30 to-violet-500/30 hover:from-cyan-500/40 hover:to-violet-500/40 border border-cyan-500/50 text-white text-sm font-semibold transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {saving ? "Sending code…" : "Email me a code"} {!saving && <ArrowRight size={16} />}
              </button>

            </div>
          ) : step === "verify" ? (
            <div className="space-y-4">
              <p className="text-sm leading-6 text-slate-300 text-center">
                Enter the complete verification code sent to <strong>{email}</strong>.
                This confirms that you own the email address. No password required.
              </p>
              <label className="block text-xs font-medium text-slate-300">Verification code
                <input type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={8}
                  value={otp} onChange={e=>{setOtp(e.target.value.replace(/\D/g,""));setError("")}}
                  onKeyDown={e=>e.key==="Enter"&&void handleExistingProfileVerify()}
                  placeholder="000000" className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-center text-xl tracking-[.3em] text-white"/>
              </label>
              {error&&<p role="alert" className="text-xs text-red-400">{error}</p>}
              <button type="button" onClick={()=>void handleExistingProfileVerify()} disabled={saving||![6,8].includes(otp.length)}
                className="w-full rounded-xl border border-cyan-500/50 bg-cyan-500/20 py-3 text-sm font-semibold text-white disabled:opacity-50">
                {saving?"Verifying…":"Verify and continue"}
              </button>
              <button type="button" onClick={()=>{setOtp("");void handleEmailSubmit()}} disabled={saving}
                className="w-full py-2 text-xs text-cyan-300">Resend code</button>
              <button type="button" onClick={()=>{setStep("email");setOtp("");setError("")}} disabled={saving} className="w-full py-2 text-xs text-slate-400">Use another email</button>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Name */}
              <div>
                <label htmlFor={nameFieldId} className="block text-xs font-medium text-slate-300 mb-1.5">
                  Your full name
                </label>
                <div className="relative">
                  <User size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input
                    id={nameFieldId}
                    type="text"
                    value={name}
                    disabled={saving}
                    maxLength={120}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="First and last name"
                    autoComplete="name"
                    required
                    autoFocus
                    className="w-full bg-slate-950/60 border border-slate-700 rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/50 transition-colors"
                  />
                </div>
              </div>

              {/* WhatsApp */}
              <div>
                <label htmlFor={phoneFieldId} className="block text-xs font-medium text-slate-300 mb-1.5">
                  WhatsApp number (optional)
                </label>
                <div className="relative">
                  <Phone size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input
                    id={phoneFieldId}
                    type="tel"
                    value={whatsapp}
                    disabled={saving}
                    maxLength={40}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="08012345678"
                    className="w-full bg-slate-950/60 border border-slate-700 rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/50 transition-colors"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-cyan-500/25 bg-cyan-500/10 p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <label className="flex min-h-8 items-center gap-2 text-sm font-semibold text-slate-100">
                    <input type="checkbox" checked={cbtSelected} disabled={saving} onChange={e => setCbtSelected(e.target.checked)} className="h-4 w-4 accent-cyan-500" />
                    CBT and study emails
                  </label>
                  <span className="rounded-full border border-cyan-400/25 px-2 py-0.5 text-[10px] font-semibold text-cyan-200">Suggested · Optional</span>
                </div>
                <p className="mt-1.5 text-xs leading-5 text-slate-300">Get CBT practice and study updates. Nothing is subscribed until you click Opt in. You can unsubscribe any time.</p>
              </div>
              {error && <p role="alert" className="text-xs text-red-300">{error}</p>}

              <div className="grid gap-2 pt-1">
                <button type="button" onClick={() => void handleComplete(true)} disabled={saving || !cbtSelected} className={choiceButton}>
                  {saving ? "Saving…" : profileToEdit ? "Save profile and opt in" : "Create profile and opt in"}
                </button>
                <button type="button" onClick={() => void handleComplete(false)} disabled={saving} className={choiceButton}>
                  {saving ? "Saving…" : profileToEdit ? "Save profile without changing email settings" : "Create profile without emails"}
                </button>
                <button type="button" onClick={() => { setStep("email"); setOtp(""); setError("") }} disabled={saving}
                  className="min-h-11 rounded-lg px-3 text-sm text-slate-400 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-300">
                  Back
                </button>
              </div>

            </div>
          )}

          {/* Privacy note */}
          <p className="text-[10px] text-slate-600 text-center mt-4">
            Verification and essential service emails are separate from optional CBT emails.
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
    let mounted=true
    void createClient().auth.getUser().then(({data:{user}})=>{
      if(mounted){setNeedsEmail(!user?.email_confirmed_at);setIsChecking(false)}
    }).catch(()=>{if(mounted){setNeedsEmail(true);setIsChecking(false)}})
    return ()=>{mounted=false}
  }, [])

  return { needsEmail, isChecking, setNeedsEmail }
}
