import { type NextRequest, NextResponse } from "next/server"

// In production, store these in environment variables or a secure database
const COURSE_PINS = {
  "meta-facebook-ads": ["46418", "29485", "52887"],
  "web-development-fundamentals": ["12345", "67890", "11111"],
  "react-nextjs-bootcamp": ["54321", "98765", "22222"],
}

export async function POST(request: NextRequest) {
  try {
    const { courseId, pin } = await request.json()

    if (!courseId || !pin) {
      return NextResponse.json({ valid: false, message: "Missing courseId or pin" }, { status: 400 })
    }

    const validPins = COURSE_PINS[courseId as keyof typeof COURSE_PINS]

    if (!validPins) {
      return NextResponse.json({ valid: false, message: "Invalid course" }, { status: 400 })
    }

    const isValid = validPins.includes(pin)

    return NextResponse.json({
      valid: isValid,
      message: isValid ? "PIN validated successfully" : "Invalid PIN",
    })
  } catch (error) {
    console.error("PIN validation error:", error)
    return NextResponse.json({ valid: false, message: "Server error" }, { status: 500 })
  }
}
