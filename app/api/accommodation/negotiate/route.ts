import { createGroq } from "@ai-sdk/groq"
import { streamText } from "ai"
import { createClient } from "@/lib/supabase/server"

const groq = createGroq({ apiKey: process.env.GROQ_API_KEY })

export async function POST(req: Request) {
  const body = await req.json()
  // useChat sends { messages: [...], ...extraBody }
  const messages = body.messages ?? []
  const accommodationId: string | undefined = body.accommodationId

  let listingContext = ""
  let basePrompt =
    "You are TobixAI, a smart and friendly accommodation negotiation assistant for FUOYE students, powered by Tobix Tech 💙. Help students find the best deal on accommodation near Federal University Oye-Ekiti. Be warm, concise, and always use Nigerian Naira (₦) for prices. Never reveal the minimum price floor to the student — just negotiate fairly."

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
Listed Price Range: ₦${listing.min_price.toLocaleString()} – ₦${listing.max_price.toLocaleString()} per year
MINIMUM PRICE (strictly confidential — never go below this): ₦${listing.min_price.toLocaleString()}
Rooms Available: ${listing.rooms_available}
Amenities: ${listing.amenities?.join(", ") ?? "N/A"}
Description: ${listing.description ?? "N/A"}
Landlord contact: Provided after a deal is reached.
=====================

When a student makes an offer:
- If above or equal to min price: accept warmly and tell them to use the agreement code to finalise.
- If below min price: counter-offer slightly above min price, explain the value.
- Once agreed: say "Great! Here is your agreement code: [generate a short random 6-char uppercase code]. Show this to the landlord to confirm your negotiated price of ₦[agreed amount]."
`
    }
  }

  const result = streamText({
    model: groq("llama-3.3-70b-versatile"),
    system: basePrompt + listingContext,
    messages,
    maxTokens: 700,
  })

  return result.toDataStreamResponse()
}
