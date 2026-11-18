import { hasTrustedAdminRole } from "@/lib/admin-role"
import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"
import { headers } from "next/headers"

const MAX_ATTEMPTS = 3
const LOCKOUT_MINUTES = 30

// GET: Check if settings PIN is set up
export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!hasTrustedAdminRole(user)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  
  const svc = createServiceClient()
  const { data } = await svc
    .from("site_settings")
    .select("value")
    .eq("key", "admin_settings_pin")
    .single()
  
  const isSetup = Boolean(data?.value && data.value.length > 0)
  
  return NextResponse.json({ isSetup })
}

// POST: Verify or set settings PIN
export async function POST(req: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!hasTrustedAdminRole(user)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  
  const headersList = await headers()
  const ip = headersList.get("x-forwarded-for")?.split(",")[0] || "unknown"
  
  let payload: { pin: string; action?: "verify" | "setup" | "change"; newPin?: string }
  try {
    payload = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 })
  }
  
  const { pin, action = "verify", newPin } = payload
  
  if (!pin || pin.length < 4) {
    return NextResponse.json({ error: "PIN must be at least 4 digits" }, { status: 400 })
  }
  
  const svc = createServiceClient()
  
  // Check rate limiting
  const thirtyMinutesAgo = new Date(Date.now() - LOCKOUT_MINUTES * 60 * 1000).toISOString()
  const { data: recentAttempts } = await svc
    .from("admin_access_attempts")
    .select("id")
    .eq("ip_address", ip)
    .eq("attempt_type", "settings_pin")
    .eq("success", false)
    .gte("created_at", thirtyMinutesAgo)
  
  if ((recentAttempts?.length ?? 0) >= MAX_ATTEMPTS) {
    return NextResponse.json(
      { error: `Too many failed attempts. Try again in ${LOCKOUT_MINUTES} minutes.` },
      { status: 429 }
    )
  }
  
  // Get current PIN
  const { data: setting } = await svc
    .from("site_settings")
    .select("value")
    .eq("key", "admin_settings_pin")
    .single()
  
  const currentPin = setting?.value || ""
  
  // First-time setup
  if (action === "setup" && !currentPin) {
    await svc
      .from("site_settings")
      .update({ value: pin })
      .eq("key", "admin_settings_pin")
    
    await svc.from("admin_access_attempts").insert({
      ip_address: ip,
      attempt_type: "settings_pin",
      success: true,
    })
    
    return NextResponse.json({ success: true, message: "Settings PIN set successfully" })
  }
  
  // Verify PIN
  if (pin === currentPin) {
    await svc.from("admin_access_attempts").insert({
      ip_address: ip,
      attempt_type: "settings_pin",
      success: true,
    })
    
    // If changing PIN
    if (action === "change" && newPin && newPin.length >= 4) {
      await svc
        .from("site_settings")
        .update({ value: newPin })
        .eq("key", "admin_settings_pin")
      
      return NextResponse.json({ success: true, message: "PIN changed successfully" })
    }
    
    return NextResponse.json({ success: true })
  }
  
  // Log failed attempt
  await svc.from("admin_access_attempts").insert({
    ip_address: ip,
    attempt_type: "settings_pin",
    success: false,
  })
  
  const remaining = MAX_ATTEMPTS - ((recentAttempts?.length ?? 0) + 1)
  return NextResponse.json(
    { error: `Invalid PIN. ${remaining} attempts remaining.` },
    { status: 401 }
  )
}
