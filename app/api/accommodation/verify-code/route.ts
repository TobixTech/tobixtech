import { createClient } from "@/lib/supabase/server"
import { NextRequest } from "next/server"

export async function POST(req: NextRequest) {
  try {
    const { code, name } = await req.json()

    if (!code?.trim()) {
      return Response.json({ error: "Agreement code is required" }, { status: 400 })
    }
    if (!name?.trim()) {
      return Response.json({ error: "Your name is required to verify" }, { status: 400 })
    }

    const supabase = await createClient()

    // Look up the agreement code
    const { data: agreementCode, error } = await supabase
      .from("agreement_codes")
      .select("*")
      .eq("code", code.trim().toUpperCase())
      .maybeSingle()

    if (error || !agreementCode) {
      return Response.json({ error: "Invalid agreement code" }, { status: 404 })
    }

    if (agreementCode.status === "used") {
      return Response.json({ error: "This agreement code has already been used" }, { status: 409 })
    }

    // Mark the code as used and record the verifier's name
    await supabase
      .from("agreement_codes")
      .update({ status: "used", verified_by_name: name.trim() })
      .eq("id", agreementCode.id)

    // Reduce rooms_available on the accommodation by 1
    if (agreementCode.accommodation_id) {
      const { data: listing } = await supabase
        .from("accommodations")
        .select("rooms_available, name")
        .eq("id", agreementCode.accommodation_id)
        .single()

      if (listing) {
        const newRooms = Math.max(0, (listing.rooms_available ?? 1) - 1)
        await supabase
          .from("accommodations")
          .update({
            rooms_available: newRooms,
            // Mark as unavailable if no rooms left — admin can re-enable
            ...(newRooms === 0 ? { is_available: false } : {}),
          })
          .eq("id", agreementCode.accommodation_id)

        return Response.json({
          ok: true,
          accommodation_name: listing.name,
          negotiated_price: agreementCode.negotiated_price,
          verified_by_name: name.trim(),
          rooms_remaining: newRooms,
          is_full: newRooms === 0,
        })
      }
    }

    return Response.json({
      ok: true,
      verified_by_name: name.trim(),
      negotiated_price: agreementCode.negotiated_price,
    })
  } catch (err) {
    console.error("[verify-code]", err)
    return Response.json({ error: "Server error" }, { status: 500 })
  }
}
