"use client"

import { useState, useEffect } from "react"
import { Mail, User, Phone, Sparkles, ArrowRight } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { getDeviceId, getLocalUserInfo, restoreUserProfile, saveUserInfo } from "@/lib/user-profile"

interface EmailGateModalProps {
  onComplete: (info: { email: string; name?: string; whatsapp?: string }) => void
  context?: "ai_chat" | "booking" | "exam" | "general"
  accommodationName?: string
}

export function EmailGateModal({ onComplete, context = "general", accommodationName }: EmailGateModalProps) {
  const [email, setEmail] = useState("")
  const [name, setName] = useState("")
  const [whatsapp, setWhatsapp] = useState("")
  const [step, setStep] = useState<"email" | "verify" | "details">("email")
  const [otp, setOtp] = useState("")
  const [marketingOptIn,setMarketingOptIn]=useState(false)
  const [cbtReminders,setCbtReminders]=useState(false)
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

  const handleEmailSubmit = async () => {
    const normalizedEmail=email.trim().toLowerCase()
    if(!validateEmail(normalizedEmail)){setError("Enter a valid email address");return}
    setSaving(true);setError("")
    try{
      const supabase=createClient()
      const {error}=await supabase.auth.signInWithOtp({email:normalizedEmail,options:{shouldCreateUser:true,emailRedirectTo:"https://tobixfuoye.com.ng/auth/callback"}})
      if(error)throw error
      setEmail(normalizedEmail)
      setStep("verify")
    }catch(e){setError(e instanceof Error?e.message:"Could not send verification code")}
    finally{setSaving(false)}
  }

  const handleExistingProfileVerify = async () => {
    if(!/^\d{6,8}$/.test(otp)){setError("Enter the complete 6- or 8-digit code from your email");return}
    setSaving(true);setError("")
    try{
      const supabase=createClient()
      const {error:authError}=await supabase.auth.verifyOtp({email,token:otp,type:"email"})
      if(authError)throw authError
      const response=await fetch("/api/profile/lookup",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({deviceId:getDeviceId()})})
      const result=await response.json()
      if(!response.ok)throw new Error(result.error||"Could not restore profile")
      if(!result.exists){setStep("details");return}
      const profile=result.profile as {id:string;email:string;name:string|null;whatsapp:string|null}
      restoreUserProfile(profile)
      onComplete({email:profile.email,name:profile.name??undefined,whatsapp:profile.whatsapp??undefined})
    }catch(e){setError(e instanceof Error?e.message:"Verification failed")}
    finally{setSaving(false)}
  }

  const handleComplete = async () => {
    const fullName = name.trim()
    if (!fullName) {
      setError("Enter your name to personalize your student profile.")
      return
    }
    setSaving(true)
    try {
      const source = context === "ai_chat" ? "ai_chat" : context === "booking" ? "booking" : "modal"
      await saveUserInfo({ email, name: fullName, whatsapp: whatsapp || undefined }, source)
      if(marketingOptIn||cbtReminders){
        const preferenceResponse=await fetch("/api/email/preferences",{method:"POST",headers:{"Content-Type":"application/json"},
          body:JSON.stringify({opted_in:marketingOptIn,cbt_updates:cbtReminders})})
        if(!preferenceResponse.ok)throw new Error("Could not save notification preferences")
      }
      onComplete({ email, name: fullName, whatsapp: whatsapp || undefined })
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
                    onKeyDown={(e) => { if (e.key === "Enter") void handleEmailSubmit() }}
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
                  value={otp} onChange={e=>{setOtp(e.target.value.replace(/\\D/g,""));setError("")}}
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
              <button type="button" onClick={()=>{setStep("email");setOtp("");setError("")}} className="w-full py-2 text-xs text-slate-400">Use another email</button>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-xs text-slate-400 text-center">
                Your email is verified. Tell us what you would like to be called.
              </p>

              {/* Name */}
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Your full name
                </label>
                <div className="relative">
                  <User size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="First and last name"
                    autoComplete="name"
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

              <div className="space-y-3 rounded-xl border border-slate-700 bg-slate-950/50 p-3">
                <label className="flex items-start gap-2 text-xs leading-5 text-slate-300"><input type="checkbox" className="mt-1 accent-cyan-400" checked={cbtReminders} onChange={e=>setCbtReminders(e.target.checked)}/>
                  Email me optional CBT revision reminders and study updates 📚</label>
                <label className="flex items-start gap-2 text-xs leading-5 text-slate-300"><input type="checkbox" className="mt-1 accent-cyan-400" checked={marketingOptIn} onChange={e=>setMarketingOptIn(e.target.checked)}/>
                  Send me TobixFuoye announcements, news and occasional offers 💌</label>
                <p className="text-[11px] text-slate-500">Both choices are optional. Unsubscribe or change preferences at any time.</p>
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

            </div>
          )}

          {/* Privacy note */}
          <p className="text-[10px] text-slate-600 text-center mt-4">
            Your email is used for account verification and essential service messages. Marketing updates require separate consent.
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
