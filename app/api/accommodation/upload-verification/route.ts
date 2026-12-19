import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"
import { storePrivateBookingPhoto } from "@/lib/media/private-booking-photos"

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const MAX_BYTES = 4 * 1024 * 1024

const error = (message: string, status: number) =>
  NextResponse.json({ error: message }, { status, headers: { "Cache-Control": "private, no-store" } })

export async function POST(request: NextRequest) {
  try {
    const auth = await createClient()
    const { data: { user }, error: authError } = await auth.auth.getUser()
    if (authError || !user?.email_confirmed_at) return error("Sign in with your verified student email first.", 401)

    const declaredLength = Number(request.headers.get("content-length"))
    if (declaredLength > MAX_BYTES + 32 * 1024) return error("Image must be under 4MB.", 413)
    const form = await request.formData()
    const file = form.get("file")
    const sessionId = form.get("sessionId") ?? form.get("session_id")
    const accommodationId = form.get("accommodationId") ?? form.get("accommodation_id")
    if (typeof sessionId !== "string" || !UUID.test(sessionId) ||
        typeof accommodationId !== "string" || !UUID.test(accommodationId)) {
      return error("Invalid booking session.", 400)
    }
    if (!(file instanceof File) || !file.size || file.size > MAX_BYTES) {
      return error("Choose an image under 4MB.", 400)
    }
    const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer())
    const jpeg = file.type === "image/jpeg" && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
    const png = file.type === "image/png" && [137, 80, 78, 71, 13, 10, 26, 10].every((n, i) => bytes[i] === n)
    const webp = file.type === "image/webp" &&
      [82, 73, 70, 70, 87, 69, 66, 80].every((n, i) => bytes[i < 4 ? i : i + 4] === n)
    if (!jpeg && !png && !webp) return error("Choose a JPEG, PNG, or WebP photo.", 415)

    const db = createServiceClient()
    // An opaque client session ID is not proof of ownership. Never adopt a legacy
    // unowned row, and never create records based on an uploaded identity image.
    const { data: chat, error: lookupError } = await db.from("chat_histories").select("id")
      .eq("session_id", sessionId).eq("accommodation_id", accommodationId)
      .eq("auth_user_id", user.id).maybeSingle()
    if (lookupError) return error("Could not verify this booking session. Please retry.", 503)
    if (!chat) return error("Open a booking session linked to your verified student account first.", 403)

    const stored = await storePrivateBookingPhoto(file, user.id)
    if (!stored) return error("Verification photo storage is currently unavailable", 503)

    const url = new URL(`/api/media/${stored.id}`, request.nextUrl.origin).toString()
    const { data: updated, error: updateError } = await db.from("chat_histories")
      .update({ pending_verification_image_url: url, updated_at: new Date().toISOString() })
      .eq("id", chat.id).eq("auth_user_id", user.id).select("id").maybeSingle()
    if (updateError || !updated) return error("Could not attach the photo to this booking session.", 503)

    // Issued agreements are not modified implicitly. Re-verification, if required,
    // should be a separate owner-checked booking operation.
    return NextResponse.json({ url }, { headers: { "Cache-Control": "private, no-store" } })
  } catch {
    return error("Upload failed.", 500)
  }
}
