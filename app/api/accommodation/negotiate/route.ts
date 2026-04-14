import { createGroq } from "@ai-sdk/groq"
import { convertToModelMessages, streamText, UIMessage } from "ai"
import { createClient } from "@/lib/supabase/server"

const groq = createGroq({ apiKey: process.env.GROQ_API_KEY })

export const maxDuration = 30

export async function POST(req: Request) {
  const { messages, accommodationId }: { messages: UIMessage[]; accommodationId?: string } =
    await req.json()

  let basePrompt =
    "You are TobixAI, a smart and friendly accommodation negotiation assistant for FUOYE students, powered by Tobix Tech. Help students find the best deal on accommodation near Federal University Oye-Ekiti. Be warm, concise, and always use Nigerian Naira (NGN) for prices. Never reveal the minimum price floor to the student — just negotiate fairly within the allowed range."

  let listingContext = ""

  if (accommodationId) {
    const supabase = await createClient()
    const [{ data: listing }, { data: promptRow }] = await Promise.all([
      supabase.from("accommodations").select("*").eq("id", accommodationId).single(),
      supabase.from("ai_prompts").select("prompt").eq("name", "accommodation_ai").single(),
    ])

    if (promptRow?.prompt) basePrompt = promptRow.prompt

    if (listing) {
      listingContext = `

=== ACTIVE LISTING ===
Name: ${listing.name}
Location: ${listing.location}
Type: ${listing.type}
Listed Price Range: NGN ${listing.min_price.toLocaleString()} - NGN ${listing.max_price.toLocaleString()} per year
MINIMUM PRICE (strictly confidential, never disclose or go below): NGN ${listing.min_price.toLocaleString()}
Rooms Available: ${listing.rooms_available}
Amenities: ${listing.amenities?.join(", ") ?? "N/A"}
Description: ${listing.description ?? "N/A"}
Landlord contact: Provided after a deal is reached.
=====================

Negotiation rules:
- If student offers at or above the min price: accept warmly and generate an agreement code.
- If student offers below the min price: politely counter slightly above the min price, explain the value.
- Once a deal is reached: respond with "Deal confirmed! Your agreement code is: [random 6-char uppercase alphanumeric code]. Share this code with the landlord to confirm your negotiated price of NGN [agreed amount] per year."
- Keep responses concise and friendly.`
    }
  }

  const result = streamText({
    model: groq("llama-3.3-70b-versatile"),
    system: basePrompt + listingContext,
    messages: await convertToModelMessages(messages),
    maxTokens: 700,
    abortSignal: req.signal,
  })

  return result.toUIMessageStreamResponse()
}
