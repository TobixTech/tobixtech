import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const reviewData = await request.json()

    // Validate required fields
    if (!reviewData.courseId || !reviewData.rating || !reviewData.comment) {
      return NextResponse.json({ error: "Course ID, rating, and comment are required" }, { status: 400 })
    }

    // Validate rating range
    if (reviewData.rating < 1 || reviewData.rating > 5) {
      return NextResponse.json({ error: "Rating must be between 1 and 5" }, { status: 400 })
    }

    // In a real application, you would:
    // 1. Authenticate the user
    // 2. Check if user has completed the course
    // 3. Check if user has already reviewed this course
    // 4. Save to database
    // 5. Send notification to admin for moderation
    // 6. Update course average rating

    console.log("New course review received:", {
      courseId: reviewData.courseId,
      rating: reviewData.rating,
      comment: reviewData.comment.substring(0, 100) + "...",
      submittedAt: new Date().toISOString(),
    })

    // Simulate processing delay
    await new Promise((resolve) => setTimeout(resolve, 1000))

    return NextResponse.json({
      success: true,
      message: "Review submitted successfully",
      reviewId: `REV-${Date.now()}`,
    })
  } catch (error) {
    console.error("Error processing course review:", error)
    return NextResponse.json({ error: "Failed to process review" }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const courseId = searchParams.get("courseId")

    if (!courseId) {
      return NextResponse.json({ error: "Course ID is required" }, { status: 400 })
    }

    // In a real application, you would fetch reviews from database
    const mockReviews = [
      {
        id: 1,
        courseId,
        studentName: "John Doe",
        rating: 5,
        comment: "Excellent course! Very comprehensive and well-structured.",
        date: "2024-01-15",
        helpful: 12,
        notHelpful: 1,
        verified: true,
      },
    ]

    return NextResponse.json({
      reviews: mockReviews,
      averageRating: 4.5,
      totalReviews: mockReviews.length,
    })
  } catch (error) {
    console.error("Error fetching course reviews:", error)
    return NextResponse.json({ error: "Failed to fetch reviews" }, { status: 500 })
  }
}
