"use client"

import { useState, Suspense } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import Image from "next/image"

function SignUpForm() {
  const router = useRouter()
  const params = useSearchParams()
  const next = params.get("next") || "/talk"

  const [email, setEmail] = useState("")
  const [displayName, setDisplayName] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [info, setInfo] = useState("")

  async function handleSignUp(e: React.FormEvent) {
    e.preventDefault()
    setError("")
    setInfo("")
    setLoading(true)

    if (password.length < 6) {
      setError("Password must be at least 6 characters.")
      setLoading(false)
      return
    }
    if (!displayName.trim()) {
      setError("Add a display name (this is what shows on your comments).")
      setLoading(false)
      return
    }

    const supabase = createClient()
    const redirectUrl =
      process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL ??
      `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`

    const { data, error: err } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: redirectUrl,
        data: { display_name: displayName.trim().slice(0, 60) },
      },
    })

    if (err) {
      setError(err.message)
      setLoading(false)
      return
    }

    // If email confirmation is enabled, there's no session yet.
    if (data.session) {
      router.push(next)
      router.refresh()
    } else {
      setInfo(
        "Check your inbox for a confirmation email. Click the link to verify, then come back and sign in.",
      )
    }
    setLoading(false)
  }

  return (
    <div className="min-h-screen bg-[#080d17] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="text-center mb-7">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Image
              src="/tobix-logo.jpg"
              alt="Tobix Tech"
              width={42}
              height={42}
              className="rounded-xl object-cover"
            />
            <div className="flex items-center gap-1.5 font-bold text-lg">
              <span className="text-white">Talk to</span>
              <span className="text-cyan-400">Tobix</span>
            </div>
          </div>
          <h1 className="text-white text-2xl font-bold">Create your account</h1>
          <p className="text-slate-400 text-xs mt-1">
            Free — needed only to comment & like. Reading is open to everyone.
          </p>
        </div>

        <form
          onSubmit={handleSignUp}
          className="bg-slate-900/60 border border-slate-700/50 rounded-2xl p-7 space-y-4"
        >
          {error && (
            <div className="bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs px-3.5 py-2.5 rounded-xl">
              {error}
            </div>
          )}
          {info && (
            <div className="bg-cyan-400/10 border border-cyan-400/30 text-cyan-300 text-xs px-3.5 py-2.5 rounded-xl">
              {info}
            </div>
          )}

          <div>
            <label className="block text-slate-300 text-xs font-medium mb-1.5">
              Display name <span className="text-slate-500">(shown on comments)</span>
            </label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              required
              placeholder="e.g. Tunde A. — JAMB candidate"
              maxLength={60}
              className="w-full bg-slate-800/60 border border-slate-700 text-white placeholder-slate-500 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-cyan-400/60"
            />
          </div>

          <div>
            <label className="block text-slate-300 text-xs font-medium mb-1.5">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="you@gmail.com"
              className="w-full bg-slate-800/60 border border-slate-700 text-white placeholder-slate-500 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-cyan-400/60"
            />
          </div>

          <div>
            <label className="block text-slate-300 text-xs font-medium mb-1.5">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              placeholder="At least 6 characters"
              className="w-full bg-slate-800/60 border border-slate-700 text-white placeholder-slate-500 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-cyan-400/60"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-cyan-400 hover:bg-cyan-300 disabled:bg-slate-700 disabled:text-slate-500 text-[#080d17] font-bold py-2.5 rounded-xl transition-colors text-sm"
          >
            {loading ? "Creating account..." : "Create account"}
          </button>

          <p className="text-center text-slate-500 text-xs pt-2">
            Already have one?{" "}
            <Link
              href={`/auth/login?next=${encodeURIComponent(next)}`}
              className="text-cyan-400 hover:text-cyan-300 font-medium"
            >
              Sign in
            </Link>
          </p>
        </form>
      </div>
    </div>
  )
}

export default function SignUpPage() {
  return (
    <Suspense fallback={null}>
      <SignUpForm />
    </Suspense>
  )
}
