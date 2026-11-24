import { NextResponse } from "next/server"
import { createServiceClient } from "@/lib/supabase/service"
import { createClient } from "@/lib/supabase/server"
import { hasTrustedAdminRole } from "@/lib/admin-role"
import { createHash, timingSafeEqual } from "node:crypto"
import { headers } from "next/headers"

const MAX_ATTEMPTS = 5
const LOCKOUT_MINUTES = 15

// GET: Check if access code is set up (first-time setup check)
export async function GET() {
  const svc = createServiceClient()
  
  const { data } = await svc
    .from("site_settings")
    .select("value")
    .eq("key", "admin_access_code")
    .single()
  
  const isSetup = Boolean(data?.value && data.value.length > 0)
  
  return NextResponse.json({ isSetup })
}

// POST: Verify or set access code
export async function POST(req: Request) {
  const headersList = await headers()
  const ip = headersList.get("x-forwarded-for")?.split(",")[0] || "unknown"
  
  let payload: { code: string; action?: "verify" | "setup" }
  try {
    payload = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 })
  }
  
  const { code, action = "verify" } = payload
  
  if (!code || code.length < 6) {
    return NextResponse.json({ error: "Code must be at least 6 characters" }, { status: 400 })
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
  
  // Initial setup is restricted to authenticated admins, never anonymous visitors.
  if (action === "setup" && !currentCode) {
    const auth=await createClient()
    const {data:{user}}=await auth.auth.getUser()
    if(!hasTrustedAdminRole(user))return NextResponse.json({error:"Admin authentication required"},{status:403})
    await svc
      .from("site_settings")
      .update({ value: code })
      .eq("key", "admin_access_code")
    
    // Log successful setup
    await svc.from("admin_access_attempts").insert({
      ip_address: ip,
      attempt_type: "access_code",
      success: true,
    })
    
    return NextResponse.json({ success: true, message: "Access code set successfully" })
  }
  
  // Verify code
  const provided=createHash("sha256").update(code).digest()
  const expected=createHash("sha256").update(currentCode).digest()
  if (currentCode && timingSafeEqual(provided,expected)) {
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
