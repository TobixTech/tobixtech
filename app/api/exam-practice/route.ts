import { NextRequest, NextResponse } from "next/server"
import { listPublishedExams } from "@/lib/exam-practice"

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const exams = await listPublishedExams({
      school: searchParams.get("school") || undefined,
      department: searchParams.get("department") || undefined,
      level: searchParams.get("level") || undefined,
    })
    return NextResponse.json({ exams })
  } catch (error) {
    console.error("[exam-practice] failed to list exams", error)
    return NextResponse.json({ error: "Unable to load practice exams" }, { status: 500 })
  }
}
