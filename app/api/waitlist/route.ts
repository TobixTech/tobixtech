import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
const features = new Set(["study-resources", "exam-practice", "student-tools"])
function validContact(value: string) { return /^(?:[^\s@]+@[^\s@]+\.[^\s@]+|\+?[0-9][0-9\s-]{7,})$/.test(value) }
export async function POST(request: Request) {
  try {
    const body = await request.json(); const contact = typeof body.contact === "string" ? body.contact.trim().toLowerCase().slice(0, 254) : ""; const feature = typeof body.feature === "string" ? body.feature : ""
    if (!features.has(feature) || contact.length < 3 || !validContact(contact)) return NextResponse.json({ error: "Enter a valid email or phone number." }, { status: 400 })
    const supabase = await createClient()
    const { error } = await supabase.from("waitlist").insert({ contact, feature })
    if (error?.code === "23505") return NextResponse.json({ duplicate: true })
    if (error) return NextResponse.json({ error: "Could not save your request." }, { status: 500 })
    return NextResponse.json({ success: true })
  } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }) }
}
