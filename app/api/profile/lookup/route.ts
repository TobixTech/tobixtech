import { NextResponse } from "next/server"
import { createServiceClient } from "@/lib/supabase/service"

type ProfileRecord = {
  id: string
  email: string
  name: string | null
  whatsapp: string | null
  gender: string | null
  level: string | null
  faculty: string | null
  page_views: number | null
}

function normalizeNamePart(value: string) {
  return value.normalize("NFKC").toLocaleLowerCase().replace(/[^\p{L}\p{N}]/gu, "")
}

function getNameParts(name: string) {
  const nameParts = name.trim().split(/\s+/).filter(Boolean)
  if (!nameParts.length) return { firstName: "", surname: "" }
  return {
    firstName: normalizeNamePart(nameParts[0]),
    surname: normalizeNamePart(nameParts[nameParts.length - 1]),
  }
}

export async function POST(request: Request) {
  let body: { action?: unknown; email?: unknown; name?: unknown; deviceId?: unknown }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 })
  }

  const action = typeof body.action === "string" ? body.action : ""
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase().slice(0, 254) : ""
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 })
  }
  if (action !== "check" && action !== "verify") {
    return NextResponse.json({ error: "Invalid profile lookup action." }, { status: 400 })
  }

  const db = createServiceClient()
  const { data: profile, error: lookupError } = await db
    .from("user_profiles")
    .select("id, email, name, whatsapp, gender, level, faculty, page_views")
    .eq("email", email)
    .order("last_seen_at", { ascending: false })
    .limit(1)
    .maybeSingle()
  if (lookupError) {
    console.error("[profile/lookup] failed to find profile", lookupError)
    return NextResponse.json({ error: "Unable to check the profile right now." }, { status: 500 })
  }

  if (action === "check") {
    return NextResponse.json({
      exists: Boolean(profile),
      canVerifyByName: Boolean(profile?.name?.trim()),
    })
  }
  if (!profile) {
    return NextResponse.json({ error: "The email or name could not be verified." }, { status: 401 })
  }

  const typedName = typeof body.name === "string" ? normalizeNamePart(body.name.trim()) : ""
  const savedNameParts = profile.name ? getNameParts(profile.name) : { firstName: "", surname: "" }
  if (!typedName || (typedName !== savedNameParts.firstName && typedName !== savedNameParts.surname)) {
    return NextResponse.json({ error: "The email or name could not be verified." }, { status: 401 })
  }

  const deviceId = typeof body.deviceId === "string" ? body.deviceId.trim().slice(0, 160) : ""
  if (!/^tbx-[a-z0-9-]+$/i.test(deviceId)) {
    return NextResponse.json({ error: "Unable to verify this browser profile. Refresh and try again." }, { status: 400 })
  }

  const { error: updateError } = await db
    .from("user_profiles")
    .update({
      device_fingerprint: deviceId,
      last_seen_at: new Date().toISOString(),
      page_views: (profile.page_views ?? 0) + 1,
    })
    .eq("id", (profile as ProfileRecord).id)
  if (updateError) {
    console.error("[profile/lookup] failed to connect verified profile to device", updateError)
    return NextResponse.json({ error: "The profile was verified, but could not be connected to this device." }, { status: 500 })
  }

  const verifiedProfile = profile as ProfileRecord
  return NextResponse.json({
    profile: {
      id: verifiedProfile.id,
      email: verifiedProfile.email,
      name: verifiedProfile.name,
      whatsapp: verifiedProfile.whatsapp,
      gender: verifiedProfile.gender,
      level: verifiedProfile.level,
      faculty: verifiedProfile.faculty,
    },
  })
}
