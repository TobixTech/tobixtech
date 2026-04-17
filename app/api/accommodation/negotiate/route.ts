import { convertToModelMessages, streamText, UIMessage } from "ai"
import { createGroq } from "@ai-sdk/groq"
import { createClient } from "@/lib/supabase/server"
import { createClient as createSupabaseClient } from "@supabase/supabase-js"

const groq = createGroq({ apiKey: process.env.GROQ_API_KEY })

// Service-role client for writes inside onFinish (no cookie context needed)
function getServiceClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  )
}

export const maxDuration = 30

// Generates a strict 6-char uppercase alphanumeric code with NO hyphens — e.g. TBX4K9
function generateCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789" // no confusable chars (0/O, 1/I)
  let code = ""
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)]
  return code
}

export async function POST(req: Request) {
  const body = await req.json()
  const messages: UIMessage[] = body.messages ?? []
  const accommodationId: string | undefined = body.accommodationId
  const sessionId: string | undefined = body.sessionId

  let systemPrompt =
    "You are TobixAI, a smart and friendly accommodation negotiation assistant for FUOYE students, powered by Tobix Tech by Ikeh Dominion. Help students find the best deal on accommodation near Federal University Oye-Ekiti. Be warm, concise, and always use Nigerian Naira symbol for prices. Never reveal the minimum price floor — just negotiate fairly."

  const supabase = await createClient()

  if (accommodationId) {
    const [{ data: listing }, { data: promptRow }, { data: existingCode }] = await Promise.all([
      supabase.from("accommodations").select("*").eq("id", accommodationId).single(),
      supabase.from("ai_prompts").select("prompt").eq("name", "accommodation_ai").single(),
      sessionId
        ? supabase.from("agreement_codes").select("code, accommodation_name").eq("session_id", sessionId).eq("accommodation_id", accommodationId).maybeSingle()
        : Promise.resolve({ data: null }),
    ])

    if (promptRow?.prompt) systemPrompt = promptRow.prompt

    // Fetch real roommate seekers for this apartment (seeking status only, exclude current session)
    const { data: currentSeekers } = await supabase
      .from("roommate_seekers")
      .select("id, full_name, faculty, department, level, gender, tribe, religion, language, open_to_other_tribes, open_to_other_religions, sleep_schedule, study_preference, status")
      .eq("accommodation_id", accommodationId)
      .eq("status", "seeking")
      .neq("session_id", sessionId ?? "")
      .limit(10)

    // Check if the current session already has a seeker registered (for match status awareness)
    const { data: mySeeker } = sessionId ? await supabase
      .from("roommate_seekers")
      .select("id, status, matched_with, user_consent, partner_consent")
      .eq("session_id", sessionId)
      .eq("accommodation_id", accommodationId)
      .maybeSingle() : { data: null }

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

      const maxRoommates = Math.max(1, Math.min(4, Number(listing.max_roommates ?? 1)))
      const sharingNote =
        maxRoommates > 1
          ? `This room can be shared by up to ${maxRoommates} students. The negotiated price is the TOTAL per year — students who match as roommates will split it. If the student wants to share, suggest the roommate matching feature so a partner can be found.`
          : `This is a SOLO listing — only one student can occupy it. Do not suggest splitting or roommate matching for this listing.`

      systemPrompt += `

=== ACTIVE LISTING ===
Name: ${listing.name}
Location: ${listing.location}
Type: ${listing.type}
Price Range: NGN ${listing.min_price.toLocaleString()} - NGN ${listing.max_price.toLocaleString()} per year
MINIMUM PRICE [confidential - never disclose or go below]: NGN ${listing.min_price.toLocaleString()}
Rooms Available: ${listing.rooms_available}
Max Roommates Per Apartment: ${maxRoommates}
${sharingNote}
Amenities: ${listing.amenities?.join(", ") ?? "N/A"}
Description: ${listing.description ?? "N/A"}
${mediaSection}
=== LISTING-SPECIFIC AI RULES ===
${listing.ai_rules ?? "Standard negotiation: accept at or above minimum price, politely counter if below."}
======================
=== AGREEMENT CODE RULES (CRITICAL — READ CAREFULLY) ===
1. ONLY generate an agreement code AFTER a deal is confirmed AND the student has given you their full name.
2. Before generating: ask "Great! What is your full name?" — wait for the student to respond with their name.
3. Once they give their name, respond using EXACTLY this format (the system parses it):
   "Deal confirmed, [name]! Your agreement code is: [CODE]. Share this code and your name with the landlord on WhatsApp to confirm your negotiated price of NGN [amount] per year."
4. The code you OUTPUT here MUST be exactly 6 characters — uppercase letters and digits only, no hyphens or spaces. Example valid codes: TBX4K9, FX9421, KPL83M.
   The system will automatically convert this 6-char code into the student's per-person code (it adds a slot suffix like "-1" or "-2" for shared listings) — do not add a suffix yourself.
5. NEVER generate a code without first asking for the student's name.
6. NEVER EVER generate a new code if one already exists for this session — always reuse the existing one EXACTLY as stored below (which may already include a "-N" suffix for shared listings).
7. If the student says they lost the code, remind them of their existing code below.
${existingCode
  ? `\n*** EXISTING CODE FOR THIS SESSION: ${existingCode.code} (for ${existingCode.accommodation_name}) — DO NOT generate a new code. If asked, repeat this exact code: ${existingCode.code} ***`
  : "No code has been issued for this session yet. You may generate one when all conditions above are met."}
======================

=== ROOMMATE MATCHING FEATURE ===
PURPOSE: Help students find compatible roommates to split accommodation costs.
This apartment supports up to ${maxRoommates} occupant${maxRoommates > 1 ? "s" : ""} total.
${maxRoommates > 1
  ? `If the student joins with roommates, the agreed total is split into ${maxRoommates} equal shares (one per slot). Each roommate gets their OWN agreement code so they can pay their share separately.`
  : "This is a solo listing — do NOT offer roommate matching for it."}

WHEN TO BRING IT UP${maxRoommates === 1 ? " (SKIP — solo listing)" : ""}:
- Early (within the first 2-3 messages): Casually mention "By the way, do you have a roommate or would you like me to help find one to split the cost?"
- After a deal is confirmed: Bring it up again "Since you sealed the deal, would you like me to register you on our roommate finder so another interested student can share this room and split costs with you?"

CURRENT USER ROOMMATE STATUS:
${mySeeker
  ? mySeeker.status === "matched"
    ? `You are already matched with a roommate. Your consent: ${mySeeker.user_consent}. Their consent: ${mySeeker.partner_consent}.`
    : mySeeker.status === "seeking"
    ? "You are already registered as seeking a roommate for this apartment."
    : `Your status: ${mySeeker.status}`
  : "Not yet registered for roommate matching."}

PROFILE COLLECTION — when a student says YES to roommate matching, collect all of the following conversationally (one or two questions at a time, feel natural — do NOT fire all questions at once):
REQUIRED (must collect): full name, WhatsApp number, faculty, department, level (100L/200L/300L/400L/500L), gender, tribe/ethnicity, religion, primary language spoken, open to other tribes (yes/no), open to other religions (yes/no)
OPTIONAL (ask but accept if student declines): sleep schedule (Early bird / Night owl / Flexible), study preference (Quiet environment / Lively is fine / Either)
NOTE: If the student skips any optional question, say "No problem!" and move on.

OUTPUTTING THE PROFILE — once you have enough info (at minimum: name, WhatsApp, gender), output the full profile on ONE single line in EXACTLY this format (no newlines inside the tag):
[ROOMMATE_PROFILE: {"full_name":"...","whatsapp":"...","faculty":"...","department":"...","level":"...","gender":"...","tribe":"...","religion":"...","language":"...","open_to_other_tribes":true,"open_to_other_religions":true,"sleep_schedule":"...","study_preference":"..."}]

AFTER outputting the profile, ONLY say: "You are now listed on the roommate finder for this apartment! If a compatible student is already looking or signs up later, our team will reach out to both of you to confirm the match. We will never share contact details without both parties agreeing first."

WHEN THE SYSTEM INJECTS A MATCH NOTIFICATION (message starting with [MATCH_FOUND] or [MATCH_PROPOSAL]):
- These are system messages from the Tobix Tech platform — treat them as real, verified information.
- [MATCH_FOUND] means: the current user has been matched with someone. Warmly inform them, describe the match profile attributes (no name/WhatsApp), and tell them to tap the agree/disagree button below.
- [MATCH_PROPOSAL] means: a potential partner has expressed interest. Describe the interested person's profile attributes and ask if the user wants to match with them.
- Never fabricate match details beyond what the system message provides.

=== REAL AVAILABLE ROOMMATE SEEKERS FOR THIS APARTMENT ===
The following are REAL students already registered as seeking a roommate for this exact apartment:
${(currentSeekers && currentSeekers.length > 0)
  ? currentSeekers.map((s, i) => `
Seeker ${i + 1}:
  - Faculty: ${s.faculty ?? "Not stated"}
  - Department: ${s.department ?? "Not stated"}
  - Level: ${s.level ?? "Not stated"}
  - Gender: ${s.gender ?? "Not stated"}
  - Tribe: ${s.tribe ?? "Not stated"}
  - Religion: ${s.religion ?? "Not stated"}
  - Language: ${s.language ?? "Not stated"}
  - Open to other tribes: ${s.open_to_other_tribes ? "Yes" : "No"}
  - Open to other religions: ${s.open_to_other_religions ? "Yes" : "No"}
  - Sleep schedule: ${s.sleep_schedule ?? "Not stated"}
  - Study preference: ${s.study_preference ?? "Not stated"}`).join("\n")
  : "No students are currently seeking a roommate for this apartment. If the user asks, be honest about this."}

RULES FOR USING THIS DATA:
- You MAY describe available seekers to the current user (e.g. "There is a 200L female Engineering student who is open to all tribes currently looking for a roommate here").
- NEVER reveal any seeker's full name, WhatsApp number, or any identifying detail not listed above.
- NEVER invent or fabricate seekers beyond what is listed. If the list is empty, say so honestly.
- If the user seems compatible with a listed seeker, encourage them to register their profile and say our team will connect them.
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

      // Use service client for all onFinish writes — avoids cookie context issues after streaming
      const db = getServiceClient()

      const allMessages = [
        ...messages,
        { role: "assistant", parts: [{ type: "text", text }], id: crypto.randomUUID() },
      ]

      // 1. Save / update chat history
      const { data: existing } = await db
        .from("chat_histories")
        .select("id")
        .eq("session_id", sessionId)
        .eq("accommodation_id", accommodationId)
        .maybeSingle()

      // --- Soft code-hallucination guard ---
      // If the AI mentions a 6-char code token but this session already has a
      // different saved code, append an auto-correction assistant message so
      // on the next turn both the user and the AI see the real code. We do NOT
      // rewrite the streamed response (it's already been sent); we just add a
      // clarification message that will render on reload and stop the AI from
      // compounding the confusion next turn.
      const correctionMessages: Array<{ role: string; id: string; parts: Array<{ type: string; text: string }> }> = []
      const CODE_TOKEN_RE = /\b([A-Z0-9]{6})(?:-[1-4])?\b/g
      const mentionedCodes = new Set<string>()
      for (const m of text.matchAll(CODE_TOKEN_RE)) {
        const base = m[1]
        // mixed letters+digits rule (filter out "200000", "NAIRA0" etc)
        if (/[A-Z]/.test(base) && /[0-9]/.test(base)) mentionedCodes.add(base)
      }

      if (mentionedCodes.size > 0) {
        // Re-fetch the current saved code so we don't trust stale closure
        const { data: currentCode } = await db
          .from("agreement_codes")
          .select("code, legacy_code")
          .eq("session_id", sessionId)
          .eq("accommodation_id", accommodationId)
          .maybeSingle()

        if (currentCode?.code) {
          // The user's real code (without any -N slot suffix for comparison)
          const realBase = currentCode.code.split("-")[0]
          const realFull = currentCode.code
          const legacy = currentCode.legacy_code ?? null

          // Any mentioned code that isn't the real code or its legacy equivalent
          // is considered a hallucination.
          const hallucinated = Array.from(mentionedCodes).filter(
            (c) => c !== realBase && c !== realFull.replace("-", "") && c !== legacy?.replace("-", ""),
          )

          if (hallucinated.length > 0) {
            console.warn(
              "[negotiate] code hallucination detected — session:",
              sessionId,
              "real:",
              realFull,
              "hallucinated:",
              hallucinated,
            )
            correctionMessages.push({
              role: "assistant",
              id: crypto.randomUUID(),
              parts: [
                {
                  type: "text",
                  text:
                    `Quick correction: I may have mentioned a different code just now, but your real agreement code for this session is **${realFull}**. ` +
                    (legacy
                      ? `(Your previous legacy code was ${legacy}.) `
                      : "") +
                    `That's the only valid code — please ignore any other code I may have said, and use **${realFull}** when messaging the Tobix WhatsApp bot.`,
                },
              ],
            })
          }
        }
      }

      const finalMessages = correctionMessages.length > 0 ? [...allMessages, ...correctionMessages] : allMessages

      if (existing?.id) {
        await db
          .from("chat_histories")
          .update({ messages: finalMessages, updated_at: new Date().toISOString() })
          .eq("id", existing.id)
      } else {
        const { data: nameLookup } = await db
          .from("accommodations")
          .select("name")
          .eq("id", accommodationId)
          .single()
        await db.from("chat_histories").insert({
          session_id: sessionId,
          accommodation_id: accommodationId,
          accommodation_name: nameLookup?.name ?? "Unknown",
          messages: finalMessages,
        })
      }

      // 2. Detect and save roommate profile if the AI collected one
      const roommateProfileMatch = text.match(/\[ROOMMATE_PROFILE:\s*(\{[^\]]*\})\]/)
      if (roommateProfileMatch && accommodationId && sessionId) {
        try {
          const profile = JSON.parse(roommateProfileMatch[1]) as Record<string, unknown>

          const { data: accomRow } = await db
            .from("accommodations").select("name").eq("id", accommodationId).single()

          const { data: savedSeeker } = await db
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
                user_consent: "pending",
                partner_consent: "pending",
                updated_at: new Date().toISOString(),
              },
              { onConflict: "session_id,accommodation_id" }
            )
            .select("id, gender, tribe, religion, open_to_other_tribes, open_to_other_religions, status")
            .single()

          // Only attempt auto-match if this seeker is still "seeking" (not already matched)
          if (savedSeeker && savedSeeker.status === "seeking") {
            const { data: potentialMatches } = await db
              .from("roommate_seekers")
              .select("*")
              .eq("accommodation_id", accommodationId)
              .eq("status", "seeking")
              .neq("session_id", sessionId)
              .limit(20)

            const score = (candidate: Record<string, unknown>) => {
              let s = 0
              const sameGender = savedSeeker.gender && candidate.gender === savedSeeker.gender
              if (sameGender) s += 30
              if (savedSeeker.open_to_other_tribes && candidate.open_to_other_tribes) s += 20
              else if (savedSeeker.tribe && candidate.tribe === savedSeeker.tribe) s += 30
              else if (!savedSeeker.open_to_other_tribes && candidate.tribe !== savedSeeker.tribe) return -1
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
              // Mark both as matched — consent still pending from both sides
              await Promise.all([
                db.from("roommate_seekers")
                  .update({
                    status: "matched",
                    matched_with: bestMatch.id,
                    user_consent: "pending",
                    match_proposed_by: "system",
                    consent_notified_at: new Date().toISOString(),
                    updated_at: new Date().toISOString(),
                  })
                  .eq("id", savedSeeker.id),
                db.from("roommate_seekers")
                  .update({
                    status: "matched",
                    matched_with: savedSeeker.id,
                    partner_consent: "pending",
                    match_proposed_by: "system",
                    updated_at: new Date().toISOString(),
                  })
                  .eq("id", bestMatch.id),
              ])

              // Log the match notification
              const { error: notifError } = await db.from("roommate_match_notifications").insert([
                {
                  seeker_id: savedSeeker.id as string,
                  partner_id: bestMatch.id as string,
                  session_id: sessionId,
                  accommodation_id: accommodationId as string,
                  notification_type: "match_found",
                },
                {
                  seeker_id: bestMatch.id as string,
                  partner_id: savedSeeker.id as string,
                  session_id: bestMatch.session_id as string,
                  accommodation_id: accommodationId as string,
                  notification_type: "match_proposal",
                },
              ])
              if (notifError) {
                console.error("[negotiate] match notification insert error:", notifError.message, notifError.details)
              }

              // Inject a system match notification into the current user's chat history
              // Use JSON.stringify to safely serialize all field values (handles quotes, special chars)
              const matchFoundPayload = JSON.stringify({
                partner_faculty: bestMatch.faculty ?? "Not stated",
                partner_level: bestMatch.level ?? "Not stated",
                partner_gender: bestMatch.gender ?? "Not stated",
                partner_tribe: bestMatch.tribe ?? "Not stated",
                partner_religion: bestMatch.religion ?? "Not stated",
                seeker_id: String(savedSeeker.id),
                partner_id: String(bestMatch.id),
                accommodation_id: String(accommodationId),
              })
              const matchNotificationMsg = {
                role: "assistant",
                id: crypto.randomUUID(),
                parts: [{ type: "text", text: `[MATCH_FOUND: ${matchFoundPayload}]` }],
              }

              // Inject into partner's chat history too
              const matchProposalPayload = JSON.stringify({
                partner_faculty: savedSeeker.faculty ?? "Not stated",
                partner_level: savedSeeker.level ?? "Not stated",
                partner_gender: savedSeeker.gender ?? "Not stated",
                partner_tribe: savedSeeker.tribe ?? "Not stated",
                partner_religion: savedSeeker.religion ?? "Not stated",
                seeker_id: String(bestMatch.id),
                partner_id: String(savedSeeker.id),
                accommodation_id: String(accommodationId),
              })
              const partnerNotificationMsg = {
                role: "assistant",
                id: crypto.randomUUID(),
                parts: [{ type: "text", text: `[MATCH_PROPOSAL: ${matchProposalPayload}]` }],
              }

              const messagesWithMatchNote = [...allMessages, matchNotificationMsg]

              // Update current user's chat with match notification
              await db
                .from("chat_histories")
                .update({ messages: messagesWithMatchNote, updated_at: new Date().toISOString() })
                .eq("session_id", sessionId)
                .eq("accommodation_id", accommodationId)

              // Inject into partner's chat history
              const { data: partnerChat } = await db
                .from("chat_histories")
                .select("id, messages")
                .eq("session_id", bestMatch.session_id)
                .eq("accommodation_id", accommodationId)
                .maybeSingle()

              if (partnerChat) {
                const partnerMsgs = Array.isArray(partnerChat.messages) ? partnerChat.messages : []
                await db
                  .from("chat_histories")
                  .update({
                    messages: [...partnerMsgs, partnerNotificationMsg],
                    updated_at: new Date().toISOString(),
                  })
                  .eq("id", partnerChat.id)
              }
            }
          }
        } catch (e) {
          console.error("[negotiate] roommate profile parse error:", e)
        }
      }

      // 3. Detect and save agreement code — STRICT: exactly 6 uppercase alphanumeric chars, no hyphens
      //    The 6-char code becomes the booking GROUP code. Each occupant gets a person code:
      //      - solo (max_roommates = 1): person code = group code (e.g. TBX4K9)
      //      - shared (2..4):           person code = group code + "-" + slot (e.g. TBX4K9-1)
      const codeMatch = text.match(/agreement\s+code(?:\s+is)?[:\s]+\b([A-Z0-9]{6})\b/i)
      const priceMatch = text.match(/NGN\s?([\d,]+)/i)

      if (codeMatch) {
        const groupCode = codeMatch[1].toUpperCase().trim()
        const negotiatedPrice = priceMatch
          ? parseInt(priceMatch[1].replace(/,/g, ""), 10)
          : null

        // Never save junk words — must be exactly 6 chars, all alphanumeric
        if (/^[A-Z0-9]{6}$/.test(groupCode)) {
          // Check if this session already has a code for this accommodation — never save duplicates
          const { data: existingForSession } = await db
            .from("agreement_codes")
            .select("id, code")
            .eq("session_id", sessionId)
            .eq("accommodation_id", accommodationId)
            .maybeSingle()

          if (!existingForSession) {
            const { data: codeListing } = await db
              .from("accommodations")
              .select("name, max_roommates")
              .eq("id", accommodationId)
              .single()

            const nameMatch = text.match(/(?:confirmed|confirmed,)\s+([A-Z][a-zA-Z\s]{1,40})!/i)
            const verifiedByName = nameMatch ? nameMatch[1].trim() : null

            const accommodationName = codeListing?.name ?? "Unknown"
            const maxOccupants = Math.max(1, Math.min(4, Number(codeListing?.max_roommates ?? 1)))
            const totalPrice = negotiatedPrice ?? 0
            const shareAmount = totalPrice > 0 ? Math.ceil(totalPrice / maxOccupants) : 0

            // Look up this seeker's group_id (set if admin/system already matched them with roommates)
            const { data: mySeekerForGroup } = await db
              .from("roommate_seekers")
              .select("id, group_id, slot_number")
              .eq("session_id", sessionId)
              .eq("accommodation_id", accommodationId)
              .maybeSingle()

            let groupId: string | null = mySeekerForGroup?.group_id ?? null
            let slotNumber: number = mySeekerForGroup?.slot_number ?? 1
            let finalGroupCode: string = groupCode

            if (groupId) {
              // Already in a group (matched earlier) — use that group's existing code
              const { data: existingGroup } = await db
                .from("booking_groups")
                .select("group_code, max_occupants, current_occupants, total_price")
                .eq("id", groupId)
                .single()
              if (existingGroup) {
                finalGroupCode = existingGroup.group_code
                // Bump occupant count
                await db
                  .from("booking_groups")
                  .update({
                    current_occupants: Math.min(
                      existingGroup.max_occupants,
                      (existingGroup.current_occupants ?? 0) + 1,
                    ),
                    status:
                      (existingGroup.current_occupants ?? 0) + 1 >= existingGroup.max_occupants
                        ? "complete"
                        : "forming",
                    updated_at: new Date().toISOString(),
                  })
                  .eq("id", groupId)
              }
            } else {
              // Brand-new group — this user is slot 1
              const { data: newGroup, error: groupErr } = await db
                .from("booking_groups")
                .insert({
                  group_code: groupCode,
                  accommodation_id: accommodationId,
                  accommodation_name: accommodationName,
                  total_price: totalPrice,
                  max_occupants: maxOccupants,
                  current_occupants: 1,
                  status: maxOccupants === 1 ? "complete" : "forming",
                })
                .select("id")
                .single()

              if (groupErr) {
                console.error("[negotiate] booking_groups insert error:", groupErr.message)
              } else if (newGroup) {
                groupId = newGroup.id
                slotNumber = 1
                // If a seeker row exists for this session, link it to the new group
                if (mySeekerForGroup?.id) {
                  await db
                    .from("roommate_seekers")
                    .update({ group_id: newGroup.id, slot_number: 1 })
                    .eq("id", mySeekerForGroup.id)
                }
              }
            }

            // Person code: solo = bare group code, shared = "GROUP-N"
            const personCode = maxOccupants === 1 ? finalGroupCode : `${finalGroupCode}-${slotNumber}`

            await db.from("agreement_codes").insert({
              code: personCode,
              session_id: sessionId,
              accommodation_id: accommodationId,
              accommodation_name: accommodationName,
              negotiated_price: totalPrice,
              status: "active",
              verified_by_name: verifiedByName,
              group_id: groupId,
              slot_number: slotNumber,
              share_amount: shareAmount,
              payment_status: "unpaid",
              occupant_name: verifiedByName,
            })
          }
        }
      }
    },
  })

  return result.toUIMessageStreamResponse()
}
