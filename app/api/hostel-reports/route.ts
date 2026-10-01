import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
export async function POST(request: Request) {
  try {
    const body = await request.json(); const hostelName = typeof body.hostelName === "string" ? body.hostelName.trim().slice(0, 160) : ""; const issue = typeof body.issue === "string" ? body.issue.trim().slice(0, 2000) : ""; const contact = typeof body.contact === "string" ? body.contact.trim().slice(0, 254) : null
    if (hostelName.length < 2 || issue.length < 5) return NextResponse.json({ error: "Please provide the hostel name and explain what is wrong." }, { status: 400 })
    const supabase = await createClient(); const { error } = await supabase.from("hostel_reports").insert({ hostel_name: hostelName, issue, contact: contact || null })
    if (error) return NextResponse.json({ error: "Could not submit this report." }, { status: 500 })
    return NextResponse.json({ success: true })
  } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }) }
}
