import { type NextRequest, NextResponse } from "next/server"

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || "AIzaSyCt_oorzkdoO-GsGfZFgCtpUJ3JGpl-uKs"
const GEMINI_API_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent"

export async function POST(request: NextRequest) {
  try {
    const { text } = await request.json()

    if (!text) {
      return NextResponse.json({ explanation: "Please provide text to explain." })
    }

    const systemPrompt = `You are Tobix AI Course Assistant, helping students understand course content better.

Your role:
- Explain highlighted text in simple, clear terms
- Break down complex concepts into easy-to-understand explanations
- Provide practical examples when helpful
- Keep responses concise (2-4 sentences)
- Be encouraging and supportive

The student has highlighted this text from their course material. Explain it clearly:`

    const response = await fetch(`${GEMINI_API_URL}?key=${GEMINI_API_KEY}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: `${systemPrompt}\n\n"${text}"\n\nProvide a clear, helpful explanation:`,
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.7,
          topK: 40,
          topP: 0.95,
          maxOutputTokens: 500,
        },
        safetySettings: [
          {
            category: "HARM_CATEGORY_HARASSMENT",
            threshold: "BLOCK_MEDIUM_AND_ABOVE",
          },
          {
            category: "HARM_CATEGORY_HATE_SPEECH",
            threshold: "BLOCK_MEDIUM_AND_ABOVE",
          },
          {
            category: "HARM_CATEGORY_SEXUALLY_EXPLICIT",
            threshold: "BLOCK_MEDIUM_AND_ABOVE",
          },
          {
            category: "HARM_CATEGORY_DANGEROUS_CONTENT",
            threshold: "BLOCK_MEDIUM_AND_ABOVE",
          },
        ],
      }),
    })

    if (!response.ok) {
      console.error("Gemini API error:", response.status)
      return NextResponse.json({
        explanation: "I'm having trouble generating an explanation right now. Please try again.",
      })
    }

    const data = await response.json()
    const aiResponse = data.candidates?.[0]?.content?.parts?.[0]?.text

    if (!aiResponse) {
      return NextResponse.json({
        explanation: "I couldn't generate an explanation. Please try selecting different text.",
      })
    }

    return NextResponse.json({ explanation: aiResponse })
  } catch (error) {
    console.error("Course AI error:", error)
    return NextResponse.json({
      explanation: "An error occurred while generating the explanation. Please try again.",
    })
  }
}
