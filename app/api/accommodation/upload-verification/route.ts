import { put } from "@vercel/blob"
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
    const sessionId = (form.get("sessionId") as string | null)?.trim()
    const accommodationId = (form.get("accommodationId") as string | null)?.trim()

    if (!file) return NextResponse.json({ error: "No file provided" }, { status: 400 })
    if (!sessionId || !accommodationId) {
      return NextResponse.json({ error: "Missing sessionId or accommodationId" }, { status: 400 })
    }
    if (!file.type.startsWith("image/")) {
      return NextResponse.json({ error: "File must be an image" }, { status: 400 })
    }
    if (file.size > 8 * 1024 * 1024) {
      return NextResponse.json({ error: "Image must be under 8MB" }, { status: 400 })
    }

    // 1. Upload — public blob so the roommate can load it from /booking/<code>
    //    without an auth dance. It's a selfie, not a secret; the URL is random.
    const safeName = `accommodation-verify/${sessionId}-${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`
    const blob = await put(safeName, file, { access: "public" })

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
    const { data: existingChat } = await db
      .from("chat_histories")
      .select("id")
      .eq("session_id", sessionId)
      .eq("accommodation_id", accommodationId)
      .maybeSingle()

    if (existingChat?.id) {
      await db
        .from("chat_histories")
        .update({
          pending_verification_image_url: blob.url,
          updated_at: new Date().toISOString(),
        })
        .eq("id", existingChat.id)
    } else {
      const { data: accom } = await db
        .from("accommodations")
        .select("name")
        .eq("id", accommodationId)
        .maybeSingle()
      await db.from("chat_histories").insert({
        session_id: sessionId,
        accommodation_id: accommodationId,
        accommodation_name: accom?.name ?? "Unknown",
        messages: [],
        pending_verification_image_url: blob.url,
      })
    }

    // 3. If a code ALREADY exists for this session, stamp it live so the
    //    booking-status page updates immediately.
    await db
      .from("agreement_codes")
      .update({ verification_image_url: blob.url })
      .eq("session_id", sessionId)
      .eq("accommodation_id", accommodationId)
      .neq("status", "expired")

    return NextResponse.json({ url: blob.url })
  } catch (err) {
    console.error("[upload-verification] error:", err)
    return NextResponse.json({ error: "Upload failed" }, { status: 500 })
  }
}
