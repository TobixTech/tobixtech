import { createClient } from "@/lib/supabase/server"
import { NextRequest } from "next/server"

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const {
      applicant_name, applicant_email, applicant_phone,
      hostel_name, location, type, min_price, max_price,
      rooms_available, landlord_whatsapp, description, amenities,
      partner_token, lister_type,
    } = body

    if (!applicant_name || !applicant_email || !applicant_phone ||
        !hostel_name || !location || !type || !min_price || !max_price ||
        !rooms_available || !landlord_whatsapp) {
      return Response.json({ error: "Missing required fields" }, { status: 400 })
    }

    const supabase = await createClient()

    // Check if new listings are currently open
    const { data: setting } = await supabase
      .from("site_settings")
      .select("value")
      .eq("key", "listings_open")
      .single()
    if (setting?.value === "false") {
      return Response.json({ error: "New hostel listings are currently closed. Please check back later." }, { status: 503 })
    }

    const { data, error } = await supabase
      .from("hostel_applications")
      .insert({
        applicant_name: applicant_name.trim(),
        applicant_email: applicant_email.trim().toLowerCase(),
        applicant_phone: applicant_phone.trim(),
        hostel_name: hostel_name.trim(),
        location: location.trim(),
        type,
        min_price: Number(min_price),
        max_price: Number(max_price),
        rooms_available: Number(rooms_available),
        landlord_whatsapp: landlord_whatsapp.trim(),
        description: description?.trim() ?? null,
        amenities: amenities ?? [],
        status: "pending",
        partner_token: partner_token ?? null,
        lister_type: lister_type ?? "owner",
      })
      .select("id")
      .single()

    if (error) {
      console.error("[hostel-partner/apply]", error)
      return Response.json({ error: "Failed to submit application" }, { status: 500 })
    }

    return Response.json({ id: data.id })
  } catch (err) {
    console.error("[hostel-partner/apply] parse error:", err)
    return Response.json({ error: "Invalid request" }, { status: 400 })
  }
}
