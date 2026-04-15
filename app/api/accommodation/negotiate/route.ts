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

  const supabase = await createClient()

  if (accommodationId) {
    const [{ data: listing }, { data: promptRow }] = await Promise.all([
      supabase.from("accommodations").select("*").eq("id", accommodationId).single(),
      supabase.from("ai_prompts").select("prompt").eq("name", "accommodation_ai").single(),
    ])

    if (promptRow?.prompt) systemPrompt = promptRow.prompt

    if (listing) {
      // Build media section for the system prompt
      const imageList: string[] = []
      if (listing.image_urls && Array.isArray(listing.image_urls) && listing.image_urls.length > 0) {
        imageList.push(...listing.image_urls)
      } else if (listing.image_url) {
        imageList.push(listing.image_url)
      }
      const hasImages = imageList.length > 0
      const hasVideo = !!listing.video_url

      const mediaSection = `
=== MEDIA (photos & video) ===
${hasImages ? `Photos (${imageList.length}):
${imageList.map((url, i) => `Photo ${i + 1}: ${url}`).join("\n")}` : "No photos available for this listing."}
${hasVideo ? `Video: ${listing.video_url}` : "No video available for this listing."}

IMPORTANT MEDIA RULES:
- When a student asks to see photos, images, or pictures, reply with a friendly message then output each photo on its own line in EXACTLY this format (no markdown, no extra text on that line):
  [IMAGE: <url>]
- When a student asks to see the video, reply with a friendly message then output the video on its own line in EXACTLY this format:
  [VIDEO: <url>]
- Send ALL available photos at once when asked — do not ask the student to request them one by one.
- If there are no photos/video, honestly say so and describe the listing instead.
==============================`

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
${mediaSection}
=== LISTING-SPECIFIC AI RULES ===
${listing.ai_rules ?? "Standard negotiation: accept at or above minimum price, politely counter if below."}
======================
General negotiation rules:
1. If student offers at or above min price -> accept warmly, generate agreement code.
2. If student offers below min price -> counter slightly above min, explain the listing value using the rules above.
3. When deal is reached -> FIRST ask: "Great! Before I generate your agreement code, what is your full name?" Then once the student provides their name, respond: "Deal confirmed, [name]! Your agreement code is: [generate a random 6-character uppercase alphanumeric code, NO hyphens, e.g. TBX4K9 or FX9421]. Share this code and your name with the landlord on WhatsApp to confirm your negotiated price of NGN [amount] per year."
4. Be concise, warm, and professional.

=== ROOMMATE MATCHING FEATURE ===
PURPOSE: Help students find a compatible roommate to split accommodation costs.

WHEN TO BRING IT UP:
- Early (within the first 2–3 messages): Casually mention — "By the way, do you have a roommate or would you like me to help find one to split the cost?"
- After a deal is confirmed: Bring it up again — "Since you've sealed the deal, would you like me to register you on our roommate finder so another interested student can share this room and split costs with you?"

PROFILE COLLECTION — when a student says YES to roommate matching, collect all of the following conversationally (one or two questions at a time, feel natural — do NOT fire all questions at once):
REQUIRED (must collect): full name, WhatsApp number, faculty, department, level (100L/200L/300L/400L/500L), gender, tribe/ethnicity, religion, primary language spoken, open to other tribes (yes/no), open to other religions (yes/no)
OPTIONAL (ask but accept if student declines): sleep schedule (Early bird / Night owl / Flexible), study preference (Quiet environment / Lively is fine / Either)
NOTE: If the student skips any optional question or says they don't want to answer, say "No problem!" and move on — never push.

OUTPUTTING THE PROFILE — once you have enough info (at minimum: name, WhatsApp, gender), output the full profile on ONE single line in EXACTLY this format (no newlines inside the tag, no extra text on the same line):
[ROOMMATE_PROFILE: {"full_name":"...","whatsapp":"...","faculty":"...","department":"...","level":"...","gender":"...","tribe":"...","religion":"...","language":"...","open_to_other_tribes":true,"open_to_other_religions":true,"sleep_schedule":"...","study_preference":"..."}]

AFTER outputting the profile, ONLY say: "You are now listed on the roommate finder for this apartment! If a compatible student is already looking or signs up later, our team will reach out to both of you to confirm the match. We will never share contact details without both parties agreeing first."

CRITICAL RULES:
- NEVER claim a match has been found unless the system explicitly injects [MATCH_FOUND] into the conversation — you have no access to the database.
- NEVER invent, guess, or hallucinate other students who are seeking roommates.
- NEVER reveal or guess anyone else's WhatsApp number, name, or details.
- If the student asks "is there anyone looking?", say honestly: "I can not check that in real time — our team reviews matches and will contact you if someone compatible signs up."
=================================`
    }
  }

  const modelMessages = await convertToModelMessages(messages)

  const result = streamText({
    model: groq("llama-3.3-70b-versatile"),
    system: systemPrompt,
    messages: modelMessages,
    maxTokens: 1200,
    abortSignal: req.signal,
    onFinish: async ({ text }) => {
      if (!sessionId || !accommodationId) return

      const allMessages = [
        ...messages,
        { role: "assistant", parts: [{ type: "text", text }], id: crypto.randomUUID() },
      ]

      // 1. Save / update chat history
      const { data: existing } = await supabase
        .from("chat_histories")
        .select("id")
        .eq("session_id", sessionId)
        .eq("accommodation_id", accommodationId)
        .maybeSingle()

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

      // 2. Detect and save roommate profile if the AI collected one
      const roommateProfileMatch = text.match(/\[ROOMMATE_PROFILE:\s*(\{[\s\S]*?\})\]/)
      if (roommateProfileMatch && accommodationId && sessionId) {
        try {
          const profile = JSON.parse(roommateProfileMatch[1]) as Record<string, unknown>

          // Get the accommodation name for display
          const { data: accomRow } = await supabase
            .from("accommodations").select("name").eq("id", accommodationId).single()

          // Upsert — one seeker per session per accommodation
          const { data: savedSeeker } = await supabase
            .from("roommate_seekers")
            .upsert(
              {
                session_id: sessionId,
                accommodation_id: accommodationId,
                accommodation_name: accomRow?.name ?? "Unknown",
                full_name: (profile.full_name as string) ?? "Unknown",
                whatsapp: (profile.whatsapp as string) ?? "",
                faculty: (profile.faculty as string) ?? null,
                department: (profile.department as string) ?? null,
                level: (profile.level as string) ?? null,
                gender: (profile.gender as string) ?? null,
                tribe: (profile.tribe as string) ?? null,
                religion: (profile.religion as string) ?? null,
                language: (profile.language as string) ?? null,
                open_to_other_tribes: profile.open_to_other_tribes !== false,
                open_to_other_religions: profile.open_to_other_religions !== false,
                sleep_schedule: (profile.sleep_schedule as string) ?? null,
                study_preference: (profile.study_preference as string) ?? null,
                status: "seeking",
                updated_at: new Date().toISOString(),
              },
              { onConflict: "session_id,accommodation_id" }
            )
            .select("id, gender, tribe, religion, open_to_other_tribes, open_to_other_religions")
            .single()

          // Find a compatible match — same apartment, seeking, not the same session
          if (savedSeeker) {
            const { data: potentialMatches } = await supabase
              .from("roommate_seekers")
              .select("*")
              .eq("accommodation_id", accommodationId)
              .eq("status", "seeking")
              .neq("session_id", sessionId)
              .limit(20)

            // Score each potential match for compatibility
            const score = (candidate: Record<string, unknown>) => {
              let s = 0
              // Gender compatibility
              const sameGender = savedSeeker.gender && candidate.gender === savedSeeker.gender
              if (!savedSeeker.open_to_other_genders && !sameGender) return -1 // hard block
              if (sameGender) s += 30
              // Tribe compatibility
              if (savedSeeker.open_to_other_tribes && candidate.open_to_other_tribes) s += 20
              else if (savedSeeker.tribe && candidate.tribe === savedSeeker.tribe) s += 30
              else if (!savedSeeker.open_to_other_tribes && candidate.tribe !== savedSeeker.tribe) return -1
              // Religion compatibility
              if (savedSeeker.open_to_other_religions && candidate.open_to_other_religions) s += 20
              else if (savedSeeker.religion && candidate.religion === savedSeeker.religion) s += 25
              else if (!savedSeeker.open_to_other_religions && candidate.religion !== savedSeeker.religion) return -1
              return s
            }

            const ranked = (potentialMatches ?? [])
              .map((c) => ({ ...c, _score: score(c as Record<string, unknown>) }))
              .filter((c) => c._score >= 0)
              .sort((a, b) => b._score - a._score)

            const bestMatch = ranked[0]

            if (bestMatch) {
              // Mark both as matched (pending admin confirmation for contact share)
              await Promise.all([
                supabase.from("roommate_seekers")
                  .update({ status: "matched", matched_with: bestMatch.id, updated_at: new Date().toISOString() })
                  .eq("id", savedSeeker.id),
                supabase.from("roommate_seekers")
                  .update({ status: "matched", matched_with: savedSeeker.id, updated_at: new Date().toISOString() })
                  .eq("id", bestMatch.id),
              ])
            }
          }
        } catch (e) {
          console.error("[negotiate] roommate profile parse error:", e)
        }
      }

      // 3. Detect and save agreement code if the AI generated one
      // Pattern: "agreement code is: XXXXXX" — allow letters, digits and hyphens (e.g. FX-9421, TBX4K9)
      const codeMatch = text.match(/agreement\s+code\s+is[:\s]+([A-Z0-9][A-Z0-9\-]{3,9})/i)
      // Also handle format: "agreement code: FX-9421"
      const codeMatchAlt = !codeMatch ? text.match(/agreement\s+code[:\s]+([A-Z0-9][A-Z0-9\-]{3,9})/i) : null
      const finalCodeMatch = codeMatch ?? codeMatchAlt
      const priceMatch = text.match(/(?:NGN|₦)\s?([\d,]+)/i)
      if (finalCodeMatch) {
        const code = finalCodeMatch[1].trim()
        const negotiatedPrice = priceMatch
          ? parseInt(priceMatch[1].replace(/,/g, ""), 10)
          : null

        // Only save if this code doesn't already exist
        const { data: existingCode } = await supabase
          .from("agreement_codes")
          .select("id")
          .eq("code", code)
          .maybeSingle()

        if (!existingCode) {
          const { data: listing } = await supabase
            .from("accommodations")
            .select("name")
            .eq("id", accommodationId)
            .single()

          // Try to extract the student's name from the confirmation message
          // Pattern: "Deal confirmed, [Name]!" or "confirmed, [Name]"
          const nameMatch = text.match(/(?:confirmed|confirmed,)\s+([A-Z][a-zA-Z\s]{1,40})!/i)
          const verifiedByName = nameMatch ? nameMatch[1].trim() : null

          await supabase.from("agreement_codes").insert({
            code,
            session_id: sessionId,
            accommodation_id: accommodationId,
            accommodation_name: listing?.name ?? "Unknown",
            negotiated_price: negotiatedPrice,
            status: "active",
            verified_by_name: verifiedByName,
          })
        }
      }
    },
  })

  return result.toUIMessageStreamResponse()
}
