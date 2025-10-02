import { type NextRequest, NextResponse } from "next/server"

// Use your Gemini API key
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || "AIzaSyCt_oorzkdoO-GsGfZFgCtpUJ3JGpl-uKs"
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
- Always complete your thoughts fully - never cut off mid-sentence

Always provide clear, actionable advice. If you need more context, ask specific questions.`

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
                text: `${systemPrompt}\n\nUser: ${userMessage}\n\nAssistant:`,
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.7,
          topK: 40,
          topP: 0.95,
          maxOutputTokens: 800,
          stopSequences: [],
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
      const errorText = await response.text()
      console.error("Gemini API error:", response.status, errorText)
      return NextResponse.json({
        content:
          "Hi! I'm TOBIX AI. How can I help you with web development, digital marketing, or our courses at Tobix Technology?",
      })
    }

    const data = await response.json()
    const aiResponse = data.candidates?.[0]?.content?.parts?.[0]?.text

    if (!aiResponse) {
      return NextResponse.json({
        content: "I'm here to help! Ask me about web development, digital marketing, or Tobix Technology's courses.",
      })
    }

    return NextResponse.json({ content: aiResponse })
  } catch (error) {
    console.error("Chat API error:", error)
    return NextResponse.json({
      content: "Hi! I'm TOBIX AI, your assistant for all things tech and digital marketing. What can I help you with?",
    })
  }
}
