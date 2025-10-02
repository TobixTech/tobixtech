import { type NextRequest, NextResponse } from "next/server"

// Use environment variable for API key
const GEMINI_API_KEY = process.env.GEMINI_API_KEY
const GEMINI_API_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent"

export async function POST(request: NextRequest) {
  try {
    const { messages } = await request.json()

    if (!messages || messages.length === 0) {
      return NextResponse.json({
        content: "Hi! I'm TOBIX AI, your tech assistant. How can I help you today?",
      })
    }

    // Get the latest user message
    const latestMessage = messages[messages.length - 1]
    const userMessage = latestMessage?.content || ""

    // Compact system prompt focused on Tobix Technology
    const systemPrompt = `You are TOBIX AI, the official AI assistant for Tobix Technology (tobixtech.name.ng).

ABOUT TOBIX TECHNOLOGY:
- Founded by Ikeh Dominion, a full-stack developer and digital marketing expert
- Offers professional web development, digital marketing courses, and tech training
- Specializes in: React, Next.js, Facebook Ads, Google Ads, TikTok Ads, Snapchat Ads, Pinterest Ads
- Based in Nigeria, serving clients globally
- Contact: tobixtech@gmail.com

YOUR EXPERTISE:
- Web Development: React, Next.js, JavaScript, TypeScript, Full-stack
- Digital Marketing: Facebook Ads, Google Ads, TikTok Ads, Social Media Marketing
- Tech Education: Course guidance, career advice, project help

RESPONSE STYLE:
- Keep responses concise (2-4 sentences max)
- Be direct and helpful
- Use bullet points for lists
- Stay on topic
- Complete your thoughts fully

Always provide clear, actionable advice. If you need more context, ask specific questions.`

    // Check if API key exists
    if (!GEMINI_API_KEY) {
      return NextResponse.json({
        content:
          "Hi! I'm TOBIX AI. The API is being configured. How can I help you learn about Tobix Technology's web development and digital marketing services?",
      })
    }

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
                text: `${systemPrompt}

User: ${userMessage}`,
              },
            ],
          },
        ],
      }),
    })

    const data = await response.json()
    return NextResponse.json(data)
  } catch (error) {
    console.error("Error in chat route:", error)
    return NextResponse.json({ content: "An error occurred while processing your request." })
  }
}
