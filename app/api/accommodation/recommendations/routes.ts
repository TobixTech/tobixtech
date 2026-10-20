import { generateText, type LanguageModel } from "ai"
import { NextRequest, NextResponse } from "next/server"
import { checkRateLimit, createAIModel } from "@/lib/ai-utils"
import { createServiceClient } from "@/lib/supabase/service"

export const maxDuration = 30

const MAX_BUDGET = 100_000_000

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

export async function POST(request: NextRequest) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 })
  }

  if (!isRecord(body) || !isRecord(body.preferences)) {
    return NextResponse.json({ error: "Accommodation preferences are required." }, { status: 400 })
  }

  const sessionId = body.sessionId
  const preferences = body.preferences
  if (typeof sessionId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(sessionId)) {
    return NextResponse.json({ error: "A valid session is required. Refresh the page and try again." }, { status: 400 })
  }

  const budgetMin = preferences.budgetMin
  const budgetMax = preferences.budgetMax
  if (
    (budgetMin !== undefined && (typeof budgetMin !== "number" || !Number.isFinite(budgetMin) || budgetMin < 0 || budgetMin > MAX_BUDGET)) ||
    (budgetMax !== undefined && (typeof budgetMax !== "number" || !Number.isFinite(budgetMax) || budgetMax < 0 || budgetMax > MAX_BUDGET)) ||
    (typeof budgetMin === "number" && typeof budgetMax === "number" && budgetMin > budgetMax)
  ) {
    return NextResponse.json({ error: "Enter a valid budget range before requesting suggestions." }, { status: 400 })
  }

  const roomType = typeof preferences.roomType === "string" ? preferences.roomType.trim().slice(0, 80) : ""
  const area = typeof preferences.area === "string" ? preferences.area.trim().slice(0, 100) : ""
  const campus = preferences.campus === "ikole" ? "ikole" : preferences.campus === "oye" ? "oye" : ""
  const profile = isRecord(body.profile) ? body.profile : {}
  const faculty = typeof profile.faculty === "string" ? profile.faculty.trim().slice(0, 120) : ""
  const level = typeof profile.level === "string" ? profile.level.trim().slice(0, 40) : ""
  const amenities = Array.isArray(preferences.amenities)
    ? preferences.amenities.filter((item): item is string => typeof item === "string").slice(0, 12).map(item => item.slice(0, 80))
    : []

  const rateLimit = await checkRateLimit(sessionId, "accommodation_recommendations")
  if (!rateLimit.allowed) {
    return NextResponse.json({ error: "You have reached today's TobixAI suggestion limit. You can still browse and compare every listing." }, { status: 429 })
  }

  const db = createServiceClient()
  const { data: listings, error: listingsError } = await db
    .from("accommodations")
    .select("id, name, location, type, min_price, max_price, rooms_available, amenities, description, campus, area, distance_from_campus, is_verified")
    .eq("is_available", true)
    .gt("rooms_available", 0)
    .limit(80)

  if (listingsError) {
    console.error("[accommodation/recommendations] listing lookup failed", listingsError.message)
    return NextResponse.json({ error: "We could not load current accommodation listings. Please try again." }, { status: 500 })
  }
  if (!listings?.length) return NextResponse.json({ recommendations: [] })

  const candidateListings = listings.map(listing => ({
    id: listing.id,
    name: listing.name,
    location: listing.location,
    type: listing.type,
    price_range_per_year_ngn: [listing.min_price, listing.max_price],
    rooms_available: listing.rooms_available,
    amenities: listing.amenities ?? [],
    description: listing.description ?? "",
    campus: listing.campus ?? "oye",
    area: listing.area ?? "",
    distance_from_campus: listing.distance_from_campus ?? "",
    verified: listing.is_verified === true,
  }))

  const prompt = `Choose up to 3 suitable listings from this JSON data. Rank them using only the user's stated preferences and listing facts. Never invent facts, prices, amenities, safety claims, or availability. Prefer reasonable budget fit, then room type, area/campus, and requested amenities. If nothing is a reasonable fit, return an empty recommendations array.
Return ONLY valid JSON in exactly this shape: {"recommendations":[{"id":"listing id from input","reason":"one concise sentence grounded in the input"}]}.
The student's faculty and level are optional background context only. Do not use them to make unsupported assumptions or rank a listing unless the listing data directly supports that connection. Do not mention profile details in a recommendation reason.

User preferences:
${JSON.stringify({ budgetMin, budgetMax, roomType, area, campus, amenities })}

Optional student context:
${JSON.stringify({ faculty, level })}

Available listings:
${JSON.stringify(candidateListings)}`

  try {
    let result
    try {
      result = await generateText({
        model: createAIModel().model as LanguageModel,
        system: "You are TobixAI, a careful accommodation discovery assistant for FUOYE students. Recommendations are optional guidance, not guarantees.",
        prompt,
        maxOutputTokens: 450,
        temperature: 0.2,
      })
    } catch (primaryError) {
      console.error("[accommodation/recommendations] primary model failed; retrying fallback", primaryError)
      result = await generateText({
        model: createAIModel(true).model as LanguageModel,
        system: "You are TobixAI, a careful accommodation discovery assistant for FUOYE students. Recommendations are optional guidance, not guarantees.",
        prompt,
        maxOutputTokens: 450,
        temperature: 0.2,
      })
    }

    const responseText = result.text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "")
    const parsed: unknown = JSON.parse(responseText)
    if (!isRecord(parsed) || !Array.isArray(parsed.recommendations)) {
      throw new Error("The model returned an unexpected recommendation format.")
    }

    const validIds = new Set(candidateListings.map(listing => String(listing.id)))
    const seenIds = new Set<string>()
    const recommendations = parsed.recommendations.flatMap(item => {
      if (!isRecord(item) || typeof item.id !== "string" || typeof item.reason !== "string") return []
      const id = item.id
      if (!validIds.has(id) || seenIds.has(id)) return []
      seenIds.add(id)
      return [{ id, reason: item.reason.trim().slice(0, 240) }]
    }).slice(0, 3)

    return NextResponse.json({ recommendations })
  } catch (error) {
    console.error("[accommodation/recommendations] generation failed", error)
    return NextResponse.json({ error: "TobixAI could not prepare suggestions right now. Browse the listings or try again shortly." }, { status: 503 })
  }
}
