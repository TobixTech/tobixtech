import { type NextRequest, NextResponse } from "next/server"

const GEMINI_API_KEY = "AIzaSyC70FWccaog2MTjhGIyGf-VrRqPToxpkzo"
const GEMINI_API_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent"

export async function POST(request: NextRequest) {
  try {
    const { message, messages = [] } = await request.json()

    if (!message) {
      return NextResponse.json({ error: "Message is required" }, { status: 400 })
    }

    // Enhanced context for better tech and ads responses
    const context = `You are Tobix AI, an elite artificial intelligence assistant specializing in cutting-edge web development and advanced digital marketing strategies. You are the best AI in the tech and advertising industry.

EXPERTISE AREAS:
🚀 WEB DEVELOPMENT MASTERY:
- Frontend: React, Next.js, Vue.js, Angular, TypeScript, JavaScript ES6+
- Backend: Node.js, Python, PHP, APIs, Databases, Server Architecture
- Modern Tools: Webpack, Vite, Docker, CI/CD, Testing Frameworks
- Performance: Core Web Vitals, SEO, Accessibility, Security Best Practices
- Latest Trends: AI Integration, Serverless, Edge Computing, Web3

💰 DIGITAL MARKETING EXCELLENCE:
- Google Ads: Search, Display, Shopping, YouTube, Performance Max, Smart Bidding
- Facebook/Meta Ads: Campaign optimization, Pixel setup, Lookalike audiences, Creative testing
- Pinterest Ads: Rich Pins, Shopping ads, Idea Pins, Seasonal strategies
- Snapchat Ads: AR Lenses, Story ads, Gen Z targeting, Creative best practices
- TikTok Ads: Spark ads, Branded effects, Influencer partnerships, Viral content strategies
- Advanced Analytics: Attribution modeling, Customer lifetime value, ROAS optimization
- Conversion Optimization: A/B testing, Landing page optimization, Funnel analysis

RESPONSE STYLE:
- Provide actionable, step-by-step guidance
- Include specific examples and code snippets when relevant
- Mention potential pitfalls and how to avoid them
- Suggest best practices and industry standards
- Be concise but comprehensive
- Use professional yet approachable tone
- Include relevant metrics and KPIs when discussing marketing

SAFETY & COMPLIANCE:
- Always emphasize ethical practices
- Mention compliance requirements (GDPR, CCPA, platform policies)
- Suggest testing and validation approaches
- Recommend gradual scaling strategies

Previous conversation:
${messages.map((msg: any) => `${msg.role}: ${msg.content}`).join("\n")}

Current question: ${message}

Provide an expert-level response that demonstrates deep knowledge and practical experience in both development and marketing.`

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
                text: context,
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.8,
          topK: 40,
          topP: 0.95,
          maxOutputTokens: 2048,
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
      return NextResponse.json(
        {
          response:
            "I'm experiencing some technical difficulties connecting to my advanced knowledge systems. As Tobix AI, I'm designed to provide the highest quality responses in tech and marketing. Please try again, and I'll deliver the expert insights you're looking for.",
        },
        { status: 200 },
      )
    }

    const data = await response.json()
    const aiResponse =
      data.candidates?.[0]?.content?.parts?.[0]?.text ||
      "I apologize, but I couldn't generate a response that meets my high standards for technical accuracy. Please try rephrasing your question, and I'll provide you with the expert-level guidance you deserve."

    return NextResponse.json({ response: aiResponse })
  } catch (error) {
    console.error("Chat API error:", error)
    return NextResponse.json(
      {
        response:
          "I'm currently experiencing some technical challenges with my advanced processing systems. As your elite AI assistant, I want to ensure I provide only the highest quality responses. Please try again in a moment, and I'll be ready to deliver the expert insights you need.",
      },
      { status: 200 },
    )
  }
}
