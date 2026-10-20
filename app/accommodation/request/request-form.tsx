"use client"

import { useEffect, useState } from "react"
import { getLocalEmail, getLocalUserInfo, saveUserInfo } from "@/lib/user-profile"
import { saveAccommodationPreferences } from "@/lib/accommodation-preferences"
import {
  Loader2,
  CheckCircle2,
  AlertCircle,
  Home,
  Users,
  Wallet,
  MapPin,
  Calendar,
  ShieldCheck,
  Heart,
  ArrowRight,
} from "lucide-react"
import Link from "next/link"

// Static option lists. Keep these in sync with the API validators in
// /app/api/accommodation/request/route.ts.
const ROOM_TYPES: { value: string; label: string; hint: string }[] = [
  { value: "self_con", label: "Self-contained", hint: "Bedroom + private bathroom + kitchenette" },
  { value: "single", label: "Single room", hint: "One bedroom, shared bathroom" },
  { value: "shared", label: "Shared room", hint: "You share the bedroom with others" },
  { value: "en_suite", label: "En-suite", hint: "Bedroom with attached bathroom" },
  { value: "flat", label: "Whole flat / apartment", hint: "Multi-room private apartment" },
  { value: "any", label: "Anything in budget", hint: "Show me whatever fits" },
]

const AREAS = [
  "Oye campus gate",
  "Iworoko",
  "Ikole campus",
  "Ifaki",
  "Ado-Ekiti",
  "Anywhere near campus",
]

const GENDER = [
  { value: "no_preference", label: "No preference" },
  { value: "male", label: "Male only" },
  { value: "female", label: "Female only" },
  { value: "mixed", label: "Mixed is fine" },
]

const MOVE_IN = [
  { value: "this_month", label: "This month" },
  { value: "next_month", label: "Next month" },
  { value: "next_semester", label: "Next semester" },
  { value: "flexible", label: "Flexible" },
]

const MUST_HAVES = [
  { id: "water", label: "Steady water" },
  { id: "power", label: "24/7 power / generator" },
  { id: "security", label: "Security / fence / gate" },
  { id: "parking", label: "Parking space" },
  { id: "wifi", label: "WiFi" },
  { id: "kitchen", label: "Kitchen" },
  { id: "tiled", label: "Tiled / well-finished" },
  { id: "quiet", label: "Quiet area" },
]

interface RequestFormProps {
  variant?: "page" | "compact"
}

export default function RequestForm({ variant = "page" }: RequestFormProps) {
  const [fullName, setFullName] = useState("")
  const [whatsapp, setWhatsapp] = useState("")
  const [budgetMin, setBudgetMin] = useState("")
  const [budgetMax, setBudgetMax] = useState("")
  const [roomType, setRoomType] = useState("")
  const [area, setArea] = useState("")
  const [occupants, setOccupants] = useState<1 | 2 | 3 | 4 | null>(null)
  const [genderPref, setGenderPref] = useState("no_preference")
  const [moveIn, setMoveIn] = useState("flexible")
  const [openToRoommates, setOpenToRoommates] = useState(false)
  const [mustHaves, setMustHaves] = useState<string[]>([])
  const [notes, setNotes] = useState("")

  useEffect(() => {
    const profile = getLocalUserInfo()
    if (!profile) return
    if (profile.name) setFullName(profile.name)
    if (profile.whatsapp) setWhatsapp(profile.whatsapp)
  }, [])

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  function toggleMustHave(id: string) {
    setMustHaves((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    if (!occupants) {
      setError("Please tell us how many people will stay.")
      return
    }
    const min = Number(budgetMin)
    const max = Number(budgetMax)
    if (!Number.isFinite(min) || !Number.isFinite(max) || min < 0 || max < min) {
      setError("Please enter a valid budget range.")
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch("/api/accommodation/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName,
          whatsapp,
          budget_min: min,
          budget_max: max,
          room_type: roomType,
          area,
          occupants_pref: occupants,
          gender_pref: genderPref,
          move_in_window: moveIn,
          open_to_roommates: openToRoommates,
          must_haves: mustHaves,
          notes,
        }),
      })
      const json = await res.json()
      if (!res.ok || !json.ok) {
        setError(json.error ?? "Something went wrong. Please try again.")
        return
      }
      saveAccommodationPreferences({
        budgetMin: min,
        budgetMax: max,
        roomType,
        area,
        campus: /ikole/i.test(area) ? "ikole" : "oye",
        amenities: mustHaves,
      })
      const email = getLocalEmail()
      if (email) await saveUserInfo({ email, name: fullName.trim(), whatsapp: whatsapp.trim() }, "other")
      setSuccess(true)
    } catch {
      setError("Network error. Please try again.")
    } finally {
      setSubmitting(false)
    }
  }

  if (success) {
    return (
      <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-6 sm:p-8 text-center">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-emerald-500/15 mb-4">
          <CheckCircle2 className="w-6 h-6 text-emerald-400" />
        </div>
        <h2 className="text-lg sm:text-xl font-semibold text-foreground mb-2 text-balance">
          We&apos;ve got your request
        </h2>
        <p className="text-sm text-muted-foreground leading-relaxed mb-6 max-w-md mx-auto text-pretty">
          Tobix is now searching for hostels that match your budget and area. As soon as something fits, we&apos;ll
          reach out on WhatsApp.
        </p>
        <Link
          href="/accommodation"
          className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
        >
          Browse current listings
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    )
  }

  const sectionCls =
    variant === "compact"
      ? "space-y-4"
      : "rounded-2xl border border-border bg-card p-5 sm:p-6 space-y-5"

  const labelCls = "block text-xs font-medium text-muted-foreground mb-1.5"
  const inputCls =
    "w-full bg-background border border-border text-foreground rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-primary/60 transition-colors"

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Identity */}
      <div className={sectionCls}>
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">Who you are</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="full_name" className={labelCls}>
              Full name
            </label>
            <input
              id="full_name"
              required
              minLength={2}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Tobi Adeyemi"
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="whatsapp" className={labelCls}>
              WhatsApp number
            </label>
            <input
              id="whatsapp"
              required
              inputMode="tel"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              placeholder="+234 803 555 1234"
              className={inputCls}
            />
          </div>
        </div>
      </div>

      {/* Budget */}
      <div className={sectionCls}>
        <div className="flex items-center gap-2">
          <Wallet className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">Your budget (per year, NGN)</h3>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="budget_min" className={labelCls}>
              Minimum
            </label>
            <input
              id="budget_min"
              required
              inputMode="numeric"
              value={budgetMin}
              onChange={(e) => setBudgetMin(e.target.value.replace(/[^\d]/g, ""))}
              placeholder="80000"
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="budget_max" className={labelCls}>
              Maximum
            </label>
            <input
              id="budget_max"
              required
              inputMode="numeric"
              value={budgetMax}
              onChange={(e) => setBudgetMax(e.target.value.replace(/[^\d]/g, ""))}
              placeholder="180000"
              className={inputCls}
            />
          </div>
        </div>
      </div>

      {/* Room type + area */}
      <div className={sectionCls}>
        <div className="flex items-center gap-2">
          <Home className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">What you&apos;re looking for</h3>
        </div>
        <div>
          <label className={labelCls}>Room type</label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {ROOM_TYPES.map((rt) => {
              const active = roomType === rt.value
              return (
                <button
                  key={rt.value}
                  type="button"
                  onClick={() => setRoomType(rt.value)}
                  className={`text-left rounded-xl border px-3 py-2.5 transition-colors ${
                    active
                      ? "border-primary/60 bg-primary/10"
                      : "border-border bg-background hover:border-primary/40"
                  }`}
                >
                  <p
                    className={`text-sm font-medium ${active ? "text-primary" : "text-foreground"}`}
                  >
                    {rt.label}
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-0.5 leading-relaxed">
                    {rt.hint}
                  </p>
                </button>
              )
            })}
          </div>
        </div>
        <div>
          <label htmlFor="area" className={labelCls}>
            Preferred area / landmark
          </label>
          <div className="flex flex-wrap gap-1.5 mb-2">
            {AREAS.map((a) => (
              <button
                key={a}
                type="button"
                onClick={() => setArea(a)}
                className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${
                  area === a
                    ? "border-primary/60 bg-primary/10 text-primary"
                    : "border-border bg-background text-muted-foreground hover:border-primary/40"
                }`}
              >
                {a}
              </button>
            ))}
          </div>
          <input
            id="area"
            required
            value={area}
            onChange={(e) => setArea(e.target.value)}
            placeholder="Or type your own"
            className={inputCls}
          />
        </div>
      </div>

      {/* Occupants */}
      <div className={sectionCls}>
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">How many people will stay</h3>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {[
            { n: 1 as const, label: "Just me", sub: "Solo" },
            { n: 2 as const, label: "Me + 1", sub: "1 roommate" },
            { n: 3 as const, label: "Me + 2", sub: "2 roommates" },
            { n: 4 as const, label: "Me + 3", sub: "3 roommates" },
          ].map((o) => {
            const active = occupants === o.n
            return (
              <button
                key={o.n}
                type="button"
                onClick={() => setOccupants(o.n)}
                className={`rounded-xl border px-3 py-3 text-center transition-colors ${
                  active
                    ? "border-primary/60 bg-primary/10"
                    : "border-border bg-background hover:border-primary/40"
                }`}
              >
                <p
                  className={`text-sm font-semibold ${active ? "text-primary" : "text-foreground"}`}
                >
                  {o.label}
                </p>
                <p className="text-[11px] text-muted-foreground mt-0.5">{o.sub}</p>
              </button>
            )
          })}
        </div>

        {occupants && occupants > 1 && (
          <div>
            <label className={labelCls}>Roommate gender preference</label>
            <div className="flex flex-wrap gap-1.5">
              {GENDER.map((g) => (
                <button
                  key={g.value}
                  type="button"
                  onClick={() => setGenderPref(g.value)}
                  className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
                    genderPref === g.value
                      ? "border-primary/60 bg-primary/10 text-primary"
                      : "border-border bg-background text-muted-foreground hover:border-primary/40"
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <label className="flex items-start gap-3 cursor-pointer rounded-xl border border-border bg-background p-3 hover:border-primary/40 transition-colors">
          <input
            type="checkbox"
            checked={openToRoommates}
            onChange={(e) => setOpenToRoommates(e.target.checked)}
            className="mt-0.5 w-4 h-4 rounded border-border text-primary focus:ring-primary/40"
          />
          <span className="flex-1">
            <span className="flex items-center gap-1.5 text-sm font-medium text-foreground">
              <Heart className="w-3.5 h-3.5 text-primary" />
              I&apos;m open to being matched with a roommate
            </span>
            <span className="block text-xs text-muted-foreground mt-0.5 leading-relaxed">
              If checked, Tobix can pair you with another student who has similar budget and area.
            </span>
          </span>
        </label>
      </div>

      {/* Move-in + must-haves */}
      <div className={sectionCls}>
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">Timing & must-haves</h3>
        </div>
        <div>
          <label className={labelCls}>When do you want to move in?</label>
          <div className="flex flex-wrap gap-1.5">
            {MOVE_IN.map((m) => (
              <button
                key={m.value}
                type="button"
                onClick={() => setMoveIn(m.value)}
                className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
                  moveIn === m.value
                    ? "border-primary/60 bg-primary/10 text-primary"
                    : "border-border bg-background text-muted-foreground hover:border-primary/40"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className={labelCls}>Must-haves (pick any)</label>
          <div className="flex flex-wrap gap-1.5">
            {MUST_HAVES.map((m) => {
              const active = mustHaves.includes(m.id)
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => toggleMustHave(m.id)}
                  className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
                    active
                      ? "border-primary/60 bg-primary/10 text-primary"
                      : "border-border bg-background text-muted-foreground hover:border-primary/40"
                  }`}
                >
                  {m.label}
                </button>
              )
            })}
          </div>
        </div>
        <div>
          <label htmlFor="notes" className={labelCls}>
            Anything else? (optional)
          </label>
          <textarea
            id="notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g. Must be on second floor, no shared bathroom, close to gate B"
            rows={3}
            maxLength={1000}
            className={`${inputCls} resize-none leading-relaxed`}
          />
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/5 px-4 py-3">
          <AlertCircle className="w-4 h-4 text-rose-400 mt-0.5 flex-shrink-0" />
          <p className="text-xs text-rose-300 leading-relaxed">{error}</p>
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-primary text-primary-foreground font-semibold text-sm py-3 hover:bg-primary/90 transition-colors disabled:opacity-60"
      >
        {submitting ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            Sending…
          </>
        ) : (
          <>
            <MapPin className="w-4 h-4" />
            Submit my request
          </>
        )}
      </button>

      <p className="text-[11px] text-muted-foreground text-center leading-relaxed">
        We never share your number with landlords without your permission.
      </p>
    </form>
  )
}
