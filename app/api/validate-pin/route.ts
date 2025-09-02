import { type NextRequest, NextResponse } from "next/server"

// Define valid PINs here - easy to edit
const VALID_PINS = [
  "46418", // Primary PIN
  "22948", // Secondary PIN
]

export async function POST(request: NextRequest) {
  try {
    const { pin, courseId } = await request.json()

    // Validate PIN format (5 digits)
    if (!pin || pin.length !== 5 || !/^\d{5}$/.test(pin)) {
      return NextResponse.json({ success: false, message: "Please enter a valid 5-digit PIN" }, { status: 400 })
    } 

    // Check if PIN is valid
    if (VALID_PINS.includes(pin)) {
      return NextResponse.json({
        success: true,
        message: "Access granted! Redirecting to course content...",
      })
    } else {
      return NextResponse.json({ success: false, message: "Invalid PIN. Please try again." }, { status: 401 })
    }
  } catch (error) {
    console.error("PIN validation error:", error)
    return NextResponse.json({ success: false, message: "Server error. Please try again." }, { status: 500 })
  }
}
