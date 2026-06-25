"use client"

import { useState } from "react"
import Link from "next/link"
import { Building2, Loader2, Mail, Lock, ArrowRight, ShieldCheck } from "lucide-react"

type Step = "email" | "set-pin" | "login"

/**
 * Email + PIN gate for the partner dashboard.
 *
 * Flow:
 *  1. Lister enters the email they listed their hostel with.
 *  2. We check whether they already have a PIN.
 *     - No PIN  -> "set-pin" (create one).
 *     - Has PIN -> "login" (enter it).
 *  3. On success we receive the partner_token and hand it up to the dashboard,
 *     which persists it and loads their listings + chats.
 */
export function ListerLogin({ onAuthed }: { onAuthed: (token: string) => void }) {
  const [step, setStep] = useState<Step>("email")
  const [email, setEmail] = useState("")
  const [pin, setPin] = useState("")
  const [pin2, setPin2] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function call(action: string, extra: Record<string, unknown> = {}) {
    const res = await fetch("/api/lister/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, email, ...extra }),
    })
    return res.json()
  }

  async function handleEmail() {
    setError(null)
    if (!email.includes("@")) return setError("Enter a valid email")
    setBusy(true)
    try {
      const data = await call("check")
      if (!data.exists) {
        setError(data.error ?? "No listing found for this email.")
      } else {
        setStep(data.hasPin ? "login" : "set-pin")
      }
    } catch {
      setError("Something went wrong. Try again.")
    } finally {
      setBusy(false)
    }
  }

  async function handleSetPin() {
    setError(null)
    if (!/^\d{4,6}$/.test(pin)) return setError("PIN must be 4–6 digits")
    if (pin !== pin2) return setError("PINs do not match")
    setBusy(true)
    try {
      const data = await call("set", { pin })
      if (data.ok && data.token) onAuthed(data.token)
      else setError(data.error ?? "Could not set PIN.")
    } catch {
      setError("Something went wrong. Try again.")
    } finally {
      setBusy(false)
    }
  }

  async function handleLogin() {
    setError(null)
    if (!/^\d{4,6}$/.test(pin)) return setError("Enter your 4–6 digit PIN")
    setBusy(true)
    try {
      const data = await call("login", { pin })
      if (data.ok && data.token) onAuthed(data.token)
      else setError(data.error ?? "Incorrect PIN.")
    } catch {
      setError("Something went wrong. Try again.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="min-h-screen bg-[#060b14] flex items-center justify-center px-4">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <Building2 size={40} className="text-cyan-400 mx-auto mb-3" />
          <h1 className="text-white font-bold text-xl mb-2">Lister Login</h1>
          <p className="text-slate-400 text-sm">
            {step === "email" && "Enter the email you used to list your hostel."}
            {step === "set-pin" && "Create a PIN to secure your account."}
            {step === "login" && "Enter your PIN to access your dashboard."}
          </p>
        </div>

        <div className="bg-slate-900/60 border border-slate-700/50 rounded-2xl p-6 space-y-4">
          {error && (
            <div className="bg-red-500/10 border border-red-400/20 rounded-xl p-3 text-red-400 text-sm text-center">
              {error}
            </div>
          )}

          {/* Email (always visible, locked after step 1) */}
          <div>
            <label className="text-slate-400 text-xs mb-1.5 block">Email</label>
            <div className="relative">
              <Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="email"
                value={email}
                disabled={step !== "email"}
                onChange={(e) => setEmail(e.target.value.trim())}
                onKeyDown={(e) => e.key === "Enter" && step === "email" && handleEmail()}
                placeholder="you@example.com"
                className="w-full bg-slate-800/60 border border-slate-700/60 text-white placeholder-slate-600 rounded-xl pl-9 pr-4 py-3 text-sm focus:outline-none focus:border-cyan-400/60 disabled:opacity-60"
              />
            </div>
          </div>

          {step === "email" && (
            <button
              onClick={handleEmail}
              disabled={busy || !email}
              className="w-full bg-cyan-500 hover:bg-cyan-400 disabled:opacity-60 text-slate-900 font-semibold py-3 rounded-xl text-sm transition-colors flex items-center justify-center gap-2"
            >
              {busy ? <Loader2 size={15} className="animate-spin" /> : <ArrowRight size={15} />}
              Continue
            </button>
          )}

          {step === "set-pin" && (
            <>
              <div>
                <label className="text-slate-400 text-xs mb-1.5 block">Create PIN (4–6 digits)</label>
                <div className="relative">
                  <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input
                    type="password"
                    inputMode="numeric"
                    value={pin}
                    onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    placeholder="••••"
                    className="w-full bg-slate-800/60 border border-slate-700/60 text-white placeholder-slate-600 rounded-xl pl-9 pr-4 py-3 text-sm tracking-widest focus:outline-none focus:border-cyan-400/60"
                  />
                </div>
              </div>
              <div>
                <label className="text-slate-400 text-xs mb-1.5 block">Confirm PIN</label>
                <div className="relative">
                  <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input
                    type="password"
                    inputMode="numeric"
                    value={pin2}
                    onChange={(e) => setPin2(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    onKeyDown={(e) => e.key === "Enter" && handleSetPin()}
                    placeholder="••••"
                    className="w-full bg-slate-800/60 border border-slate-700/60 text-white placeholder-slate-600 rounded-xl pl-9 pr-4 py-3 text-sm tracking-widest focus:outline-none focus:border-cyan-400/60"
                  />
                </div>
              </div>
              <button
                onClick={handleSetPin}
                disabled={busy}
                className="w-full bg-cyan-500 hover:bg-cyan-400 disabled:opacity-60 text-slate-900 font-semibold py-3 rounded-xl text-sm transition-colors flex items-center justify-center gap-2"
              >
                {busy ? <Loader2 size={15} className="animate-spin" /> : <ShieldCheck size={15} />}
                Secure My Account
              </button>
            </>
          )}

          {step === "login" && (
            <>
              <div>
                <label className="text-slate-400 text-xs mb-1.5 block">PIN</label>
                <div className="relative">
                  <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input
                    type="password"
                    inputMode="numeric"
                    value={pin}
                    autoFocus
                    onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    onKeyDown={(e) => e.key === "Enter" && handleLogin()}
                    placeholder="••••"
                    className="w-full bg-slate-800/60 border border-slate-700/60 text-white placeholder-slate-600 rounded-xl pl-9 pr-4 py-3 text-sm tracking-widest focus:outline-none focus:border-cyan-400/60"
                  />
                </div>
              </div>
              <button
                onClick={handleLogin}
                disabled={busy}
                className="w-full bg-cyan-500 hover:bg-cyan-400 disabled:opacity-60 text-slate-900 font-semibold py-3 rounded-xl text-sm transition-colors flex items-center justify-center gap-2"
              >
                {busy ? <Loader2 size={15} className="animate-spin" /> : <ArrowRight size={15} />}
                Log In
              </button>
            </>
          )}

          <div className="text-center pt-1">
            <Link href="/list-hostel" className="text-slate-500 hover:text-cyan-400 text-xs transition-colors">
              New here? List your hostel
            </Link>
          </div>
        </div>
      </div>
    </main>
  )
}
