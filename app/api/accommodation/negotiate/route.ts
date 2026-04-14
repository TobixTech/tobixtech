import { createGroq } from "@ai-sdk/groq"
import { streamText } from "ai"
import { createClient } from "@/lib/supabase/server"

const groq = createGroq({ apiKey: process.env.GROQ_API_KEY })

export async function POST(req: Request) {
  const { messages, accommodationId } = await req.json()

  const supabase = await createClient()
  const [{ data: listing }, { data: promptRow }] = await Promise.all([
    supabase.from("accommodations").select("*").eq("id", accommodationId).single(),
    supabase.from("ai_prompts").select("prompt").eq("name", "accommodation_ai").single(),
  ])

  const basePrompt =
    promptRow?.prompt ??
    "You are TobixAI, an accommodation negotiation assistant for FUOYE students, powered by Tobix Tech."

  const listingContext = listing
    ? `\n\n--- SELECTED LISTING ---\nName: ${listing.name}\nLocation: ${listing.location}\nType: ${listing.type}\nPrice Range: ₦${listing.min_price.toLocaleString()} – ₦${listing.max_price.toLocaleString()}\nMinimum Price (NEVER go below this): ₦${listing.min_price.toLocaleString()}\nRooms Available: ${listing.rooms_available}\nAmenities: ${listing.amenities?.join(", ") ?? "N/A"}\nDescription: ${listing.description ?? "N/A"}\nLandlord WhatsApp: ${listing.landlord_whatsapp ?? "To be provided after agreement"}\n--- END LISTING ---`
    : ""

  const result = streamText({
    model: groq("llama-3.3-70b-versatile"),
    system: basePrompt + listingContext,
    messages,
    maxTokens: 600,
  })

  return result.toDataStreamResponse()
}
