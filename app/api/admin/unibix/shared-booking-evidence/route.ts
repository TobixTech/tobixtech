import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"
import { hasTrustedAdminRole } from "@/lib/admin-role"
import { BOOKING_UUID } from "@/lib/booking-owner"
import { readPrivateBookingPhoto } from "@/lib/media/private-booking-photos"

export const dynamic = "force-dynamic"
const headers = {
  "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff", "Cross-Origin-Resource-Policy": "same-origin",
  "Content-Security-Policy": "default-src 'none'",
}
const unavailable = () => Response.json({ error: "Evidence is not available." }, { status: 404, headers })

export async function GET(request: Request) {
  if (process.env.UNIBIX_SHARED_BOOKING_INTAKE_ENABLED !== "1" ||
      request.headers.get("sec-fetch-site") === "cross-site") return unavailable()
  const auth = await createClient()
  const { data: { user }, error: authError } = await auth.auth.getUser()
  if (authError || !user?.email_confirmed_at || user.is_anonymous || !hasTrustedAdminRole(user)) return unavailable()

  const params = new URL(request.url).searchParams
  const matchId = params.get("matchId") ?? ""
  const listingId = params.get("accommodationId") ?? ""
  const revision = params.get("revision") ?? ""
  if (![matchId,listingId,revision].every(id => BOOKING_UUID.test(id))) return unavailable()
  const db = createServiceClient()
  const { data: ready, error: readyError } = await db.rpc("list_verified_shared_booking_intake")
  if (readyError || !Array.isArray(ready) ||
      !ready.some(row => row.match_id === matchId && row.accommodation_id === listingId)) return unavailable()
  const { data: intake, error: intakeError } = await db.from("verified_shared_booking_intake")
    .select("owner_auth_user_id,chat_id").eq("match_id",matchId)
    .eq("accommodation_id",listingId).eq("photo_asset_id",revision).maybeSingle()
  if (intakeError || !intake) return unavailable()

  const { data: chat, error: chatError } = await db.from("chat_histories")
    .select("pending_verification_image_url")
    .eq("id",intake.chat_id).eq("accommodation_id",listingId)
    .eq("auth_user_id",intake.owner_auth_user_id).eq("booking_flow","manual")
    .is("agreement_code",null).maybeSingle()
  if (chatError || !chat?.pending_verification_image_url?.endsWith("/api/media/"+revision)) return unavailable()
  const { data: asset, error: assetError } = await db.from("media_assets")
    .select("object_key,mime_type,bytes").eq("id",revision)
    .eq("uploader_id",intake.owner_auth_user_id).eq("purpose","verification")
    .eq("visibility","private").eq("status","ready").eq("r2_ready",true).maybeSingle()
  if (assetError || !asset) return unavailable()
  try {
    const body = await readPrivateBookingPhoto(revision,asset.object_key,asset.mime_type,asset.bytes)
    if (!body) return unavailable()
    return new Response(body, { headers:{...headers,"Content-Type":asset.mime_type} })
  } catch {
    return unavailable()
  }
}
