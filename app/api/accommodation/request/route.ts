import { NextResponse } from "next/server"
import { createServiceClient } from "@/lib/supabase/service"

// POST /api/accommodation/request
//
// Public endpoint. Anyone (logged-in or anonymous) can submit a room
// request. Service-role client is used so anonymous users CAN insert
// without us having to weaken RLS policies on the table.
//
// Body shape (all required unless flagged optional):
//   full_name         string
//   whatsapp          string  (digits + optional +; we strip non-digits server-side)
//   budget_min        number  (NGN per year)
//   budget_max        number  (NGN per year, >= budget_min)
//   room_type         "self_con" | "single" | "shared" | "en_suite" | "flat" | "any"
//   area              string  (free text)
//   occupants_pref    1 | 2 | 3 | 4
//   gender_pref       "male" | "female" | "mixed" | "no_preference"   (optional)
//   move_in_window    "this_month" | "next_month" | "next_semester" | "flexible" (optional)
//   open_to_roommates boolean (optional, default false)
//   must_haves        string[] (optional)
//   notes             string  (optional, max 1000 chars)
export async function POST(req: Request) {
  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 })
  }

  // Coerce + validate. Keep messages user-friendly so the form can
  // surface them inline.
  const fullName = String(body.full_name ?? "").trim()
  const whatsappRaw = String(body.whatsapp ?? "").trim()
  const whatsapp = whatsappRaw.replace(/[^\d+]/g, "")
  const budgetMin = Number(body.budget_min)
  const budgetMax = Number(body.budget_max)
  const roomType = String(body.room_type ?? "").trim()
  const area = String(body.area ?? "").trim()
  const occupantsPref = Number(body.occupants_pref)
  const genderPref = String(body.gender_pref ?? "no_preference").trim()
  const moveInWindow = String(body.move_in_window ?? "flexible").trim()
  const openToRoommates = !!body.open_to_roommates
  const mustHaves = Array.isArray(body.must_haves)
    ? (body.must_haves as unknown[]).map((v) => String(v)).filter(Boolean).slice(0, 12)
    : []
  const notes = String(body.notes ?? "").trim().slice(0, 1000)

  if (fullName.length < 2) return NextResponse.json({ error: "Please enter your full name." }, { status: 400 })
  if (whatsapp.length < 10) return NextResponse.json({ error: "Please enter a valid WhatsApp number." }, { status: 400 })
  if (!Number.isFinite(budgetMin) || budgetMin < 0) return NextResponse.json({ error: "Minimum budget must be a positive number." }, { status: 400 })
  if (!Number.isFinite(budgetMax) || budgetMax < budgetMin) return NextResponse.json({ error: "Maximum budget must be greater than or equal to the minimum." }, { status: 400 })
  if (!roomType) return NextResponse.json({ error: "Please pick a room type." }, { status: 400 })
  if (!area) return NextResponse.json({ error: "Please tell us your preferred area." }, { status: 400 })
  if (![1, 2, 3, 4].includes(occupantsPref)) return NextResponse.json({ error: "Tell us how many people will stay (1–4)." }, { status: 400 })

  const allowedRoomTypes = new Set(["self_con", "single", "shared", "en_suite", "flat", "any"])
  if (!allowedRoomTypes.has(roomType)) return NextResponse.json({ error: "Unknown room type." }, { status: 400 })

  const allowedGender = new Set(["male", "female", "mixed", "no_preference"])
  if (!allowedGender.has(genderPref)) return NextResponse.json({ error: "Unknown gender preference." }, { status: 400 })

  const allowedWindow = new Set(["this_month", "next_month", "next_semester", "flexible"])
  if (!allowedWindow.has(moveInWindow)) return NextResponse.json({ error: "Unknown move-in window." }, { status: 400 })

  const db = createServiceClient()
  const { data, error } = await db
    .from("accommodation_requests")
    .insert({
      full_name: fullName,
      whatsapp,
      budget_min: Math.round(budgetMin),
      budget_max: Math.round(budgetMax),
      room_type: roomType,
      area,
      occupants_pref: occupantsPref,
      gender_pref: genderPref,
      move_in_window: moveInWindow,
      open_to_roommates: openToRoommates,
      must_haves: mustHaves,
      notes,
    })
    .select("id")
    .single()

  if (error) {
    console.error("[accommodation/request] insert failed:", error.message)
    return NextResponse.json({ error: "Could not save your request. Please try again." }, { status: 500 })
  }

  return NextResponse.json({ ok: true, id: data?.id })
}
