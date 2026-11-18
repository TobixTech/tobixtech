import { uploadStoredFile } from "@/lib/media/service"
import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

/**
 * POST /api/accommodation/upload-verification
 *
 * Multipart form with:
 *   - file:            the student's selfie (image/*)
 *   - sessionId:       the tobixai_session UUID from localStorage
 *   - accommodationId: the listing the student is negotiating for
 *
 * Flow:
 *   1. Upload to Vercel Blob under `accommodation-verify/`.
 *   2. Stash the URL on chat_histories.pending_verification_image_url so the
 *      negotiate route can copy it onto the agreement_code when the AI
 *      eventually issues one for this session.
 *   3. If an agreement_code ALREADY exists for this session (student uploaded
 *      AFTER the code was issued, e.g. they re-verified), stamp it directly
 *      on agreement_codes.verification_image_url too.
 *   4. Append a visible [VERIFICATION_IMAGE_RECEIVED] system note to the chat
 *      so TobixAI knows on its next turn that the photo is in, and so the
 *      student sees a clear confirmation bubble in the UI.
 */
export async function POST(req: NextRequest) {
  try {
    const form = await req.formData()
    const file = form.get("file") as File | null
    const sessionId = (
      (form.get("sessionId") as string | null) ??
      (form.get("session_id") as string | null)
    )?.trim()
    const accommodationId = (
      (form.get("accommodationId") as string | null) ??
      (form.get("accommodation_id") as string | null)
    )?.trim()

    if (!file) return NextResponse.json({ error: "No file provided" }, { status: 400 })
    if (!sessionId || !accommodationId) {
      return NextResponse.json({ error: "Missing sessionId or accommodationId" }, { status: 400 })
    }

    // Reject malformed IDs before uploading a file. This prevents orphaned
    // blobs when a mobile browser submits stale or incomplete chat state.
    const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
    if (!uuidPattern.test(sessionId) || !uuidPattern.test(accommodationId)) {
      return NextResponse.json({ error: "Invalid chat or accommodation ID" }, { status: 400 })
    }
    if (!file.type.startsWith("image/")) {
      return NextResponse.json({ error: "File must be an image" }, { status: 400 })
    }
    if (file.size > 4 * 1024 * 1024) {
      return NextResponse.json({ error: "Image must be under 4MB" }, { status: 400 })
    }

    // 1. Upload — public blob so the roommate can load it from /booking/<code>
    //    without an auth dance. It's a selfie, not a secret; the URL is random.
    const stored = await uploadStoredFile(file,"verification")
    if (!stored) return NextResponse.json({ error: "Verification photo storage is currently unavailable" }, { status: 503 })

    // 2. Stash on chat_histories — upsert the pending column. Service client
    //    because the session row might not exist yet (rare edge case: the
    //    student attached a photo before sending their first message).
    const db = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    )

    // We only stash the URL. The client will push a user-role message
    // `[VERIFICATION_IMAGE_RECEIVED: <url>]` through `useChat.sendMessage`
    // so that:
    //   - the in-memory messages array that the negotiate route sees on the
    //     next turn actually contains the verification tag (otherwise the
    //     onFinish save overwrites the chat and loses a server-injected note)
    //   - the AI gets a real turn to respond ("Thanks, photo received")
    // If a chat row doesn't exist yet, we create a skeleton so the pending
    // URL has somewhere to live before the first AI reply.
    const { data: accom } = await db
      .from("accommodations")
      .select("name")
      .eq("id", accommodationId)
      .maybeSingle()

    // Update existing chats without touching their message history. If this
    // is the first request, insert a skeleton; a concurrent insert is handled
    // by retrying the safe update instead of returning the old 409 failure.
    const pendingUpdate = {
      pending_verification_image_url: stored.url,
      updated_at: new Date().toISOString(),
    }
    const { data: updatedChat, error: updateError } = await db
      .from("chat_histories")
      .update(pendingUpdate)
      .eq("session_id", sessionId)
      .eq("accommodation_id", accommodationId)
      .select("id")
      .maybeSingle()

    if (updateError) {
      console.error("[upload-verification] chat update failed:", {
        code: updateError.code,
        message: updateError.message,
      })
      return NextResponse.json({ error: "Could not save this photo. Please retry." }, { status: 503 })
    }

    if (!updatedChat) {
      const { error: insertError } = await db.from("chat_histories").insert({
        session_id: sessionId,
        accommodation_id: accommodationId,
        accommodation_name: accom?.name ?? "Unknown",
        messages: [],
        pending_verification_image_url: stored.url,
      })

      if (insertError && insertError.code !== "23505") {
        console.error("[upload-verification] chat insert failed:", {
          code: insertError.code,
          message: insertError.message,
        })
        return NextResponse.json({ error: "Could not save this photo. Please retry." }, { status: 503 })
      }

      // Another request created the row between update and insert.
      if (insertError?.code === "23505") {
        const { error: retryError } = await db
          .from("chat_histories")
          .update(pendingUpdate)
          .eq("session_id", sessionId)
          .eq("accommodation_id", accommodationId)
        if (retryError) {
          console.error("[upload-verification] concurrent chat update failed:", retryError.message)
          return NextResponse.json({ error: "Could not save this photo. Please retry." }, { status: 503 })
        }
      }
    }

    // 3. If a code ALREADY exists for this session, stamp it live so the
    //    booking-status page updates immediately.
    await db
      .from("agreement_codes")
      .update({ verification_image_url: stored.url })
      .eq("session_id", sessionId)
      .eq("accommodation_id", accommodationId)
      .neq("status", "expired")

    return NextResponse.json({ url: stored.url })
  } catch (err) {
    console.error("[upload-verification] error:", err)
    return NextResponse.json({ error: "Upload failed" }, { status: 500 })
  }
}
