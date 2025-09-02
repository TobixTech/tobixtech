import { type NextRequest, NextResponse } from "next/server"

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || "AIzaSyC70FWccaog2MTjhGIyGf-VrRqPToxpkzo"
const GEMINI_API_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-latest:generateContent"

export async function POST(request: NextRequest) {
  try {
    const { messages } = await request.json()

    if (!messages || messages.length === 0) {
      return NextResponse.json({ content: "Hello! How can I help you today?" })
    }

    // Get the latest user message
    const latestMessage = messages[messages.length - 1]
    const userMessage = latestMessage?.content || ""

    // Enhanced system prompt for TOBIX AI
    const systemPrompt = `You are TOBIX AI, the world's most advanced AI assistant specializing in technology and digital advertising. You are the expert AI for Tobix Technology.

CORE EXPERTISE:
🚀 Web Development: React, Next.js, TypeScript, JavaScript, Full-stack development, Mobile apps, Cloud platforms, APIs, DevOps, UI/UX, Performance optimization, Security

💰 Digital Marketing: Google Ads, Facebook/Instagram Ads, TikTok Ads, Snapchat Ads, Pinterest Ads, LinkedIn Ads, SEO, Email marketing, Social media strategy, Analytics, Conversion optimization

🎯 Advanced Advertising: Campaign optimization, Audience targeting, Creative strategy, A/B testing, Budget allocation, Retargeting, Cross-platform coordination, ROI optimization

RESPONSE STYLE:
- Professional yet approachable
- Provide actionable, step-by-step guidance
- Use clear explanations with examples
- Include best practices and metrics
- Emphasize ethical practices
- Offer both beginner and advanced insights

Always provide practical, actionable advice that helps users achieve real business results.`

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
                text: `${systemPrompt}\n\nUser question: ${userMessage}\n\nProvide a helpful, expert response:`,
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.7,
          topK: 40,
          topP: 0.95,
          maxOutputTokens: 1024,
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
      console.error("Gemini API error:", response.status, response.statusText)
      const errorText = await response.text()
      console.error("Error details:", errorText)

      return NextResponse.json({
        content:
          "I'm TOBIX AI, your expert tech and marketing assistant. I'm ready to help you with web development, digital advertising, and business growth strategies. What would you like to know?",
      })
    }

    const data = await response.json()
    console.log("Gemini response:", data)

    const aiResponse = data.candidates?.[0]?.content?.parts?.[0]?.text

    if (!aiResponse) {
      return NextResponse.json({
        content:
          "I'm here to help you with technology and digital marketing questions. Could you please rephrase your question or ask about web development, advertising strategies, or business growth?",
      })
    }

    return NextResponse.json({ content: aiResponse })
  } catch (error) {
    console.error("Chat API error:", error)
    return NextResponse.json({
      content:
        "Hello! I'm TOBIX AI, your expert assistant for technology and digital marketing. I'm ready to help you with web development, advertising campaigns, and business strategies. What can I assist you with today?",
    })
  }
}
