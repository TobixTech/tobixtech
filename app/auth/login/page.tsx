"use client"

import { hasTrustedAdminRole } from "@/lib/admin-role"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"
import Image from "next/image"
import { Shield, Lock, Eye, EyeOff, Loader2, KeyRound } from "lucide-react"

type Stage = "loading" | "setup" | "gate" | "login"

export default function AdminLoginPage() {
  const [stage, setStage] = useState<Stage>("loading")
  const [accessCode, setAccessCode] = useState("")
  const [showCode, setShowCode] = useState(false)
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const router = useRouter()

  // Check if access code is set up on mount
  useEffect(() => {
    async function checkSetup() {
      try {
        const res = await fetch("/api/admin/access-code")
        const data = await res.json()
        if (data.isSetup) {
          setStage("gate")
        } else {
          setStage("setup")
        }
      } catch {
        setStage("gate")
      }
    }
    checkSetup()
  }, [])

  // Handle first-time setup
  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError("")

    if (accessCode.length < 6) {
      setError("Access code must be at least 6 characters")
      setLoading(false)
      return
    }

    try {
      const res = await fetch("/api/admin/access-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: accessCode, action: "setup" }),
      })
      const data = await res.json()

      if (!res.ok) {
        setError(data.error || "Setup failed")
        setLoading(false)
        return
      }

      setAccessCode("")
      setStage("login")
    } catch {
      setError("Network error. Please try again.")
    }
    setLoading(false)
  }

  // Handle access code verification
  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError("")

    try {
      const res = await fetch("/api/admin/access-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: accessCode, action: "verify" }),
      })
      const data = await res.json()

      if (!res.ok) {
        setError(data.error || "Invalid code")
        setLoading(false)
        return
      }

      setAccessCode("")
      setStage("login")
    } catch {
      setError("Network error. Please try again.")
    }
    setLoading(false)
  }

  // Handle login
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError("")

    const supabase = createClient()
    const { data, error: authError } = await supabase.auth.signInWithPassword({ email, password })

    if (authError) {
      setError(authError.message)
      setLoading(false)
      return
    }

    const isAdmin = hasTrustedAdminRole(data.user)
    if (!isAdmin) {
      await supabase.auth.signOut()
      setError("Access denied. Admin credentials required.")
      setLoading(false)
      return
    }

    router.push("/admin")
    router.refresh()
  }

  // Loading state
  if (stage === "loading") {
    return (
      <div className="min-h-screen bg-[#080d17] flex items-center justify-center">
        <Loader2 className="h-8 w-8 text-cyan-400 animate-spin" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#080d17] flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Image
              src="https://qostiwggpzrf0n5i.public.blob.vercel-storage.com/1002834394-dmIxWDzCRXfYkPAI0aJxHDDrEtbN24.jpg"
              alt="Tobix Tech Logo"
              width={44}
              height={44}
              className="rounded-xl object-cover"
            />
            <div className="flex items-center gap-1.5 font-bold text-xl">
              <span className="text-white">TobixTech</span>
              <span className="text-cyan-400 text-base">x</span>
              <span className="text-cyan-400">FUOYE</span>
            </div>
          </div>
          
          {stage === "setup" && (
            <>
              <h1 className="text-white text-2xl font-bold">First-Time Setup</h1>
              <p className="text-slate-400 text-sm mt-1">Create your secret access code to protect this page</p>
            </>
          )}
          {stage === "gate" && (
            <>
              <h1 className="text-white text-2xl font-bold">Restricted Area</h1>
              <p className="text-slate-400 text-sm mt-1">Enter the secret access code to continue</p>
            </>
          )}
          {stage === "login" && (
            <>
              <h1 className="text-white text-2xl font-bold">Admin Dashboard</h1>
              <p className="text-slate-400 text-sm mt-1">Sign in with your admin credentials</p>
            </>
          )}
        </div>

        {/* First-time Setup */}
        {stage === "setup" && (
          <form onSubmit={handleSetup} className="bg-slate-900/60 border border-slate-700/50 rounded-2xl p-8 space-y-5">
            <div className="flex items-center justify-center mb-4">
              <div className="w-16 h-16 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center">
                <KeyRound className="h-8 w-8 text-cyan-400" />
              </div>
            </div>
            
            <div className="bg-amber-500/10 border border-amber-500/30 text-amber-400 text-sm px-4 py-3 rounded-xl">
              <strong>Important:</strong> This code will be required every time someone tries to access this login page. 
              Remember it or store it safely - you will need it!
            </div>

            {error && (
              <div className="bg-rose-500/10 border border-rose-500/30 text-rose-400 text-sm px-4 py-3 rounded-xl">
                {error}
              </div>
            )}

            <div>
              <label className="block text-slate-300 text-sm font-medium mb-2">Create Secret Access Code</label>
              <div className="relative">
                <input
                  type={showCode ? "text" : "password"}
                  value={accessCode}
                  onChange={(e) => setAccessCode(e.target.value)}
                  required
                  minLength={6}
                  placeholder="Minimum 6 characters"
                  className="w-full bg-slate-800/60 border border-slate-700 text-white placeholder-slate-500 rounded-xl px-4 py-3 pr-12 text-sm focus:outline-none focus:border-cyan-400/60 focus:ring-1 focus:ring-cyan-400/30 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowCode(!showCode)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                >
                  {showCode ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
              <p className="text-slate-500 text-xs mt-2">Use letters, numbers, and symbols for a stronger code</p>
            </div>

            <button
              type="submit"
              disabled={loading || accessCode.length < 6}
              className="w-full bg-cyan-500 hover:bg-cyan-400 disabled:bg-slate-700 disabled:text-slate-500 text-slate-900 font-bold py-3 rounded-xl transition-colors text-sm flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Setting up...
                </>
              ) : (
                <>
                  <Shield className="h-4 w-4" /> Set Access Code
                </>
              )}
            </button>
          </form>
        )}

        {/* Access Code Gate */}
        {stage === "gate" && (
          <form onSubmit={handleVerifyCode} className="bg-slate-900/60 border border-slate-700/50 rounded-2xl p-8 space-y-5">
            <div className="flex items-center justify-center mb-4">
              <div className="w-16 h-16 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center">
                <Lock className="h-8 w-8 text-rose-400" />
              </div>
            </div>

            {error && (
              <div className="bg-rose-500/10 border border-rose-500/30 text-rose-400 text-sm px-4 py-3 rounded-xl">
                {error}
              </div>
            )}

            <div>
              <label className="block text-slate-300 text-sm font-medium mb-2">Secret Access Code</label>
              <div className="relative">
                <input
                  type={showCode ? "text" : "password"}
                  value={accessCode}
                  onChange={(e) => setAccessCode(e.target.value)}
                  required
                  placeholder="Enter your secret code"
                  className="w-full bg-slate-800/60 border border-slate-700 text-white placeholder-slate-500 rounded-xl px-4 py-3 pr-12 text-sm focus:outline-none focus:border-cyan-400/60 focus:ring-1 focus:ring-cyan-400/30 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowCode(!showCode)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                >
                  {showCode ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !accessCode}
              className="w-full bg-cyan-500 hover:bg-cyan-400 disabled:bg-slate-700 disabled:text-slate-500 text-slate-900 font-bold py-3 rounded-xl transition-colors text-sm flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Verifying...
                </>
              ) : (
                <>
                  <Shield className="h-4 w-4" /> Verify Access
                </>
              )}
            </button>
          </form>
        )}

        {/* Login Form */}
        {stage === "login" && (
          <form onSubmit={handleLogin} className="bg-slate-900/60 border border-slate-700/50 rounded-2xl p-8 space-y-5">
            <div className="flex items-center justify-center mb-4">
              <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
                <Shield className="h-8 w-8 text-emerald-400" />
              </div>
            </div>

            <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-sm px-4 py-3 rounded-xl text-center">
              Access code verified. Please sign in.
            </div>

            {error && (
              <div className="bg-rose-500/10 border border-rose-500/30 text-rose-400 text-sm px-4 py-3 rounded-xl">
                {error}
              </div>
            )}

            <div>
              <label className="block text-slate-300 text-sm font-medium mb-2">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="admin@tobixtech.com"
                className="w-full bg-slate-800/60 border border-slate-700 text-white placeholder-slate-500 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-cyan-400/60 focus:ring-1 focus:ring-cyan-400/30 transition-colors"
              />
            </div>

            <div>
              <label className="block text-slate-300 text-sm font-medium mb-2">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="Your password"
                className="w-full bg-slate-800/60 border border-slate-700 text-white placeholder-slate-500 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-cyan-400/60 focus:ring-1 focus:ring-cyan-400/30 transition-colors"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-cyan-500 hover:bg-cyan-400 disabled:bg-slate-700 disabled:text-slate-500 text-slate-900 font-bold py-3 rounded-xl transition-colors text-sm flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Signing in...
                </>
              ) : (
                "Sign In"
              )}
            </button>
          </form>
        )}

        <p className="text-center text-slate-600 text-xs mt-6">
          Tobix Tech Admin Portal — Authorized Access Only
        </p>
      </div>
    </div>
  )
}
