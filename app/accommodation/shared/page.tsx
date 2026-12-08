import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { BOOKING_UUID, verifiedBookingUser } from "@/lib/booking-owner"
import { createServiceClient } from "@/lib/supabase/service"
import SharedBookingClient, { SharedBookingSignIn } from "./shared-booking-client"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "Shared booking | TobixFuoye", robots: { index: false, follow: false } }

export default async function SharedAccommodationPage({
  searchParams,
}: { searchParams: Promise<{ listing?: string }> }) {
  if (process.env.UNIBIX_SHARED_BOOKING_INTAKE_ENABLED !== "1") notFound()
  const user = await verifiedBookingUser()
  const params = await searchParams
  let body
  if (!user) {
    body = <SharedBookingSignIn />
  } else {
    const db = createServiceClient()
    const [matches, listings, submitted] = await Promise.all([
      db.from("unibix_roommate_matches").select("id,changed_at").eq("state", "accepted")
        .or(`requester.eq.${user.id},recipient.eq.${user.id}`).order("changed_at", { ascending: false }).limit(20),
      db.from("accommodations").select("id,name,location,max_price")
        .eq("is_available", true).gt("rooms_available", 0).gte("max_roommates", 2)
        .or("occupancy_mode.is.null,occupancy_mode.in.(both,shared)").gt("max_price", 0)
        .order("name").limit(200),
      db.from("verified_shared_booking_intake").select("match_id,accommodation_id,annual_rent")
        .eq("owner_auth_user_id", user.id).order("submitted_at", { ascending: false }).limit(20),
    ])
    if (matches.error || listings.error || submitted.error) {
      body = <p role="alert" className="rounded-2xl border border-red-500/30 bg-red-500/5 p-5">
        Shared booking could not load. Reload the page to try again.
      </p>
    } else {
      const listed = listings.data ?? []
      const pending = submitted.data ?? []
      const otherIds = [...new Set(pending.map(row => row.accommodation_id))].filter(id => !listed.some(listing => listing.id === id))
      const archived = otherIds.length
        ? await db.from("accommodations").select("id,name").in("id", otherIds)
        : { data: [] }
      const names = [...listed, ...(archived.data ?? [])]
      body = <SharedBookingClient
        matches={(matches.data ?? []).map((row, index) => ({
          id: row.id, label: `Verified UniBix match ${index + 1}`,
        }))}
        listings={listed.filter(row => Number.isSafeInteger(row.max_price)).map(row => ({
          id: row.id, title: row.name, location: row.location, annualRent: row.max_price,
        }))}
        submitted={pending.map(row => ({
          matchId: row.match_id, listingId: row.accommodation_id, annualRent: row.annual_rent,
          title: names.find(listing => listing.id === row.accommodation_id)?.name ?? "Shared accommodation",
        }))}
        initialListing={typeof params.listing === "string" && BOOKING_UUID.test(params.listing) ? params.listing : ""}
      />
    }
  }
  return <main className="mx-auto min-h-screen w-full max-w-3xl px-4 pb-20 pt-24 sm:px-6">
    <Link href="/accommodation" className="text-sm font-medium text-cyan-400 underline underline-offset-4">Back to accommodation</Link>
    <p className="mt-6 text-xs font-semibold uppercase tracking-widest text-cyan-400">TobixFuoye Housing</p>
    <h1 className="mt-2 text-3xl font-bold sm:text-4xl">Book with your roommate</h1>
    <p className="mb-8 mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">
      Both roommates must agree to the same listing and rent and submit their own verification photo privately.
      No room is reserved and no payment is due when you submit a request.
    </p>
    {body}
  </main>
}
