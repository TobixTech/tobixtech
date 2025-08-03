import { type NextRequest, NextResponse } from "next/server"

// Store PINs securely on the server side
const COURSE_PINS = {
  "meta-facebook-ads": ["46418", "29485", "52887"],
  "web-development-fundamentals": ["78901", "23456", "67890"],
  "react-nextjs-bootcamp": ["11223", "44556", "77889"],
}

export async function POST(request: NextRequest) {
  try {
    const { courseId, pin } = await request.json()

    // Validate input
    if (!courseId || !pin) {
      return NextResponse.json({ valid: false, error: "Missing courseId or pin" }, { status: 400 })
    }

    // Check if course exists
    if (!COURSE_PINS[courseId as keyof typeof COURSE_PINS]) {
      return NextResponse.json({ valid: false, error: "Invalid course" }, { status: 400 })
    }

    // Validate PIN
    const validPins = COURSE_PINS[courseId as keyof typeof COURSE_PINS]
    const isValid = validPins.includes(pin)

    if (isValid) {
      // In a real application, you might want to:
      // 1. Mark the PIN as used (if single-use)
      // 2. Create a user session
      // 3. Log the access for analytics

      return NextResponse.json({ valid: true })
    } else {
      return NextResponse.json({ valid: false })
    }
  } catch (error) {
    console.error("PIN validation error:", error)
    return NextResponse.json({ valid: false, error: "Server error" }, { status: 500 })
  }
}
