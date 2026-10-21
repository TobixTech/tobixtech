// ============================================================================
// /api/accommodation/code-status
// ============================================================================
// Endpoint hit by the AgreementCodeSticker UI component on render. It is the
// SOLE place where TobixAI agreement codes are minted. The streaming chat
// endpoint (/api/accommodation/negotiate) no longer mints codes — it only
// emits the literal placeholder `[GENERATE_CODE]` in assistant messages,
// and this endpoint resolves that placeholder to a real code at render time.
//
// Behavior:
//   POST { sessionId, accommodationId }
//     → if a code already exists for this session+accommodation: returns it.
//     → else if all prerequisites (name, occupancy, image, agreed price) are
//       present in the saved chat history: mints a code and returns it.
//     → else: returns { status: "pending", missing: [...] } so the sticker
//       can show the student exactly what's still required.
//
// The endpoint is idempotent — calling it twice from the sticker (e.g. on
// React strict-mode double-mount) returns the same code; it never mints two.
// ============================================================================

import {
  getAgreementServiceClient,
  getOrMintCodeForSession,
} from "@/lib/agreement-code"

export const maxDuration = 15

type RequestBody = {
  sessionId?: string
  accommodationId?: string
  deviceId?: string
  email?: string
}

export async function POST(req: Request) {
  let body: RequestBody = {}
  try {
    body = (await req.json()) as RequestBody
  } catch {
    return Response.json(
      { status: "error", error: "Invalid JSON body" },
      { status: 400 },
    )
  }

  const sessionId = (body.sessionId ?? "").trim()
  const accommodationId = (body.accommodationId ?? "").trim()
  const deviceId = (body.deviceId ?? "").trim()
  const email = (body.email ?? "").trim().toLowerCase()

  if (!sessionId || !accommodationId || !/^tbx-[a-z0-9-]+$/i.test(deviceId) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return Response.json(
      { status: "error", error: "Your saved profile is needed to check the booking code." },
      { status: 400 },
    )
  }

  try {
    const db = getAgreementServiceClient()
    const { data: profile, error: profileError } = await db
      .from("user_profiles")
      .select("name")
      .eq("device_fingerprint", deviceId)
      .eq("email", email)
      .maybeSingle()
    if (profileError) {
      console.error("[code-status] profile lookup failed:", profileError)
      return Response.json({ status: "error", error: "Could not verify your saved profile." }, { status: 500 })
    }
    const result = await getOrMintCodeForSession(db, sessionId, accommodationId, {
      profileName: profile?.name,
    })
    return Response.json(result)
  } catch (err) {
    console.error("[code-status] unexpected error:", err)
    return Response.json(
      {
        status: "error",
        error: err instanceof Error ? err.message : "Internal server error",
      },
      { status: 500 },
    )
  }
}
