import { NextResponse } from "next/server"
import { createServiceClient } from "@/lib/supabase/service"
import { headers } from "next/headers"

const MAX_ATTEMPTS = 5
const LOCKOUT_MINUTES = 15

// POST: Verify access code only (no setup allowed)
export async function POST(req: Request) {
  const headersList = await headers()
  const ip = headersList.get("x-forwarded-for")?.split(",")[0] || "unknown"
  
  let payload: { code: string }
  try {
    payload = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 })
  }
  
  const { code } = payload
  
  if (!code) {
    return NextResponse.json({ error: "Code is required" }, { status: 400 })
  }
  
  const svc = createServiceClient()
  
  // Check rate limiting
  const fifteenMinutesAgo = new Date(Date.now() - LOCKOUT_MINUTES * 60 * 1000).toISOString()
  const { data: recentAttempts } = await svc
    .from("admin_access_attempts")
    .select("id")
    .eq("ip_address", ip)
    .eq("attempt_type", "access_code")
    .eq("success", false)
    .gte("created_at", fifteenMinutesAgo)
  
  if ((recentAttempts?.length ?? 0) >= MAX_ATTEMPTS) {
    return NextResponse.json(
      { error: `Too many failed attempts. Try again in ${LOCKOUT_MINUTES} minutes.` },
      { status: 429 }
    )
  }
  
  // Get current code
  const { data: setting } = await svc
    .from("site_settings")
    .select("value")
    .eq("key", "admin_access_code")
    .single()
  
  const currentCode = setting?.value || ""
  
  // Verify code
  if (code === currentCode) {
    // Log successful attempt
    await svc.from("admin_access_attempts").insert({
      ip_address: ip,
      attempt_type: "access_code",
      success: true,
    })
    
    return NextResponse.json({ success: true })
  }
  
  // Log failed attempt
  await svc.from("admin_access_attempts").insert({
    ip_address: ip,
    attempt_type: "access_code",
    success: false,
  })
  
  const remaining = MAX_ATTEMPTS - ((recentAttempts?.length ?? 0) + 1)
  return NextResponse.json(
    { error: `Invalid code. ${remaining} attempts remaining.` },
    { status: 401 }
  )
}
