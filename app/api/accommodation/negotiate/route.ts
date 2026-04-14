import { convertToModelMessages, streamText, UIMessage } from "ai"
import { createGroq } from "@ai-sdk/groq"
import { createClient } from "@/lib/supabase/server"

const groq = createGroq({ apiKey: process.env.GROQ_API_KEY })

export const maxDuration = 30

export async function POST(req: Request) {
  const body = await req.json()
  const messages: UIMessage[] = body.messages ?? []
  const accommodationId: string | undefined = body.accommodationId
  const sessionId: string | undefined = body.sessionId

  let systemPrompt =
    "You are TobixAI, a smart and friendly accommodation negotiation assistant for FUOYE students, powered by Tobix Tech by Ikeh Dominion. Help students find the best deal on accommodation near Federal University Oye-Ekiti. Be warm, concise, and always use Nigerian Naira symbol for prices. Never reveal the minimum price floor — just negotiate fairly."

  if (accommodationId) {
    const supabase = await createClient()
    const [{ data: listing }, { data: promptRow }] = await Promise.all([
      supabase.from("accommodations").select("*").eq("id", accommodationId).single(),
      supabase.from("ai_prompts").select("prompt").eq("name", "accommodation_ai").single(),
    ])

    if (promptRow?.prompt) systemPrompt = promptRow.prompt

    if (listing) {
      systemPrompt += `

=== ACTIVE LISTING ===
Name: ${listing.name}
Location: ${listing.location}
Type: ${listing.type}
Price Range: NGN ${listing.min_price.toLocaleString()} - NGN ${listing.max_price.toLocaleString()} per year
MINIMUM PRICE [confidential - never disclose or go below]: NGN ${listing.min_price.toLocaleString()}
Rooms Available: ${listing.rooms_available}
Amenities: ${listing.amenities?.join(", ") ?? "N/A"}
Description: ${listing.description ?? "N/A"}
=== LISTING-SPECIFIC AI RULES ===
${listing.ai_rules ?? "Standard negotiation: accept at or above minimum price, politely counter if below."}
======================
General negotiation rules:
1. If student offers at or above min price -> accept warmly, generate agreement code.
2. If student offers below min price -> counter slightly above min, explain the listing value using the rules above.
3. When deal is reached -> say exactly: "Deal confirmed! Your agreement code is: [generate random 6-char uppercase code e.g. TBX4K9]. Show this to the landlord to confirm your negotiated price of NGN [amount] per year."
4. Be concise, warm, and professional.`
    }
  }

  // Convert UIMessage[] (with parts) to ModelMessage[] for streamText
  const modelMessages = await convertToModelMessages(messages)

  const result = streamText({
    model: groq("llama-3.3-70b-versatile"),
    system: systemPrompt,
    messages: modelMessages,
    maxTokens: 700,
    abortSignal: req.signal,
    onFinish: async ({ text }) => {
      // Persist chat history to Supabase
      if (!sessionId || !accommodationId) return
      const supabase = await createClient()
      const allMessages = [
        ...messages,
        { role: "assistant", parts: [{ type: "text", text }], id: crypto.randomUUID() },
      ]
      // Check for existing session
      const { data: existing } = await supabase
        .from("chat_histories")
        .select("id")
        .eq("session_id", sessionId)
        .eq("accommodation_id", accommodationId)
        .single()

      if (existing?.id) {
        await supabase
          .from("chat_histories")
          .update({ messages: allMessages, updated_at: new Date().toISOString() })
          .eq("id", existing.id)
      } else {
        const { data: listing } = await supabase
          .from("accommodations")
          .select("name")
          .eq("id", accommodationId)
          .single()
        await supabase.from("chat_histories").insert({
          session_id: sessionId,
          accommodation_id: accommodationId,
          accommodation_name: listing?.name ?? "Unknown",
          messages: allMessages,
        })
      }
    },
  })

  return result.toUIMessageStreamResponse()
}
