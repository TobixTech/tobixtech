import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const { courseId, pin } = await request.json()

    // All courses use PIN: 1111
    const validPin = "1111"

    const validCourses = [
      "google-ads-mastery",
      "facebook-ads-pro",
      "pinterest-ads-pro",
      "snapchat-ads-advanced",
      "web-development-fundamentals",
      "react-nextjs-bootcamp",
    ]

    if (!validCourses.includes(courseId)) {
      return NextResponse.json({ valid: false, message: "Invalid course" })
    }

    if (pin === validPin) {
      return NextResponse.json({ valid: true, message: "Access granted" })
    } else {
      return NextResponse.json({ valid: false, message: "Invalid PIN" })
    }
  } catch (error) {
    return NextResponse.json({ valid: false, message: "Server error" }, { status: 500 })
  }
}
