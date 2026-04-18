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

    const { data: existingChat } = await db
      .from("chat_histories")
      .select("id, messages")
      .eq("session_id", sessionId)
      .eq("accommodation_id", accommodationId)
      .maybeSingle()

    if (existingChat?.id) {
      const msgs = Array.isArray(existingChat.messages) ? existingChat.messages : []
      // Append the system-side acknowledgement so (a) the AI sees it on the
      // next turn via convertToModelMessages and (b) the user sees a "photo
      // uploaded" confirmation bubble on any reload.
      const systemNote = {
        role: "user" as const,
        id: crypto.randomUUID(),
        parts: [{ type: "text", text: `[VERIFICATION_IMAGE_RECEIVED: ${blob.url}]` }],
      }
      await db
        .from("chat_histories")
        .update({
          pending_verification_image_url: blob.url,
          messages: [...msgs, systemNote],
          updated_at: new Date().toISOString(),
        })
        .eq("id", existingChat.id)
    } else {
      // Create a skeleton row so the image isn't lost. The negotiate route
      // will fill in accommodation_name on the first AI reply.
      const { data: accom } = await db
        .from("accommodations")
        .select("name")
        .eq("id", accommodationId)
        .maybeSingle()
      await db.from("chat_histories").insert({
        session_id: sessionId,
        accommodation_id: accommodationId,
        accommodation_name: accom?.name ?? "Unknown",
        messages: [
          {
            role: "user",
            id: crypto.randomUUID(),
            parts: [{ type: "text", text: `[VERIFICATION_IMAGE_RECEIVED: ${blob.url}]` }],
          },
        ],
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
