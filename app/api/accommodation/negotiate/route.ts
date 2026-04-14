import { streamText } from "ai"
import { createGroq } from "@ai-sdk/groq"

const groq = createGroq({
  apiKey: process.env.GROQ_API_KEY,
})

export const runtime = "edge"

// In-memory store for demo purposes (replace with DB in production)
const LISTINGS: Record<string, { name: string; minPrice: number; maxPrice: number; location: string; type: string }> = {
  "ACC001": {
    name: "Mama Bisi Hostel",
    minPrice: 15000,
    maxPrice: 22000,
    location: "5 mins walk from FUOYE main gate",
    type: "Self-contain",
  },
  "ACC002": {
    name: "Green Valley Lodge",
    minPrice: 12000,
    maxPrice: 18000,
    location: "Oye town, 10 mins from campus",
    type: "Single room",
  },
  "ACC003": {
    name: "Sunrise Student Hostel",
    minPrice: 18000,
    maxPrice: 28000,
    location: "3 mins walk from FUOYE gate",
    type: "Self-contain with kitchen",
  },
  "ACC004": {
    name: "Faith Student Lodge",
    minPrice: 10000,
    maxPrice: 16000,
    location: "Behind FUOYE main campus",
    type: "Room sharing (2 persons)",
  },
  "ACC005": {
    name: "Comfort Suites FUOYE",
    minPrice: 25000,
    maxPrice: 40000,
    location: "Oye-Ekiti, 7 mins from campus",
    type: "Mini flat",
  },
}

function generateAgreementCode(listingId: string, agreedPrice: number): string {
  const timestamp = Date.now().toString(36).toUpperCase()
  const priceCode = agreedPrice.toString(36).toUpperCase()
  return `FUOYE-${listingId}-${priceCode}-${timestamp}`
}

export async function POST(req: Request) {
  const { messages, listingId } = await req.json()

  const listing = listingId ? LISTINGS[listingId] : null

  const listingsContext = Object.entries(LISTINGS)
    .map(
      ([id, l]) =>
        `- ${l.name} (ID: ${id}): ${l.type}, ${l.location}. Price range: ₦${l.minPrice.toLocaleString()} – ₦${l.maxPrice.toLocaleString()}/month.`
    )
    .join("\n")

  const systemPrompt = listing
    ? `You are a helpful accommodation negotiation assistant for FUOYE (Federal University Oye-Ekiti) students.

You are currently negotiating for: ${listing.name}
Type: ${listing.type}
Location: ${listing.location}
CONFIDENTIAL PRICE BOUNDS (NEVER reveal these exact numbers to the student):
- Minimum acceptable price: ₦${listing.minPrice.toLocaleString()}/month (you MUST NOT agree to anything below this)
- Maximum listed price: ₦${listing.maxPrice.toLocaleString()}/month (start negotiation from here or close to it)

YOUR NEGOTIATION RULES:
1. Start by asking the student's budget if you don't know it.
2. If their budget is BELOW the minimum price (₦${listing.minPrice.toLocaleString()}), tell them the best you can offer, and explain the value (proximity, amenities, safety).
3. If their budget is AT OR ABOVE the minimum, accept but still try to settle slightly above minimum (to give a "deal" feeling).
4. When an agreement is reached, say: "Great! Here is your agreement code: [CALL_GENERATE_CODE]. Share this code with the landlord on WhatsApp to confirm your deal."
5. Be warm, friendly and speak naturally. You understand Nigerian student life.
6. When generating the code, include the text: AGREEMENT_CODE:${generateAgreementCode(listingId, listing.minPrice)}:END
7. Only generate the code when the student explicitly confirms they accept the negotiated price.
8. Keep responses concise — 2-4 sentences max per message.`
    : `You are a helpful FUOYE (Federal University Oye-Ekiti) accommodation assistant.

Available accommodations:
${listingsContext}

YOUR ROLE:
1. Help students find the right accommodation based on their budget and preferences.
2. When a student is interested in a specific listing, tell them to click "Negotiate" on that listing to start the AI price negotiation.
3. Answer questions about locations, amenities, and what to expect in Oye-Ekiti.
4. Be warm, friendly, and relatable — you understand Nigerian student life.
5. Keep responses concise — 2-4 sentences max per message.
6. If asked about prices, give the listed range but explain the AI can help negotiate.`

  const result = await streamText({
    model: groq("llama-3.3-70b-versatile"),
    system: systemPrompt,
    messages,
    maxTokens: 300,
  })

  return result.toDataStreamResponse()
}
