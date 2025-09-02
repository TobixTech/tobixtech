import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const { message, courseContext } = await request.json()

    if (!message) {
      return NextResponse.json({ error: "Message is required" }, { status: 400 })
    }

    const apiKey = process.env.GEMINI_API_KEY

    if (!apiKey) {
      // Fallback response when API key is not configured
      const fallbackResponse = generateFallbackResponse(message, courseContext)
      return NextResponse.json({ response: fallbackResponse })
    }

    // Prepare the prompt with course context if available
    let prompt = `You are an expert AI assistant specializing in web development, digital marketing, and technology. Provide helpful, detailed, and practical answers.`

    if (courseContext) {
      prompt += `\n\nCourse Context: The user is currently studying "${courseContext.courseTitle}" and is on module "${courseContext.moduleTitle}". Please provide answers relevant to this course content when applicable.`
    }

    prompt += `\n\nUser question: ${message}`

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [{ text: prompt }],
            },
          ],
          generationConfig: {
            temperature: 0.7,
            topK: 40,
            topP: 0.95,
            maxOutputTokens: 1024,
          },
        }),
      },
    )

    if (!response.ok) {
      throw new Error(`Gemini API error: ${response.status}`)
    }

    const data = await response.json()
    const aiResponse = data.candidates?.[0]?.content?.parts?.[0]?.text || "I'm sorry, I couldn't generate a response."

    return NextResponse.json({ response: aiResponse })
  } catch (error) {
    console.error("Chat API error:", error)
    const fallbackResponse = generateFallbackResponse("")
    return NextResponse.json({ response: fallbackResponse })
  }
}

function generateFallbackResponse(message: string, courseContext?: any): string {
  const input = message.toLowerCase()

  if (input.includes("react") || input.includes("component")) {
    return `Great question about React! Here's how to create a React component:

\`\`\`jsx
import React from 'react';

function MyComponent({ title, children }) {
  return (
    <div className="my-component">
      <h2>{title}</h2>
      {children}
    </div>
  );
}

export default MyComponent;
\`\`\`

Key points:
• Use functional components with hooks (modern approach)
• Props are passed as parameters
• Always return JSX
• Use PascalCase for component names

Would you like me to explain any specific part of React development?`
  }

  if (input.includes("google ads") || input.includes("advertising")) {
    return `Excellent! Let me help you with Google Ads strategy:

**Google Ads Campaign Setup:**

1. **Campaign Types:**
   • Search Ads (text ads on Google search)
   • Display Ads (banner ads on websites)
   • YouTube Ads (video advertising)
   • Shopping Ads (product listings)

2. **Key Steps:**
   • Define your goals (sales, leads, traffic)
   • Research keywords using Keyword Planner
   • Create compelling ad copy
   • Set up conversion tracking
   • Optimize landing pages

3. **Best Practices:**
   • Start with exact match keywords
   • Use negative keywords to avoid irrelevant clicks
   • A/B test ad variations
   • Monitor Quality Score

Would you like me to dive deeper into any specific aspect of Google Ads?`
  }

  if (input.includes("next.js") || input.includes("nextjs")) {
    return `Next.js is a powerful React framework! Here are the key differences from plain React:

**Next.js advantages:**
• Server-side rendering (SSR) and static generation (SSG)
• File-based routing system
• Built-in API routes
• Automatic code splitting
• Image optimization
• Built-in CSS support

**When to use Next.js:**
• SEO is important
• You need server-side functionality
• Building production applications
• Want better performance out of the box

Would you like me to show you how to set up a Next.js project?`
  }

  // Default response
  return `I understand you're asking about "${message}". As your AI assistant, I specialize in:

🚀 **Web Development:**
• React, Next.js, TypeScript
• HTML, CSS, JavaScript
• Node.js, Python
• Database design and optimization

🎯 **Digital Marketing:**
• Google Ads (Search, Display, YouTube)
• Facebook & Instagram Ads
• Pinterest and Snapchat Advertising
• SEO and content strategy

🎨 **Design & UX:**
• UI/UX best practices
• Responsive design
• Performance optimization
• Accessibility guidelines

Could you please be more specific about what you'd like to learn? I'm here to provide detailed, practical guidance!`
}
