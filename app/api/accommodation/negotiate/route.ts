import { createGroq } from "@ai-sdk/groq"
import { streamText } from "ai"

const groq = createGroq({
  apiKey: process.env.GROQ_API_KEY,
})

export async function POST(req: Request) {
  const { messages, systemPrompt } = await req.json()

  const formattedMessages = messages.map((m: { role: string; text: string }) => ({
    role: m.role === "ai" ? "assistant" : "user",
    content: m.text,
  }))

  const result = streamText({
    model: groq("llama-3.3-70b-versatile"),
    system: systemPrompt,
    messages: formattedMessages,
    maxTokens: 512,
    temperature: 0.7,
  })

  return result.toTextStreamResponse()
}
