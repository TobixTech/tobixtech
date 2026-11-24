import { hasTrustedAdminRole } from "@/lib/admin-role"
import { createServerClient } from "@supabase/ssr"
import { type NextRequest, NextResponse } from "next/server"
import { createServiceClient } from "@/lib/supabase/service"
import { sendAccommodationNotification } from "@/lib/email"

export async function POST(req: NextRequest) {
  // The admin page is protected by the Supabase session. Requiring a separate
  // localStorage password here made valid admins fail with Unauthorized.
  let response = NextResponse.next({ request: req })
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => req.cookies.getAll(),
        setAll: (cookiesToSet) => {
          cookiesToSet.forEach(({ name, value }) => req.cookies.set(name, value))
          response = NextResponse.next({ request: req })
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
        },
      },
    },
  )
  const { data: { user } } = await supabase.auth.getUser()
  if (!user || !hasTrustedAdminRole(user)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  // Keep compatibility with server-side admin password setups, but never make
  // the browser send or store that secret.
  const adminPassword = req.headers.get("x-admin-password")
  if (process.env.ADMIN_PASSWORD && adminPassword && adminPassword !== process.env.ADMIN_PASSWORD) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { accommodationId } = await req.json().catch(() => ({}))
  if (!accommodationId) return NextResponse.json({ error: "accommodationId required" }, { status: 400 })

  const db = createServiceClient()
  const { data: accommodation, error: accommodationError } = await db
    .from("accommodations")
    .select("id,name,location,type,min_price,max_price,rooms_available,amenities,description,image_url,is_available")
    .eq("id", accommodationId)
    .single()

  if (accommodationError || !accommodation) return NextResponse.json({ error: "Accommodation not found" }, { status: 404 })
  if (!accommodation.is_available) return NextResponse.json({ error: "Make the accommodation available before notifying users" }, { status: 400 })

  // Email collection for bookings does not imply consent to accommodation alerts.
  const { data: preferences, error: preferencesError } = await db.from("email_preferences")
    .select("email").eq("accommodation_updates", true).limit(200)
  if (preferencesError) return NextResponse.json({ error: "Could not verify subscriber preferences" }, { status: 503 })
  const subscribedEmails = [...new Set((preferences ?? []).map(p => p.email.toLowerCase()))]
  if (!subscribedEmails.length) return NextResponse.json({ error: "No students have opted in to accommodation alerts" }, { status: 400 })
  const { data: profiles, error: profilesError } = await db.from("user_profiles")
    .select("email,name").in("email", subscribedEmails)
  if (profilesError) return NextResponse.json({ error: "Could not load recipients" }, { status: 500 })
  const consented = new Set(subscribedEmails)
  const recipients = [...new Map((profiles ?? []).filter(p => p.email && consented.has(p.email.toLowerCase()))
    .map(p => [p.email!.toLowerCase(), { email: p.email!, name: p.name ?? "Student" }])).values()]
  if (!recipients.length) return NextResponse.json({ error: "No users with email addresses found" }, { status: 400 })

  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://tobixfuoye.com.ng"
  const payload = {
    recipientName: "Student",
    accommodationName: accommodation.name,
    location: accommodation.location,
    accommodationType: accommodation.type,
    minPrice: accommodation.min_price,
    maxPrice: accommodation.max_price,
    roomsAvailable: accommodation.rooms_available,
    amenities: accommodation.amenities ?? [],
    description: accommodation.description,
    imageUrl: accommodation.image_url,
    accommodationUrl: `${baseUrl}/accommodation#${accommodation.id}`,
  }

  const results = { sent: 0, failed: 0, errors: [] as string[] }
  for (let index = 0; index < recipients.length; index += 2) {
    await Promise.all(recipients.slice(index, index + 2).map(async (recipient) => {
      const result = await sendAccommodationNotification(recipient.email, { ...payload, recipientName: recipient.name })
      if (result.ok) results.sent++
      else { results.failed++; results.errors.push(`${recipient.email}: ${result.error}`) }
    }))
    if (index + 2 < recipients.length) await new Promise((resolve) => setTimeout(resolve, 400))
  }

  return NextResponse.json({ ok: results.sent > 0, accommodationId, recipients: recipients.length, ...results, errors: results.errors.slice(0, 10) })
}
