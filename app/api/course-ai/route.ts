import { type NextRequest, NextResponse } from "next/server"
import { GoogleGenerativeAI } from "@google/generative-ai"

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "")

export async function POST(request: NextRequest) {
  try {
    const { text } = await request.json()

    if (!text) {
      return NextResponse.json({ error: "Text is required" }, { status: 400 })
    }

    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash-exp" })

    const prompt = `You are Tobix AI, a helpful course assistant for Tobix Technology courses. 
A student has highlighted this text and needs clarification:

"${text}"

Please provide a clear, concise, and helpful explanation of this concept. Keep it:
- Easy to understand
- Practical with examples if relevant
- Under 200 words
- Focused on digital marketing/web development context

Explanation:`

    const result = await model.generateContent(prompt)
    const response = result.response
    const explanation = response.text()

    return NextResponse.json({ explanation })
  } catch (error) {
    console.error("Course AI error:", error)
    return NextResponse.json({ error: "Failed to generate explanation" }, { status: 500 })
  }
}
