import { GoogleGenerativeAI } from "@google/generative-ai"
import { NextResponse } from "next/server"

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "")

export async function POST(request: Request) {
  try {
    const { text } = await request.json()

    if (!text) {
      return NextResponse.json({ error: "Text is required" }, { status: 400 })
    }

    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash-exp" })

    const prompt = `You are Tobix AI, a helpful course assistant for Tobix Technology courses. 
A student has highlighted the following text from their course material and needs clarification:

"${text}"

Provide a clear, concise explanation of this content. Break it down into simple terms and provide examples if helpful. 
Keep your response under 200 words and focus on helping the student understand the concept better.`

    const result = await model.generateContent(prompt)
    const explanation = result.response.text()

    return NextResponse.json({ explanation })
  } catch (error) {
    console.error("Error in course AI:", error)
    return NextResponse.json({ error: "Failed to generate explanation" }, { status: 500 })
  }
}
