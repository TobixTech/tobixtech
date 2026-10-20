"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { ArrowRight, CheckCircle2, ExternalLink, Loader2, Upload, Users, X } from "lucide-react"
import { KorapayAccommodationPayment } from "@/components/korapay-accommodation-payment"
import { EmailGateModal } from "@/components/email-gate-modal"
import { getDeviceId, getLocalEmail, getLocalUserInfo } from "@/lib/user-profile"

type Listing = {
  id: string
  name: string
  location: string
  type: string
  min_price: number
  max_price: number
  max_roommates?: number | null
  occupancy_mode?: string | null
}

type MatchedRoommate = {
  partner_id: string
  partner_name: string
  user_consent: string
  partner_consent: string
}

type BookingCode = {
  status: "ready"
  code: string
  groupCode: string
  url: string
  sharePrice: number
  totalPrice: number
  maxOccupants: number
  verifiedByName: string
  payerEmail: string
  paymentStatus: "unpaid" | "paid" | "expired"
}

function isBookingCode(value: unknown): value is BookingCode {
  if (!value || typeof value !== "object") return false
  const booking = value as Record<string, unknown>
  return booking.status === "ready" &&
    typeof booking.code === "string" &&
    typeof booking.groupCode === "string" &&
    typeof booking.url === "string" &&
    typeof booking.sharePrice === "number" &&
    typeof booking.totalPrice === "number" &&
    typeof booking.maxOccupants === "number" &&
    typeof booking.verifiedByName === "string" &&
    typeof booking.payerEmail === "string" &&
    ["unpaid", "paid", "expired"].includes(String(booking.paymentStatus))
}

export function AccommodationManualBookingDialog({
  listing,
  roommateSessionId,
  matchedRoommate,
  onClose,
}: {
  listing: Listing
  roommateSessionId: string
  matchedRoommate: MatchedRoommate | null
  onClose: () => void
}) {
  const storageKey = `tobix:manual-booking:${listing.id}`
  const [bookingSessionId, setBookingSessionId] = useState("")
  const [studentEmail, setStudentEmail] = useState(() => getLocalEmail() ?? "")
  const [studentName, setStudentName] = useState(() => getLocalUserInfo()?.name ?? "")
  const [showProfileGate, setShowProfileGate] = useState(false)
  const [photoUrl, setPhotoUrl] = useState("")
  const [photoUploading, setPhotoUploading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")
  const [shareWithRoommate, setShareWithRoommate] = useState(
    listing.occupancy_mode === "shared" && matchedRoommate?.user_consent === "agreed" && matchedRoommate.partner_consent === "agreed",
  )
  const [booking, setBooking] = useState<BookingCode | null>(null)

  const hasMutualMatch = Boolean(
    matchedRoommate &&
    matchedRoommate.user_consent === "agreed" &&
    matchedRoommate.partner_consent === "agreed",
  )
  const singleOccupantOnly = listing.occupancy_mode === "solo" || (listing.max_roommates ?? 1) < 2
  const listedRent = listing.max_price

  useEffect(() => {
    let sessionId = crypto.randomUUID()
    let resumedExistingSession = false
    try {
      const savedSessionId = sessionStorage.getItem(storageKey)
      resumedExistingSession = Boolean(savedSessionId && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(savedSessionId))
      if (resumedExistingSession && savedSessionId) sessionId = savedSessionId
      if (sessionId !== savedSessionId) sessionStorage.setItem(storageKey, sessionId)
    } catch {
      setBookingSessionId(sessionId)
      setError("This browser could not save your booking progress. Keep this tab open until your code is created.")
      return
    }
    setBookingSessionId(sessionId)
    if (!resumedExistingSession) {
      setPhotoUrl("")
      setShareWithRoommate(listing.occupancy_mode === "shared" && hasMutualMatch && !singleOccupantOnly)
      return
    }
    try {
      const savedPhotoUrl = sessionStorage.getItem(`${storageKey}:photo`)
      if (savedPhotoUrl?.startsWith("https://")) setPhotoUrl(savedPhotoUrl)
    } catch {
      setError("Your saved verification photo could not be restored. Please upload it again.")
    }
    try {
      const savedSharingChoice = sessionStorage.getItem(`${storageKey}:sharing`)
      if (savedSharingChoice === "true" || savedSharingChoice === "false") {
        const shouldShare = savedSharingChoice === "true" && hasMutualMatch && !singleOccupantOnly
        setShareWithRoommate(shouldShare)
        if (shouldShare !== (savedSharingChoice === "true")) {
          sessionStorage.setItem(`${storageKey}:sharing`, String(shouldShare))
        }
      }
    } catch {
      setError("Your roommate selection could not be restored. Please review it before continuing.")
    }
  }, [hasMutualMatch, listing.occupancy_mode, singleOccupantOnly, storageKey])

  async function uploadPhoto(file: File) {
    setError("")
    if (!bookingSessionId) {
      setError("Preparing your booking session. Please try again in a moment.")
      return
    }
    if (!file.type.startsWith("image/")) {
      setError("Choose an image file for booking verification.")
      return
    }
    if (file.size > 8 * 1024 * 1024) {
      setError("Your image must be smaller than 8 MB.")
      return
    }
    setPhotoUploading(true)
    try {
      const form = new FormData()
      form.append("file", file)
      form.append("sessionId", bookingSessionId)
      form.append("accommodationId", listing.id)
      const response = await fetch("/api/accommodation/upload-verification", { method: "POST", body: form })
      const result = await response.json().catch(() => ({}))
      if (!response.ok || typeof result.url !== "string") {
        throw new Error(typeof result.error === "string" ? result.error : "The verification photo could not be uploaded.")
      }
      setPhotoUrl(result.url)
      try {
        sessionStorage.setItem(`${storageKey}:photo`, result.url)
      } catch {
        setError("Photo uploaded, but your browser could not save the resume state. Keep this tab open until your booking code is created.")
      }
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "The verification photo could not be uploaded.")
    } finally {
      setPhotoUploading(false)
    }
  }

  async function createBookingCode() {
    if (!bookingSessionId) {
      setError("Preparing your booking session. Please try again in a moment.")
      return
    }
    if (!studentEmail || !studentName.trim()) {
      setShowProfileGate(true)
      return
    }
    if (shareWithRoommate && !hasMutualMatch) {
      setError("Both students must accept the roommate match before this booking can be split.")
      return
    }

    setSubmitting(true)
    setError("")
    try {
      const response = await fetch("/api/accommodation/manual-booking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: bookingSessionId,
          roommateSessionId,
          accommodationId: listing.id,
          deviceId: getDeviceId(),
          email: studentEmail,
          shareWithMatchedRoommate: shareWithRoommate,
        }),
      })
      const result: unknown = await response.json().catch(() => null)
      if (!response.ok) {
        const message = result && typeof result === "object" && "error" in result && typeof result.error === "string"
          ? result.error
          : "We could not create your booking code. Please try again."
        throw new Error(message)
      }
      if (!result || typeof result !== "object" || !("booking" in result) || !isBookingCode(result.booking)) {
        throw new Error("The booking service returned an unexpected response. Please try again.")
      }
      if (result.booking.totalPrice !== listedRent || result.booking.maxOccupants !== (shareWithRoommate ? 2 : 1)) {
        throw new Error("The saved booking does not match your selected rent or roommate option. Contact support before paying.")
      }
      setBooking(result.booking)
    } catch (bookingError) {
      setError(bookingError instanceof Error ? bookingError.message : "We could not create your booking code. Please try again.")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <div className="fixed inset-0 z-[80] flex items-end justify-center bg-slate-950/85 p-0 backdrop-blur-sm sm:items-center sm:p-5" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}>
        <section role="dialog" aria-modal="true" aria-labelledby="manual-booking-title" className="flex max-h-[94dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-slate-700 bg-[#0a1320] shadow-2xl sm:rounded-3xl">
          <header className="flex items-center justify-between gap-3 border-b border-slate-800 px-5 py-4">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-emerald-300">Direct booking · no AI required</p>
              <h2 id="manual-booking-title" className="mt-1 text-lg font-semibold text-white">{booking ? "Your booking code is ready" : `Book ${listing.name}`}</h2>
            </div>
            <button type="button" aria-label="Close booking" onClick={onClose} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-700 text-slate-300 hover:text-white"><X size={17} /></button>
          </header>

          <div className="overflow-y-auto p-5 sm:p-6">
            {booking ? (
              <div>
                <div className="rounded-2xl border border-emerald-400/25 bg-emerald-400/[0.06] p-4">
                  <p className="flex items-center gap-2 text-sm font-semibold text-emerald-200"><CheckCircle2 size={17} /> Booking code created</p>
                  <p className="mt-3 font-mono text-2xl font-bold tracking-wider text-white">{booking.code}</p>
                  <p className="mt-2 text-sm text-slate-300">{booking.maxOccupants > 1 ? `Your rent share: ₦${booking.sharePrice.toLocaleString()} / year` : `Listed annual rent: ₦${booking.sharePrice.toLocaleString()}`}</p>
                  <p className="mt-2 text-xs leading-5 text-slate-400">Review the complete payment breakdown below before continuing. Your booking status remains available through your code.</p>
                  {booking.maxOccupants > 1 && <p className="mt-2 text-xs leading-5 text-violet-200">Your confirmed roommate must also create their own code and pay their split share. The booking completes after both shares are paid.</p>}
                  <Link href={`/booking/${encodeURIComponent(booking.code)}`} className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-cyan-200 hover:text-cyan-100"><ExternalLink size={14} /> Open booking status</Link>
                </div>
                <div className="mt-5 rounded-2xl border border-slate-700 bg-slate-900/70 p-4">
                  <h3 className="mb-3 text-sm font-semibold text-white">Payment breakdown and checkout</h3>
                  {booking.paymentStatus === "paid"
                    ? <p className="rounded-xl border border-emerald-400/20 bg-emerald-400/[0.06] p-3 text-sm text-emerald-100">This booking code has already been paid.</p>
                    : <KorapayAccommodationPayment personCode={booking.code} payerEmail={studentEmail} payerName={studentName} source="manual_booking" />}
                </div>
              </div>
            ) : (
              <>
                <div className="rounded-2xl border border-cyan-400/20 bg-cyan-400/[0.05] p-4">
                  <p className="text-xs text-slate-400">Advertised annual rent (maximum listed price)</p>
                  <p className="mt-1 text-2xl font-bold text-cyan-100">₦{listedRent.toLocaleString()}</p>
                  {listing.min_price !== listing.max_price && <p className="mt-1 text-xs text-slate-400">This listing shows ₦{listing.min_price.toLocaleString()}–₦{listing.max_price.toLocaleString()}; you asked to book at the maximum listed amount.</p>}
                  <p className="mt-2 text-xs leading-5 text-slate-400">Tobix payment fees, VAT, and any processing fee are shown separately before you pay. No AI negotiation is involved.</p>
                </div>

                <div className="mt-4 rounded-2xl border border-slate-700 bg-slate-900/60 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white">{studentName || "Student profile not connected"}</p>
                      <p className="mt-1 break-all text-xs text-slate-400">{studentEmail || "Add your student profile to continue."}</p>
                    </div>
                    <button type="button" onClick={() => setShowProfileGate(true)} className="shrink-0 text-xs font-semibold text-cyan-200 underline underline-offset-4">Edit profile</button>
                  </div>
                </div>

                {singleOccupantOnly ? (
                  <p className="mt-4 rounded-xl border border-slate-700 bg-slate-900/50 p-3 text-xs text-slate-300">This listing is configured for one occupant.</p>
                ) : hasMutualMatch ? (
                  <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-2xl border border-violet-300/25 bg-violet-300/[0.05] p-4">
                    <input type="checkbox" checked={shareWithRoommate} onChange={event => {
                      const value = event.target.checked
                      setShareWithRoommate(value)
                      try {
                        sessionStorage.setItem(`${storageKey}:sharing`, String(value))
                      } catch {
                        setError("Your roommate selection could not be saved for resuming this booking.")
                      }
                    }} className="mt-1 h-4 w-4 accent-cyan-400" />
                    <span>
                      <span className="flex items-center gap-2 text-sm font-semibold text-white"><Users size={15} className="text-violet-200" /> Split with {matchedRoommate?.partner_name}</span>
                      <span className="mt-1 block text-xs leading-5 text-slate-400">Both of you accepted the roommate match. Rent and the payment fees will be divided between the two booking codes.</span>
                    </span>
                  </label>
                ) : (
                  <div className="mt-4 rounded-2xl border border-slate-700 bg-slate-900/60 p-4">
                    <p className="text-sm font-semibold text-white">Booking alone?</p>
                    <p className="mt-1 text-xs leading-5 text-slate-400">To split a shared booking, first find and mutually confirm a roommate. The booking flow will then show the confirmed person for you to select.</p>
                    <Link href="/accommodation/roommate" className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-200 hover:text-cyan-100">Open Roommate Finder <ArrowRight size={13} /></Link>
                  </div>
                )}

                <div className="mt-4 rounded-2xl border border-slate-700 bg-slate-900/60 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-white">Booking verification selfie</p>
                      <p className="mt-1 text-xs leading-5 text-slate-400">A clear face photo is required to issue a booking code and is attached to the booking record.</p>
                    </div>
                    <Upload size={16} className="mt-0.5 shrink-0 text-cyan-200" />
                  </div>
                  {photoUrl ? (
                    <div className="mt-3 flex items-center gap-3">
                      <img src={photoUrl} alt="Uploaded booking verification" className="h-14 w-14 rounded-xl object-cover" />
                      <p className="text-xs font-semibold text-emerald-200">Photo received</p>
                    </div>
                  ) : (
                    <label className="mt-3 inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border border-slate-600 px-3 text-xs font-semibold text-slate-200 hover:border-cyan-300/40">
                      {photoUploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                      {photoUploading ? "Uploading…" : "Choose a selfie"}
                      <input type="file" accept="image/*" capture="user" className="sr-only" disabled={photoUploading || !bookingSessionId} onChange={event => { const file = event.target.files?.[0]; if (file) void uploadPhoto(file) }} />
                    </label>
                  )}
                </div>

                <p className="mt-4 text-[11px] leading-5 text-slate-500">By continuing, you confirm you want to book this available listing at the advertised maximum rent. Review the final rent and fees before paying through Tobix.</p>
                {error && <p role="alert" className="mt-3 rounded-xl border border-rose-400/25 bg-rose-400/[0.06] p-3 text-xs leading-5 text-rose-200">{error}</p>}
                <button type="button" onClick={() => void createBookingCode()} disabled={submitting || photoUploading || !bookingSessionId || (listing.occupancy_mode === "shared" && !shareWithRoommate)} className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-cyan-400 px-4 text-sm font-bold text-slate-950 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-50">
                  {submitting ? <Loader2 size={16} className="animate-spin" /> : <ArrowRight size={16} />}
                  {submitting ? "Preparing your booking code…" : "Create code and review payment"}
                </button>
              </>
            )}
          </div>
        </section>
      </div>
      {showProfileGate && (
        <EmailGateModal
          context="booking"
          accommodationName={listing.name}
          onComplete={info => {
            setStudentEmail(info.email)
            setStudentName(info.name ?? getLocalUserInfo()?.name ?? "")
            setShowProfileGate(false)
          }}
        />
      )}
    </>
  )
}
