import { type NextRequest, NextResponse } from "next/server"

const COURSE_PINS = {
  "google-ads-mastery": "1111",
  "meta-facebook-ads": "1111",
  "pinterest-ads-pro": "1111",
  "snapchat-ads-advanced": "1111",
  "web-development-fundamentals": "1111",
  "react-nextjs-bootcamp": "1111",
}

export async function POST(request: NextRequest) {
  try {
    const { courseId, pin } = await request.json()

    const validPin = COURSE_PINS[courseId as keyof typeof COURSE_PINS]
    const isValid = pin === validPin

    return NextResponse.json({ valid: isValid })
  } catch (error) {
    console.error("Error validating PIN:", error)
    return NextResponse.json({ valid: false }, { status: 500 })
  }
}
