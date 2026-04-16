"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Building2, ArrowLeft, CheckCircle, Loader2, ChevronRight, User, Users, GraduationCap, Lock } from "lucide-react"

const AMENITY_OPTIONS = [
  "Water Supply", "Electricity (NEPA)", "Solar / Generator",
  "Security", "Wi-Fi", "Kitchen", "Bathroom (Private)", "Bathroom (Shared)",
  "Parking", "Fence/Gate", "Wardrobe", "Ceiling Fan", "Air Conditioning",
]

const HOSTEL_TYPES = ["Single Room", "Self-Contain", "Room & Parlour", "Mini Flat", "Shared Room"]

const LISTER_TYPES = [
  { value: "owner", label: "Property Owner", desc: "I own the hostel/property", Icon: User },
  { value: "agent", label: "Agent / Manager", desc: "I manage properties on behalf of owners", Icon: Users },
  { value: "student", label: "Student Subletter", desc: "I have a spare space in my accommodation", Icon: GraduationCap },
]

function generateToken(): string {
  return crypto.randomUUID()
}

function getOrCreatePartnerToken(): string {
  const existing = localStorage.getItem("tobix_partner_token")
  if (existing) return existing
  const token = generateToken()
  localStorage.setItem("tobix_partner_token", token)
  return token
}

export default function ListHostelPage() {
  const router = useRouter()
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [loading, setLoading] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [partnerToken, setPartnerToken] = useState<string | null>(null)
  const [hasExistingProfile, setHasExistingProfile] = useState(false)
  const [checkingProfile, setCheckingProfile] = useState(true)
  const [listingsOpen, setListingsOpen] = useState<boolean | null>(null)

  const [form, setForm] = useState({
    applicant_name: "",
    applicant_email: "",
    applicant_phone: "",
    lister_type: "owner",
    hostel_name: "",
    location: "",
    type: "",
    min_price: "",
    max_price: "",
    rooms_available: "",
    landlord_whatsapp: "",
    description: "",
    amenities: [] as string[],
  })
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    const token = getOrCreatePartnerToken()
    setPartnerToken(token)
    // Check listings open status AND existing profile in parallel
    Promise.all([
      fetch("/api/site-settings/listings-open").then((r) => r.json()).catch(() => ({ open: true })),
      fetch(`/api/hostel-partner/profile?token=${token}`).then((r) => r.ok).catch(() => false),
    ]).then(([settings, hasProfile]) => {
      setListingsOpen(settings.open !== false)
      setHasExistingProfile(hasProfile as boolean)
    }).finally(() => setCheckingProfile(false))
  }, [])

  function set(key: keyof typeof form, value: string) {
    setForm((p) => ({ ...p, [key]: value }))
    setErrors((p) => ({ ...p, [key]: "" }))
  }

  function toggleAmenity(a: string) {
    setForm((p) => ({
      ...p,
      amenities: p.amenities.includes(a)
        ? p.amenities.filter((x) => x !== a)
        : [...p.amenities, a],
    }))
  }

  function validateStep1() {
    const e: Record<string, string> = {}
    if (!form.applicant_name.trim()) e.applicant_name = "Name is required"
    if (!form.applicant_email.trim() || !/\S+@\S+\.\S+/.test(form.applicant_email))
      e.applicant_email = "Valid email required"
    if (!form.applicant_phone.trim()) e.applicant_phone = "Phone number required"
    setErrors(e)
    return Object.keys(e).length === 0
  }

  function validateStep2() {
    const e: Record<string, string> = {}
    if (!form.hostel_name.trim()) e.hostel_name = "Hostel name required"
    if (!form.location.trim()) e.location = "Location required"
    if (!form.type) e.type = "Select a hostel type"
    if (!form.min_price || isNaN(Number(form.min_price))) e.min_price = "Enter minimum price"
    if (!form.max_price || isNaN(Number(form.max_price))) e.max_price = "Enter maximum price"
    if (!form.rooms_available || isNaN(Number(form.rooms_available))) e.rooms_available = "Enter number of rooms"
    if (!form.landlord_whatsapp.trim()) e.landlord_whatsapp = "WhatsApp number required"
    setErrors(e)
    return Object.keys(e).length === 0
  }

  async function handleSubmit() {
    setLoading(true)
    try {
      const res = await fetch("/api/hostel-partner/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          min_price: Number(form.min_price),
          max_price: Number(form.max_price),
          rooms_available: Number(form.rooms_available),
          partner_token: partnerToken,
          lister_type: form.lister_type,
        }),
      })
      const data = await res.json()
      if (res.ok && data.id) {
        setSubmitted(true)
      } else {
        alert(data.error ?? "Submission failed. Please try again.")
      }
    } catch {
      alert("Network error. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  // Loading state while checking profile
  if (checkingProfile) {
    return (
      <main className="min-h-screen bg-[#060b14] flex items-center justify-center">
        <Loader2 size={28} className="text-cyan-400 animate-spin" />
      </main>
    )
  }

  // Listings are currently closed by admin
  if (listingsOpen === false) {
    return (
      <main className="min-h-screen bg-[#060b14] flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-slate-900/60 border border-red-500/30 rounded-2xl p-8 text-center">
          <div className="w-16 h-16 bg-red-500/10 border border-red-400/30 rounded-full flex items-center justify-center mx-auto mb-5">
            <Lock size={32} className="text-red-400" />
          </div>
          <h1 className="text-white font-bold text-xl mb-2">Listings Temporarily Closed</h1>
          <p className="text-slate-400 text-sm leading-relaxed mb-6">
            We are not accepting new hostel listing applications at this time. Please check back soon or contact us on WhatsApp for more information.
          </p>
          <Link
            href="/"
            className="inline-block bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold py-3 px-6 rounded-xl text-sm transition-colors"
          >
            Back to Home
          </Link>
        </div>
      </main>
    )
  }

  // Device already has a profile — redirect them to dashboard
  if (hasExistingProfile && !submitted) {
    return (
      <main className="min-h-screen bg-[#060b14] flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-slate-900/60 border border-slate-700/50 rounded-2xl p-8 text-center">
          <div className="w-16 h-16 bg-cyan-500/10 border border-cyan-400/30 rounded-full flex items-center justify-center mx-auto mb-5">
            <Building2 size={32} className="text-cyan-400" />
          </div>
          <h1 className="text-white font-bold text-xl mb-2">You already have a profile</h1>
          <p className="text-slate-400 text-sm leading-relaxed mb-6">
            This device is linked to an existing partner profile. Go to your dashboard to check status,
            add more listings, or chat with admin.
          </p>
          <div className="flex flex-col gap-2">
            <Link
              href={`/partner/dashboard?token=${partnerToken}`}
              className="w-full bg-cyan-500 hover:bg-cyan-400 text-slate-900 font-semibold py-3 rounded-xl text-sm transition-colors text-center"
            >
              Go to My Dashboard
            </Link>
            <button
              onClick={() => setHasExistingProfile(false)}
              className="w-full bg-slate-800 hover:bg-slate-700 text-slate-400 py-3 rounded-xl text-sm transition-colors"
            >
              List another hostel anyway
            </button>
          </div>
        </div>
      </main>
    )
  }

  if (submitted) {
    return (
      <main className="min-h-screen bg-[#060b14] flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-slate-900/60 border border-slate-700/50 rounded-2xl p-8 text-center">
          <div className="w-16 h-16 bg-green-500/10 border border-green-400/30 rounded-full flex items-center justify-center mx-auto mb-5">
            <CheckCircle size={32} className="text-green-400" />
          </div>
          <h1 className="text-white font-bold text-xl mb-2">Application Submitted!</h1>
          <p className="text-slate-400 text-sm leading-relaxed mb-6">
            Your hostel listing application has been received. Our team will review it within 24-48 hours.
            You will be notified via email at <span className="text-cyan-400">{form.applicant_email}</span>.
          </p>
          <p className="text-slate-500 text-xs mb-6">
            Your partner profile is saved to this device — you can always return to your dashboard from this browser.
          </p>
          <div className="flex flex-col gap-2">
            <Link
              href={`/partner/dashboard?token=${partnerToken}`}
              className="w-full bg-cyan-500 hover:bg-cyan-400 text-slate-900 font-semibold py-3 rounded-xl text-sm transition-colors text-center"
            >
              Go to Partner Dashboard
            </Link>
            <Link
              href="/accommodation"
              className="w-full bg-slate-800 hover:bg-slate-700 text-slate-300 py-3 rounded-xl text-sm transition-colors text-center"
            >
              Browse Accommodation
            </Link>
          </div>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-[#060b14] pb-20">
      {/* Header */}
      <div className="border-b border-slate-800/60 bg-[#060b14]/80 sticky top-0 z-10 backdrop-blur-sm">
        <div className="max-w-2xl mx-auto px-4 py-4 flex items-center gap-3">
          <Link href="/" className="text-slate-400 hover:text-white transition-colors">
            <ArrowLeft size={18} />
          </Link>
          <div className="flex items-center gap-2">
            <Building2 size={18} className="text-cyan-400" />
            <span className="font-semibold text-white text-sm">List Your Hostel</span>
          </div>
          <span className="ml-auto text-xs text-slate-500">Step {step} of 3</span>
        </div>
        <div className="h-0.5 bg-slate-800">
          <div
            className="h-full bg-cyan-400 transition-all duration-500"
            style={{ width: `${(step / 3) * 100}%` }}
          />
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 pt-8">
        {/* Hero — Step 1 only */}
        {step === 1 && (
          <div className="mb-8">
            <h1 className="text-2xl font-bold text-white text-balance mb-2">Earn by listing your hostel</h1>
            <p className="text-slate-400 text-sm leading-relaxed">
              Tobix acts as the middle man — students find your listing, connect via WhatsApp, and you get verified tenants.
              Open to property owners, agents, and students subletting spare space.
            </p>
            <div className="grid grid-cols-3 gap-3 mt-5">
              {[
                { title: "Apply", desc: "Submit your hostel details" },
                { title: "Review", desc: "Admin approves in 24-48hrs" },
                { title: "Connect", desc: "Students reach you on WhatsApp" },
              ].map((s, i) => (
                <div key={i} className="bg-slate-900/60 border border-slate-700/40 rounded-xl p-3 text-center">
                  <div className="w-6 h-6 bg-cyan-500/20 text-cyan-400 rounded-full flex items-center justify-center text-xs font-bold mx-auto mb-1.5">
                    {i + 1}
                  </div>
                  <p className="text-white text-xs font-semibold">{s.title}</p>
                  <p className="text-slate-500 text-xs mt-0.5">{s.desc}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Step 1: Contact Info + Lister Type */}
        {step === 1 && (
          <div className="space-y-4">
            <h2 className="text-white font-semibold text-base">Who are you?</h2>
            <div className="grid grid-cols-3 gap-2">
              {LISTER_TYPES.map(({ value, label, desc, Icon }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => set("lister_type", value)}
                  className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border text-center transition-colors ${
                    form.lister_type === value
                      ? "bg-cyan-500/10 border-cyan-400/50 text-cyan-300"
                      : "bg-slate-900/60 border-slate-700/50 text-slate-400 hover:border-slate-500"
                  }`}
                >
                  <Icon size={18} />
                  <span className="text-xs font-semibold">{label}</span>
                  <span className="text-[10px] text-slate-500 hidden sm:block">{desc}</span>
                </button>
              ))}
            </div>

            <h2 className="text-white font-semibold text-base pt-2">Your Contact Details</h2>
            <div>
              <label className="text-slate-400 text-xs mb-1.5 block">Full Name *</label>
              <input
                value={form.applicant_name}
                onChange={(e) => set("applicant_name", e.target.value)}
                placeholder="Ikeh Dominion"
                className="w-full bg-slate-900/60 border border-slate-700/60 text-white placeholder-slate-600 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-cyan-400/60"
              />
              {errors.applicant_name && <p className="text-red-400 text-xs mt-1">{errors.applicant_name}</p>}
            </div>
            <div>
              <label className="text-slate-400 text-xs mb-1.5 block">Email Address *</label>
              <input
                type="email"
                value={form.applicant_email}
                onChange={(e) => set("applicant_email", e.target.value)}
                placeholder="you@example.com"
                className="w-full bg-slate-900/60 border border-slate-700/60 text-white placeholder-slate-600 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-cyan-400/60"
              />
              {errors.applicant_email && <p className="text-red-400 text-xs mt-1">{errors.applicant_email}</p>}
            </div>
            <div>
              <label className="text-slate-400 text-xs mb-1.5 block">Phone Number *</label>
              <input
                value={form.applicant_phone}
                onChange={(e) => set("applicant_phone", e.target.value)}
                placeholder="08012345678"
                className="w-full bg-slate-900/60 border border-slate-700/60 text-white placeholder-slate-600 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-cyan-400/60"
              />
              {errors.applicant_phone && <p className="text-red-400 text-xs mt-1">{errors.applicant_phone}</p>}
            </div>
            <button
              onClick={() => { if (validateStep1()) setStep(2) }}
              className="w-full bg-cyan-500 hover:bg-cyan-400 text-slate-900 font-semibold py-3 rounded-xl text-sm transition-colors flex items-center justify-center gap-2 mt-2"
            >
              Continue <ChevronRight size={16} />
            </button>
          </div>
        )}

        {/* Step 2: Hostel Details */}
        {step === 2 && (
          <div className="space-y-4">
            <h2 className="text-white font-semibold text-base">Hostel Details</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="text-slate-400 text-xs mb-1.5 block">Hostel Name *</label>
                <input
                  value={form.hostel_name}
                  onChange={(e) => set("hostel_name", e.target.value)}
                  placeholder="e.g. Sunshine Hostel"
                  className="w-full bg-slate-900/60 border border-slate-700/60 text-white placeholder-slate-600 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-cyan-400/60"
                />
                {errors.hostel_name && <p className="text-red-400 text-xs mt-1">{errors.hostel_name}</p>}
              </div>
              <div className="sm:col-span-2">
                <label className="text-slate-400 text-xs mb-1.5 block">Location / Address *</label>
                <input
                  value={form.location}
                  onChange={(e) => set("location", e.target.value)}
                  placeholder="e.g. Oye-Ekiti, near FUOYE gate"
                  className="w-full bg-slate-900/60 border border-slate-700/60 text-white placeholder-slate-600 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-cyan-400/60"
                />
                {errors.location && <p className="text-red-400 text-xs mt-1">{errors.location}</p>}
              </div>
              <div>
                <label className="text-slate-400 text-xs mb-1.5 block">Type *</label>
                <select
                  value={form.type}
                  onChange={(e) => set("type", e.target.value)}
                  className="w-full bg-slate-900/60 border border-slate-700/60 text-white rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-cyan-400/60 appearance-none cursor-pointer"
                >
                  <option value="">Select type</option>
                  {HOSTEL_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
                {errors.type && <p className="text-red-400 text-xs mt-1">{errors.type}</p>}
              </div>
              <div>
                <label className="text-slate-400 text-xs mb-1.5 block">Rooms Available *</label>
                <input
                  type="number"
                  value={form.rooms_available}
                  onChange={(e) => set("rooms_available", e.target.value)}
                  placeholder="e.g. 10"
                  className="w-full bg-slate-900/60 border border-slate-700/60 text-white placeholder-slate-600 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-cyan-400/60"
                />
                {errors.rooms_available && <p className="text-red-400 text-xs mt-1">{errors.rooms_available}</p>}
              </div>
              <div>
                <label className="text-slate-400 text-xs mb-1.5 block">Min Price (NGN/yr) *</label>
                <input
                  type="number"
                  value={form.min_price}
                  onChange={(e) => set("min_price", e.target.value)}
                  placeholder="e.g. 50000"
                  className="w-full bg-slate-900/60 border border-slate-700/60 text-white placeholder-slate-600 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-cyan-400/60"
                />
                {errors.min_price && <p className="text-red-400 text-xs mt-1">{errors.min_price}</p>}
              </div>
              <div>
                <label className="text-slate-400 text-xs mb-1.5 block">Max Price (NGN/yr) *</label>
                <input
                  type="number"
                  value={form.max_price}
                  onChange={(e) => set("max_price", e.target.value)}
                  placeholder="e.g. 80000"
                  className="w-full bg-slate-900/60 border border-slate-700/60 text-white placeholder-slate-600 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-cyan-400/60"
                />
                {errors.max_price && <p className="text-red-400 text-xs mt-1">{errors.max_price}</p>}
              </div>
              <div className="sm:col-span-2">
                <label className="text-slate-400 text-xs mb-1.5 block">WhatsApp Number for Bookings *</label>
                <input
                  value={form.landlord_whatsapp}
                  onChange={(e) => set("landlord_whatsapp", e.target.value)}
                  placeholder="08012345678"
                  className="w-full bg-slate-900/60 border border-slate-700/60 text-white placeholder-slate-600 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-cyan-400/60"
                />
                {errors.landlord_whatsapp && <p className="text-red-400 text-xs mt-1">{errors.landlord_whatsapp}</p>}
              </div>
              <div className="sm:col-span-2">
                <label className="text-slate-400 text-xs mb-1.5 block">Description (optional)</label>
                <textarea
                  value={form.description}
                  onChange={(e) => set("description", e.target.value)}
                  placeholder="Describe your hostel — features, proximity to campus, etc."
                  rows={3}
                  className="w-full bg-slate-900/60 border border-slate-700/60 text-white placeholder-slate-600 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-cyan-400/60 resize-none"
                />
              </div>
            </div>
            <div className="flex gap-3 mt-2">
              <button
                onClick={() => setStep(1)}
                className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-300 py-3 rounded-xl text-sm transition-colors"
              >
                Back
              </button>
              <button
                onClick={() => { if (validateStep2()) setStep(3) }}
                className="flex-1 bg-cyan-500 hover:bg-cyan-400 text-slate-900 font-semibold py-3 rounded-xl text-sm transition-colors flex items-center justify-center gap-2"
              >
                Continue <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Amenities + Review */}
        {step === 3 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-white font-semibold text-base mb-3">Amenities</h2>
              <div className="flex flex-wrap gap-2">
                {AMENITY_OPTIONS.map((a) => (
                  <button
                    key={a}
                    type="button"
                    onClick={() => toggleAmenity(a)}
                    className={`px-3 py-1.5 rounded-full text-xs border transition-colors ${
                      form.amenities.includes(a)
                        ? "bg-cyan-500/20 border-cyan-400/50 text-cyan-300"
                        : "bg-slate-900/60 border-slate-700/60 text-slate-400 hover:border-slate-500"
                    }`}
                  >
                    {a}
                  </button>
                ))}
              </div>
            </div>

            {/* Summary */}
            <div className="bg-slate-900/60 border border-slate-700/40 rounded-xl p-4 space-y-2">
              <h3 className="text-white text-xs font-semibold uppercase tracking-wider mb-3">Review Summary</h3>
              {[
                ["Listing as", LISTER_TYPES.find(l => l.value === form.lister_type)?.label ?? form.lister_type],
                ["Applicant", form.applicant_name],
                ["Email", form.applicant_email],
                ["Phone", form.applicant_phone],
                ["Hostel", form.hostel_name],
                ["Location", form.location],
                ["Type", form.type],
                ["Price Range", `NGN ${Number(form.min_price).toLocaleString()} – ${Number(form.max_price).toLocaleString()}/yr`],
                ["Rooms", form.rooms_available],
                ["WhatsApp", form.landlord_whatsapp],
                ["Amenities", form.amenities.length ? form.amenities.join(", ") : "None selected"],
              ].map(([label, value]) => (
                <div key={label} className="flex gap-2 text-xs">
                  <span className="text-slate-500 w-24 shrink-0">{label}</span>
                  <span className="text-slate-300">{value}</span>
                </div>
              ))}
            </div>

            <p className="text-slate-500 text-xs leading-relaxed">
              By submitting, you agree that Tobix Tech will review your application and may contact you for verification.
              Your profile is saved to this device — return anytime to manage your listings.
            </p>

            <div className="flex gap-3">
              <button
                onClick={() => setStep(2)}
                className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-300 py-3 rounded-xl text-sm transition-colors"
              >
                Back
              </button>
              <button
                onClick={handleSubmit}
                disabled={loading}
                className="flex-1 bg-cyan-500 hover:bg-cyan-400 disabled:opacity-60 text-slate-900 font-semibold py-3 rounded-xl text-sm transition-colors flex items-center justify-center gap-2"
              >
                {loading ? <Loader2 size={16} className="animate-spin" /> : null}
                {loading ? "Submitting..." : "Submit Application"}
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  )
}
