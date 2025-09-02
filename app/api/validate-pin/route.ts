import { type NextRequest, NextResponse } from "next/server"

// Define the valid PINs for courses
const validPins = {
  "google-ads-mastery": "1234",
  "pinterest-ads-pro": "1234",
  "snapchat-ads-advanced": "1234",
  "tiktok-ads-mastery": "1234",
  "meta-facebook-ads": "12345", // or whatever the original PIN was
  "web-development-fundamentals": "12345", // or whatever the original PIN was
  "react-nextjs-bootcamp": "12345", // or whatever the original PIN was
}

export async function POST(request: NextRequest) {
  const { courseId, pin } = await request.json()

  // Validate the PIN
  const isValidPin = validPins[courseId] === pin

  if (isValidPin) {
    return NextResponse.json({ message: "PIN is valid" }, { status: 200 })
  } else {
    return NextResponse.json({ message: "Invalid PIN" }, { status: 401 })
  }
}
