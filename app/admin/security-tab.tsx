"use client"

import { useState, useEffect } from "react"
import { Shield, KeyRound, Lock, Eye, EyeOff, Loader2, Check, AlertTriangle } from "lucide-react"

export function SecurityTab() {
  const [pinSetup, setPinSetup] = useState(false)
  const [checkingPin, setCheckingPin] = useState(true)
  
  // PIN verification state
  const [showPinVerify, setShowPinVerify] = useState(false)
  const [currentPin, setCurrentPin] = useState("")
  const [pinVerified, setPinVerified] = useState(false)
  const [pinError, setPinError] = useState("")
  const [pinLoading, setPinLoading] = useState(false)
  
  // Change access code state
  const [newAccessCode, setNewAccessCode] = useState("")
  const [existingAccessCode,setExistingAccessCode]=useState("")
  const [existingPin,setExistingPin]=useState("")
  const [showAccessCode, setShowAccessCode] = useState(false)
  const [accessCodeLoading, setAccessCodeLoading] = useState(false)
  const [accessCodeSuccess, setAccessCodeSuccess] = useState("")
  const [accessCodeError, setAccessCodeError] = useState("")
  
  // Change PIN state
  const [newPin, setNewPin] = useState("")
  const [confirmNewPin, setConfirmNewPin] = useState("")
  const [showNewPin, setShowNewPin] = useState(false)
  const [changePinLoading, setChangePinLoading] = useState(false)
  const [changePinSuccess, setChangePinSuccess] = useState("")
  const [changePinError, setChangePinError] = useState("")

  // Check if PIN is set up
  useEffect(() => {
    async function checkPinSetup() {
      try {
        const res = await fetch("/api/admin/settings-pin")
        const data = await res.json()
        setPinSetup(data.isSetup)
      } catch {
        setPinSetup(false)
      }
      setCheckingPin(false)
    }
    checkPinSetup()
  }, [])

  // Setup first PIN
  const handleSetupPin = async (e: React.FormEvent) => {
    e.preventDefault()
    setPinLoading(true)
    setPinError("")

    if (currentPin.length < 6) {
      setPinError("New PIN must be at least 6 digits")
      setPinLoading(false)
      return
    }

    try {
      const res = await fetch("/api/admin/settings-pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: currentPin, action: "setup" }),
      })
      const data = await res.json()

      if (!res.ok) {
        setPinError(data.error || "Setup failed")
        setPinLoading(false)
        return
      }

      setPinSetup(true)
      setPinVerified(true)
      setCurrentPin("")
    } catch {
      setPinError("Network error")
    }
    setPinLoading(false)
  }

  // Verify existing PIN
  const handleVerifyPin = async (e: React.FormEvent) => {
    e.preventDefault()
    setPinLoading(true)
    setPinError("")

    try {
      const res = await fetch("/api/admin/settings-pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: currentPin, action: "verify" }),
      })
      const data = await res.json()

      if (!res.ok) {
        setPinError(data.error || "Invalid PIN")
        setPinLoading(false)
        return
      }

      setPinVerified(true)
      setCurrentPin("")
    } catch {
      setPinError("Network error")
    }
    setPinLoading(false)
  }

  // Change access code
  const handleChangeAccessCode = async (e: React.FormEvent) => {
    e.preventDefault()
    setAccessCodeLoading(true)
    setAccessCodeError("")
    setAccessCodeSuccess("")

    if (newAccessCode.length < 10 || existingAccessCode.length < 6) {
      setAccessCodeError("Enter the current code and a new code of at least 10 characters")
      setAccessCodeLoading(false)
      return
    }

    try {
      // First verify PIN is still valid, then change code
      const res = await fetch("/api/admin/access-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: newAccessCode, currentCode:existingAccessCode, action: "change" }),
      })
      const data = await res.json()

      if (!res.ok) {
        setAccessCodeError(data.error || "Failed to change access code")
        setAccessCodeLoading(false)
        return
      }

      setAccessCodeSuccess("Access code changed successfully!")
      setExistingAccessCode("")
      setNewAccessCode("")
      setTimeout(() => setAccessCodeSuccess(""), 3000)
    } catch {
      setAccessCodeError("Network error")
    }
    setAccessCodeLoading(false)
  }

  // Change PIN
  const handleChangePin = async (e: React.FormEvent) => {
    e.preventDefault()
    setChangePinLoading(true)
    setChangePinError("")
    setChangePinSuccess("")

    if (newPin.length < 6 || existingPin.length < 4) {
      setChangePinError("Enter your current PIN and a new PIN of at least 6 digits")
      setChangePinLoading(false)
      return
    }

    if (newPin !== confirmNewPin) {
      setChangePinError("PINs do not match")
      setChangePinLoading(false)
      return
    }

    try {
      const res = await fetch("/api/admin/settings-pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: existingPin, action: "change", newPin }),
      })
      const data = await res.json()

      if (!res.ok) {
        setChangePinError(data.error || "Failed to change PIN")
        setChangePinLoading(false)
        return
      }

      setChangePinSuccess("Settings PIN changed successfully!")
      setExistingPin("")
      setNewPin("")
      setConfirmNewPin("")
      setTimeout(() => setChangePinSuccess(""), 3000)
    } catch {
      setChangePinError("Network error")
    }
    setChangePinLoading(false)
  }

  if (checkingPin) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 text-cyan-400 animate-spin" />
      </div>
    )
  }

  // First-time PIN setup
  if (!pinSetup) {
    return (
      <div className="max-w-lg mx-auto">
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-2xl p-8">
          <div className="flex items-center justify-center mb-6">
            <div className="w-16 h-16 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center">
              <KeyRound className="h-8 w-8 text-cyan-400" />
            </div>
          </div>
          
          <h2 className="text-white text-xl font-bold text-center mb-2">Set Up Settings PIN</h2>
          <p className="text-slate-400 text-sm text-center mb-6">
            Create a PIN to protect sensitive admin settings. You will need this PIN to change the access code or other security settings.
          </p>

          <form onSubmit={handleSetupPin} className="space-y-4">
            {pinError && (
              <div className="bg-rose-500/10 border border-rose-500/30 text-rose-400 text-sm px-4 py-3 rounded-xl">
                {pinError}
              </div>
            )}

            <div>
              <label className="block text-slate-300 text-sm font-medium mb-2">Create Settings PIN</label>
              <input
                type="password"
                value={currentPin}
                onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, "").slice(0, 8))}
                required
                minLength={4}
                placeholder="Minimum 4 digits"
                className="w-full bg-slate-800/60 border border-slate-700 text-white placeholder-slate-500 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-cyan-400/60 transition-colors text-center text-2xl tracking-widest"
              />
            </div>

            <button
              type="submit"
              disabled={pinLoading || currentPin.length < 6}
              className="w-full bg-cyan-500 hover:bg-cyan-400 disabled:bg-slate-700 disabled:text-slate-500 text-slate-900 font-bold py-3 rounded-xl transition-colors text-sm flex items-center justify-center gap-2"
            >
              {pinLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Setting up...
                </>
              ) : (
                <>
                  <Shield className="h-4 w-4" /> Set PIN
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    )
  }

  // PIN verification required
  if (!pinVerified) {
    return (
      <div className="max-w-lg mx-auto">
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-2xl p-8">
          <div className="flex items-center justify-center mb-6">
            <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center">
              <Lock className="h-8 w-8 text-amber-400" />
            </div>
          </div>
          
          <h2 className="text-white text-xl font-bold text-center mb-2">Enter Settings PIN</h2>
          <p className="text-slate-400 text-sm text-center mb-6">
            Enter your settings PIN to access security settings.
          </p>

          <form onSubmit={handleVerifyPin} className="space-y-4">
            {pinError && (
              <div className="bg-rose-500/10 border border-rose-500/30 text-rose-400 text-sm px-4 py-3 rounded-xl">
                {pinError}
              </div>
            )}

            <div>
              <input
                type="password"
                value={currentPin}
                onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, "").slice(0, 8))}
                required
                placeholder="Enter PIN"
                className="w-full bg-slate-800/60 border border-slate-700 text-white placeholder-slate-500 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-cyan-400/60 transition-colors text-center text-2xl tracking-widest"
              />
            </div>

            <button
              type="submit"
              disabled={pinLoading || currentPin.length < 4}
              className="w-full bg-cyan-500 hover:bg-cyan-400 disabled:bg-slate-700 disabled:text-slate-500 text-slate-900 font-bold py-3 rounded-xl transition-colors text-sm flex items-center justify-center gap-2"
            >
              {pinLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Verifying...
                </>
              ) : (
                <>
                  <Shield className="h-4 w-4" /> Verify PIN
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    )
  }

  // Security settings (PIN verified)
  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
          <Check className="h-5 w-5 text-emerald-400" />
        </div>
        <div>
          <h2 className="text-white text-lg font-bold">Security Settings</h2>
          <p className="text-slate-400 text-sm">PIN verified. You can now manage security settings.</p>
        </div>
      </div>

      {/* Change Access Code */}
      <div className="bg-slate-800/50 border border-slate-700/50 rounded-2xl p-6">
        <div className="flex items-center gap-3 mb-4">
          <KeyRound className="h-5 w-5 text-cyan-400" />
          <h3 className="text-white font-bold">Change Login Access Code</h3>
        </div>
        <p className="text-slate-400 text-sm mb-4">
          This code is required to access the login page. Anyone without this code cannot even see the login form.
        </p>

        <form onSubmit={handleChangeAccessCode} className="space-y-4">
          {accessCodeError && (
            <div className="bg-rose-500/10 border border-rose-500/30 text-rose-400 text-sm px-4 py-3 rounded-xl">
              {accessCodeError}
            </div>
          )}
          {accessCodeSuccess && (
            <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-sm px-4 py-3 rounded-xl">
              {accessCodeSuccess}
            </div>
          )}

          <label className="block text-sm text-slate-300">Current access code
            <input type="password" value={existingAccessCode} onChange={e=>setExistingAccessCode(e.target.value)}
              autoComplete="current-password" minLength={6} required
              className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-3 text-white"/>
          </label>
          <div>
            <label className="block text-slate-300 text-sm font-medium mb-2">New Access Code</label>
            <div className="relative">
              <input
                type={showAccessCode ? "text" : "password"}
                value={newAccessCode}
                onChange={(e) => setNewAccessCode(e.target.value)}
                required
                minLength={10}
                placeholder="Minimum 10 characters"
                className="w-full bg-slate-800/60 border border-slate-700 text-white placeholder-slate-500 rounded-xl px-4 py-3 pr-12 text-sm focus:outline-none focus:border-cyan-400/60 transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowAccessCode(!showAccessCode)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
              >
                {showAccessCode ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={accessCodeLoading || newAccessCode.length < 10 || existingAccessCode.length < 6}
            className="bg-cyan-500 hover:bg-cyan-400 disabled:bg-slate-700 disabled:text-slate-500 text-slate-900 font-bold py-2.5 px-6 rounded-xl transition-colors text-sm flex items-center gap-2"
          >
            {accessCodeLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Saving...
              </>
            ) : (
              "Change Access Code"
            )}
          </button>
        </form>
      </div>

      {/* Change Settings PIN */}
      <div className="bg-slate-800/50 border border-slate-700/50 rounded-2xl p-6">
        <div className="flex items-center gap-3 mb-4">
          <Lock className="h-5 w-5 text-amber-400" />
          <h3 className="text-white font-bold">Change Settings PIN</h3>
        </div>
        <p className="text-slate-400 text-sm mb-4">
          This PIN is required to access this security settings page. All admins share the same PIN.
        </p>

        <form onSubmit={handleChangePin} className="space-y-4">
          {changePinError && (
            <div className="bg-rose-500/10 border border-rose-500/30 text-rose-400 text-sm px-4 py-3 rounded-xl">
              {changePinError}
            </div>
          )}
          {changePinSuccess && (
            <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-sm px-4 py-3 rounded-xl">
              {changePinSuccess}
            </div>
          )}

          <label className="block text-sm text-slate-300">Current PIN
            <input type="password" inputMode="numeric" value={existingPin} onChange={e=>setExistingPin(e.target.value.replace(/\D/g,"").slice(0,8))}
              required minLength={4} className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-3 text-white"/>
          </label>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-300 text-sm font-medium mb-2">New PIN</label>
              <input
                type={showNewPin ? "text" : "password"}
                value={newPin}
                onChange={(e) => setNewPin(e.target.value.replace(/\D/g, "").slice(0, 8))}
                required
                minLength={6}
                placeholder="Min 6 digits"
                className="w-full bg-slate-800/60 border border-slate-700 text-white placeholder-slate-500 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-cyan-400/60 transition-colors text-center tracking-widest"
              />
            </div>
            <div>
              <label className="block text-slate-300 text-sm font-medium mb-2">Confirm PIN</label>
              <input
                type={showNewPin ? "text" : "password"}
                value={confirmNewPin}
                onChange={(e) => setConfirmNewPin(e.target.value.replace(/\D/g, "").slice(0, 8))}
                required
                minLength={6}
                placeholder="Repeat PIN"
                className="w-full bg-slate-800/60 border border-slate-700 text-white placeholder-slate-500 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-cyan-400/60 transition-colors text-center tracking-widest"
              />
            </div>
          </div>

          <div className="flex items-center gap-4">
            <button
              type="submit"
              disabled={changePinLoading || newPin.length < 6 || existingPin.length < 4 || newPin !== confirmNewPin}
              className="bg-amber-500 hover:bg-amber-400 disabled:bg-slate-700 disabled:text-slate-500 text-slate-900 font-bold py-2.5 px-6 rounded-xl transition-colors text-sm flex items-center gap-2"
            >
              {changePinLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Saving...
                </>
              ) : (
                "Change PIN"
              )}
            </button>
            <label className="flex items-center gap-2 text-slate-400 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={showNewPin}
                onChange={(e) => setShowNewPin(e.target.checked)}
                className="rounded"
              />
              Show PIN
            </label>
          </div>
        </form>
      </div>

      {/* Warning */}
      <div className="bg-amber-500/5 border border-amber-500/20 rounded-2xl p-4 flex items-start gap-3">
        <AlertTriangle className="h-5 w-5 text-amber-400 flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-amber-400 text-sm font-medium">Important Security Notice</p>
          <p className="text-slate-400 text-xs mt-1">
            If you forget both your access code and settings PIN, you will need to reset them directly in the database. 
            Store these credentials securely.
          </p>
        </div>
      </div>
    </div>
  )
}
