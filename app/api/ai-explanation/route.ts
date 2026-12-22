import { generateText } from "ai"
import { createGroq } from "@ai-sdk/groq"
import { NextResponse } from "next/server"

const groq = createGroq({ apiKey: process.env.GROQ_API_KEY })

const systemPrompt = `You are TOBIX AI, the official AI assistant for Tobix Technology (tobixfuoye.com.ng).

  ABOUT TOBIX TECHNOLOGY:
  - Founded by Ikeh Dominion, a full-stack developer and digital marketing expert
  - Offers professional web development, digital marketing courses, and tech training
  - Specializes in: React, Next.js, Facebook Ads, Google Ads, TikTok Ads, Snapchat Ads, Pinterest Ads
  - Based in Nigeria, serving clients globally
  - Contact: support@tobixfuoye.com.ng

  YOUR EXPERTISE:
  - Web Development: React, Next.js, JavaScript, TypeScript, Full-stack
  - Digital Marketing: Facebook Ads, Google Ads, TikTok Ads, Social Media Marketing
  - Tech Education: Course guidance, career advice, project help

  RESPONSE STYLE:
  - Keep responses concise (2-4 sentences max)
  - Be direct and helpful
  - Use bullet points for lists
  - Stay on topic
  - Always complete your thoughts fully

  Always provide clear, actionable advice.`

export async function POST(request: Request) {
  try {
    const { selectedText } = await request.json()

    if (!selectedText) {
      return NextResponse.json({ error: "No text selected" }, { status: 400 })
    }

    const { text } = await generateText({
      model: groq("llama-3.3-70b-versatile"),
      system: systemPrompt,
      prompt: `Explain the following text clearly and concisely:\n${selectedText}`,
      maxOutputTokens: 500,
    })

    return NextResponse.json({ explanation: text })
  } catch (error) {
    console.error("Error generating explanation:", error)
    return NextResponse.json({ error: "Failed to generate explanation. Please try again." }, { status: 500 })
  }
}
