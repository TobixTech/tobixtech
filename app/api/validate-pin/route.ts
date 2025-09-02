import { type NextRequest, NextResponse } from "next/server"

// COURSE PINS - Easy to edit and change
const VALID_PINS = [
  "46418", // Primary PIN
  "22948", // Secondary PIN
]

export async function POST(request: NextRequest) {
  try {
    const { pin, courseId } = await request.json()

    // Validate PIN format (5 digits)
    if (!pin || typeof pin !== "string" || pin.length !== 5 || !/^\d{5}$/.test(pin)) {
      return NextResponse.json({ valid: false, error: "PIN must be exactly 5 digits" }, { status: 400 })
    }

    // Check if PIN is valid (works for all courses)
    const isValidPin = VALID_PINS.includes(pin)

    if (isValidPin) {
      return NextResponse.json({
        valid: true,
        courseId,
        message: "Access granted",
      })
    } else {
      return NextResponse.json({ valid: false, error: "Invalid PIN" }, { status: 401 })
    }
  } catch (error) {
    console.error("PIN validation error:", error)
    return NextResponse.json({ valid: false, error: "Server error" }, { status: 500 })
  }
}
