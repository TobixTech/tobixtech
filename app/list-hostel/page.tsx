"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Building2, ArrowLeft, CheckCircle, Loader2, ChevronRight } from "lucide-react"

const AMENITY_OPTIONS = [
  "Water Supply", "Electricity (NEPA)", "Solar / Generator",
  "Security", "Wi-Fi", "Kitchen", "Bathroom (Private)", "Bathroom (Shared)",
  "Parking", "Fence/Gate", "Wardrobe", "Ceiling Fan", "Air Conditioning",
]

const HOSTEL_TYPES = ["Single Room", "Self-Contain", "Room & Parlour", "Mini Flat", "Shared Room"]

export default function ListHostelPage() {
  const router = useRouter()
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [loading, setLoading] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [applicationId, setApplicationId] = useState<string | null>(null)

  const [form, setForm] = useState({
    applicant_name: "",
    applicant_email: "",
    applicant_phone: "",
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
        }),
      })
      const data = await res.json()
      if (res.ok && data.id) {
        setApplicationId(data.id)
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

  if (submitted && applicationId) {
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
          <div className="bg-slate-800/60 border border-slate-700/50 rounded-xl p-4 mb-6 text-left">
            <p className="text-slate-500 text-xs mb-1">Your Application ID</p>
            <p className="text-cyan-400 font-mono text-sm font-bold">{applicationId.slice(0, 8).toUpperCase()}</p>
            <p className="text-slate-600 text-xs mt-1">Save this to track your application</p>
          </div>
          <div className="flex flex-col gap-2">
            <Link
              href={`/partner/dashboard?id=${applicationId}`}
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
        {/* Progress bar */}
        <div className="h-0.5 bg-slate-800">
          <div
            className="h-full bg-cyan-400 transition-all duration-500"
            style={{ width: `${(step / 3) * 100}%` }}
          />
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 pt-8">
        {/* Hero */}
        {step === 1 && (
          <div className="mb-8">
            <h1 className="text-2xl font-bold text-white text-balance mb-2">Earn by listing your hostel</h1>
            <p className="text-slate-400 text-sm leading-relaxed">
              Tobix acts as the middle man — students negotiate and book through our AI, and you get verified tenants.
              Fill in your details to apply as a partner.
            </p>
            <div className="grid grid-cols-3 gap-3 mt-5">
              {[
                { title: "Apply", desc: "Submit your hostel details" },
                { title: "Review", desc: "Admin approves in 24-48hrs" },
                { title: "Earn", desc: "Get matched with students" },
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

        {/* Step 1: Contact Info */}
        {step === 1 && (
          <div className="space-y-4">
            <h2 className="text-white font-semibold text-base">Your Contact Details</h2>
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
              Images and supporting documents can be uploaded from your partner dashboard after approval.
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
