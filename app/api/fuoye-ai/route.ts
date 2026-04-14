import { createGroq } from "@ai-sdk/groq"
import { streamText } from "ai"
import { createClient } from "@/lib/supabase/server"

const groq = createGroq({ apiKey: process.env.GROQ_API_KEY })

export async function POST(req: Request) {
  const { messages } = await req.json()

  const supabase = await createClient()
  const { data: promptRow } = await supabase
    .from("ai_prompts")
    .select("prompt")
    .eq("name", "fuoye_general_ai")
    .single()

  const systemPrompt = promptRow?.prompt ?? "You are TobixAI, a helpful campus guide for FUOYE students, powered by Tobix Tech."

  const result = streamText({
    model: groq("llama-3.3-70b-versatile"),
    system: systemPrompt,
    messages,
    maxTokens: 800,
  })

  return result.toDataStreamResponse()
}
