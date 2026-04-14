import { generateText } from "ai"
import { createGroq } from "@ai-sdk/groq"
import { type NextRequest, NextResponse } from "next/server"

const groq = createGroq({ apiKey: process.env.GROQ_API_KEY })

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
- Always complete your thoughts fully — never cut off mid-sentence

Always provide clear, actionable advice. If you need more context, ask specific questions.`

export async function POST(request: NextRequest) {
  try {
    const { messages } = await request.json()

    if (!messages || messages.length === 0) {
      return NextResponse.json({ content: "Hi! I'm TOBIX AI, your tech assistant. How can I help you today?" })
    }

    const latestMessage = messages[messages.length - 1]
    const userMessage = latestMessage?.content || ""

    const { text } = await generateText({
      model: groq("llama-3.3-70b-versatile"),
      system: systemPrompt,
      prompt: userMessage,
      maxTokens: 800,
    })

    return NextResponse.json({ content: text })
  } catch (error) {
    console.error("Chat API error:", error)
    return NextResponse.json({
      content: "Hi! I'm TOBIX AI, your assistant for all things tech and digital marketing. What can I help you with?",
    })
  }
}
