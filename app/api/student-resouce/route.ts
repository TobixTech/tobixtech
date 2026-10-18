import { NextResponse } from "next/server"
import { listPublishedStudentResources } from "@/lib/student-resources"

export async function GET() {
  try {
    const resources = await listPublishedStudentResources()
    return NextResponse.json({ resources })
  } catch (error) {
    console.error("[student-resources] failed to list resources", error)
    return NextResponse.json({ error: "Unable to load study resources" }, { status: 500 })
  }
}

