import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"
import { hasTrustedAdminRole } from "@/lib/admin-role"
import { BOOKING_UUID } from "@/lib/booking-owner"
import { mintUniqueCodeBase } from "@/lib/agreement-code"
import { calculateSharedPricing, getActiveFeeSettings } from "@/lib/payment-pricing"
import { resolvePaymentRoute } from "@/lib/payment-routing"

const verificationCase = /^TBX-VERIFY-[A-Z0-9]{8,40}$/
const validId = (value: unknown): value is string => typeof value === "string" && BOOKING_UUID.test(value)
const reply = (body: object, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } })

async function trustedStaff() {
  const auth = await createClient()
  const { data: { user }, error } = await auth.auth.getUser()
  return !error && user?.email_confirmed_at && !user.is_anonymous && validId(user.id) &&
    hasTrustedAdminRole(user) ? user.id : null
}

export async function GET(request: Request) {
  if (!await trustedStaff()) return reply({ error: "Forbidden." }, 403)
  if (process.env.UNIBIX_SHARED_BOOKING_INTAKE_ENABLED !== "1") return reply({ error: "Shared intake is not available." }, 503)
  const search = new URL(request.url).searchParams
  const matchId = search.get("matchId")
  const accommodationId = search.get("accommodationId")
  if (!validId(matchId) || !validId(accommodationId)) return reply({ error: "Invalid shared booking review." }, 400)
  const db = createServiceClient()
  const { data: match, error: matchError } = await db.from("unibix_roommate_matches")
    .select("requester,recipient").eq("id", matchId).eq("state", "accepted").maybeSingle()
  if (matchError) return reply({ error: "Could not load shared booking review." }, 503)
  if (!match) return reply({ error: "Verified match not found." }, 404)
  const { data, error } = await db.from("verified_shared_booking_intake")
    .select("owner_auth_user_id,photo_asset_id,annual_rent")
    .eq("match_id", matchId).eq("accommodation_id", accommodationId)
    .in("owner_auth_user_id", [match.requester, match.recipient])
  if (error) return reply({ error: "Could not load shared booking review." }, 503)
  const requester = data?.find(row => row.owner_auth_user_id === match.requester)
  const recipient = data?.find(row => row.owner_auth_user_id === match.recipient)
  if (!requester || !recipient || requester.annual_rent !== recipient.annual_rent) {
    return reply({ error: "Both students must submit at the same rent." }, 409)
  }
  // The evidence revision is metadata only and is not an access token or URL.
  return reply({
    matchId, accommodationId, annualRent: requester.annual_rent,
    requester: { accountId: match.requester, evidenceRevision: requester.photo_asset_id },
    recipient: { accountId: match.recipient, evidenceRevision: recipient.photo_asset_id },
  })
}

export async function POST(request: Request) {
  if (request.headers.get("sec-fetch-site") === "cross-site" ||
      request.headers.get("origin") !== new URL(request.url).origin) return reply({ error: "Forbidden." }, 403)
  const staff = await trustedStaff()
  if (!staff) return reply({ error: "Forbidden." }, 403)
  if (process.env.UNIBIX_SHARED_BOOKING_INTAKE_ENABLED !== "1" ||
      process.env.UNIBIX_SHARED_BOOKING_ISSUANCE_ENABLED !== "1") {
    return reply({ error: "Shared booking issuance is disabled." }, 503)
  }
  const raw = await request.text()
  if (raw.length > 2048) return reply({ error: "Invalid staff review." }, 400)
  const body = (() => { try { return JSON.parse(raw) } catch { return null } })()
  const { matchId, accommodationId, annualRent, requester, recipient, confirm } = body ?? {}
  if (!validId(matchId) || !validId(accommodationId) || !Number.isSafeInteger(annualRent) ||
      annualRent < 2 || annualRent > 2147483647 || confirm !== true ||
      requester?.staffVerified !== true || recipient?.staffVerified !== true ||
      !validId(requester.evidenceRevision) || !validId(recipient.evidenceRevision) ||
      typeof requester.verificationCase !== "string" || !verificationCase.test(requester.verificationCase) ||
      typeof recipient.verificationCase !== "string" || !verificationCase.test(recipient.verificationCase) ||
      requester.verificationCase === recipient.verificationCase) {
    return reply({ error: "Confirm two separate documented identity checks and the agreed rent before issuing." }, 400)
  }
  const db = createServiceClient()
  try {
    const { data: listing, error } = await db.from("accommodations")
      .select("id,max_price,lister_commission_amount")
      .eq("id",accommodationId).eq("is_available",true).maybeSingle()
    if (error || !listing || listing.max_price !== annualRent) return reply({ error: "The listing or advertised rent changed." },409)
    const settings = await getActiveFeeSettings()
    for (const slotNumber of [1,2]) {
      const pricing = calculateSharedPricing({ rentAmount:annualRent, occupantCount:2, slotNumber,
        listerCommissionAmount:listing.lister_commission_amount, settings })
      const route = await resolvePaymentRoute({ accommodationId, rentAmount:pricing.rentAmount,
        isShared:true, listerCommissionAmount:listing.lister_commission_amount,pricingOverride:pricing })
      if (route.provider !== "korapay") return reply({
        error:"This shared booking requires bank settlement. No room or payment slot was issued.",
      },409)
    }
  } catch { return reply({ error:"Could not confirm checkout for both slots. Nothing was issued." },503) }
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const code = await mintUniqueCodeBase(db)
      const { data, error } = await db.rpc("issue_verified_shared_booking", {
        p_staff: staff, p_match: matchId, p_listing: accommodationId, p_rent: annualRent, p_code: code,
        p_requester_photo: requester.evidenceRevision, p_recipient_photo: recipient.evidenceRevision,
        p_requester_case: requester.verificationCase, p_recipient_case: recipient.verificationCase,
      })
      if (error?.code === "23505") continue
      if (error?.code === "P0001" && error.message === "shared-intake-changed") {
        return reply({ error: "An identity submission changed. Review both identities again." }, 409)
      }
      if (error || !data?.state) return reply({ error: "Could not issue the shared booking." }, 503)
      if (data.state === "issued" || data.state === "already-issued") return reply({ state: data.state })
      return reply({ state: data.state, error: "The match, consent, rent, or availability changed. Nothing was issued." }, 409)
    } catch {
      return reply({ error: "Could not issue the shared booking." }, 503)
    }
  }
  return reply({ error: "Could not allocate a unique shared booking code. Nothing was issued." }, 409)
}
