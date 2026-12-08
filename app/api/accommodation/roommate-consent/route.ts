import { createClient as createSupabaseClient } from "@supabase/supabase-js"
import { NextResponse } from "next/server"
import { roommateMatchEmail, sendEmail } from "@/lib/email"

function getDb() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  )
}

export async function POST(req: Request) {
  const { seekerId, partnerId, accommodationId, sessionId, decision } = await req.json()
  // decision: "agreed" | "disagreed"

  if (!seekerId || !partnerId || !sessionId || !decision) {
    return NextResponse.json({ error: "Missing match response details" }, { status: 400 })
  }

  if (decision !== "agreed" && decision !== "disagreed") {
    return NextResponse.json({ error: "Invalid decision" }, { status: 400 })
  }

  const supabase = getDb()
  const { data: requestedSeeker } = await supabase.from("roommate_seekers").select("id, session_id, accommodation_id").eq("id", seekerId).maybeSingle()
  if (!requestedSeeker || requestedSeeker.session_id !== sessionId) {
    return NextResponse.json({ error: "This match is no longer available" }, { status: 403 })
  }
  const resolvedAccommodationId = accommodationId || requestedSeeker.accommodation_id || null

  // Update the current user's consent on their own seeker row
  const { error: updateError } = await supabase
    .from("roommate_seekers")
    .update({
      user_consent: decision,
      updated_at: new Date().toISOString(),
    })
    .eq("id", seekerId)

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 500 })
  }

  // Also update partner's row to reflect what this user decided (partner_consent from partner's POV)
  await supabase
    .from("roommate_seekers")
    .update({
      partner_consent: decision,
      updated_at: new Date().toISOString(),
    })
    .eq("id", partnerId)

  // Fetch both rows to check full consent state
  const { data: seeker } = await supabase
    .from("roommate_seekers")
    .select("id, session_id, user_consent, partner_consent, status, accommodation_id")
    .eq("id", seekerId)
    .single()

  const { data: partner } = await supabase
    .from("roommate_seekers")
    .select("id, session_id, user_consent, partner_consent, status, accommodation_id")
    .eq("id", partnerId)
    .single()

  let outcome: "waiting" | "both_agreed" | "disagreed" | "split" = "waiting"

  if (decision === "disagreed") {
    // One person disagreed — split them, set both back to seeking
    await Promise.all([
      supabase.from("roommate_seekers").update({
        status: "seeking",
        matched_with: null,
        user_consent: "pending",
        partner_consent: "pending",
        updated_at: new Date().toISOString(),
      }).eq("id", seekerId),
      supabase.from("roommate_seekers").update({
        status: "seeking",
        matched_with: null,
        user_consent: "pending",
        partner_consent: "pending",
        updated_at: new Date().toISOString(),
      }).eq("id", partnerId),
    ])
    outcome = "split"

    // Log the split notification for admin
    await supabase.from("roommate_match_notifications").insert({
      seeker_id: seekerId,
      partner_id: partnerId,
      session_id: sessionId,
      accommodation_id: resolvedAccommodationId,
      notification_type: "split",
    })

    // Inject split notification into both chats
    const splitMsg = (name: "you" | "your partner") => ({
      role: "assistant",
      id: crypto.randomUUID(),
      parts: [{ type: "text", text: `[MATCH_SPLIT: {"reason":"${name === "you" ? "You chose" : "Your match partner chose"} to decline the match. You have been moved back to seeking status and may be matched with someone else."}]` }],
    })

    for (const [sId, acId, msgObj] of [
      [seekerId, accommodationId, splitMsg("you")],
      [partnerId, partner?.accommodation_id ?? accommodationId, splitMsg("your partner")],
    ] as [string, string, object][]) {
      const { data: row } = await supabase
        .from("roommate_seekers").select("session_id").eq("id", sId).single()
      if (row?.session_id) {
        const { data: chatRow } = await supabase
          .from("chat_histories")
          .select("id, messages")
          .eq("session_id", row.session_id)
          .is("auth_user_id", null)
          .is("booking_flow", null)
          .eq("accommodation_id", acId)
          .maybeSingle()
        if (chatRow) {
          const msgs = Array.isArray(chatRow.messages) ? chatRow.messages : []
          await supabase.from("chat_histories").update({
            messages: [...msgs, msgObj],
            updated_at: new Date().toISOString(),
          }).eq("id", chatRow.id).is("auth_user_id", null).is("booking_flow", null)
        }
      }
    }
  } else if (seeker && partner) {
    // Check if both have now agreed
    const seekerAgreed = seeker.user_consent === "agreed"
    const partnerAgreed = partner.user_consent === "agreed"

    if (seekerAgreed && partnerAgreed) {
      outcome = "both_agreed"

      // Log both_agreed notification for admin
      await supabase.from("roommate_match_notifications").insert({
        seeker_id: seekerId,
        partner_id: partnerId,
        session_id: sessionId,
        accommodation_id: resolvedAccommodationId,
        notification_type: "both_agreed",
      })

      // ----- CODE MERGE: the user explicitly asked that if a student
      // already has a personal code BEFORE being matched, that code is not
      // discarded — it just gets "enriched" (group_id, correct share
      // amount) so both students' codes point at the same booking group.
      // The two personal codes do NOT have to match; they simply share a
      // group_id. Each student keeps their own code for payment.
      try {
        const acAccommodation = seeker.accommodation_id ?? accommodationId

        const { data: acs } = await supabase
          .from("agreement_codes")
          .select(
            "id, code, session_id, group_id, slot_number, share_amount, negotiated_price, created_at, accommodation_id, accommodation_name",
          )
          .eq("accommodation_id", acAccommodation)
          .in("session_id", [seeker.session_id, partner.session_id])
          .order("created_at", { ascending: true })

        const seekerCode = acs?.find((r) => r.session_id === seeker.session_id) ?? null
        const partnerCode = acs?.find((r) => r.session_id === partner.session_id) ?? null

        // Pull accommodation max_occupants to compute share correctly
        const { data: listing } = await supabase
          .from("accommodations")
          .select("name, max_roommates")
          .eq("id", acAccommodation)
          .single()
        const maxOccupants = Math.max(1, Math.min(4, Number(listing?.max_roommates ?? 2)))

        if (seekerCode && partnerCode) {
          // Both already have codes — merge them into a single group.
          // The older code becomes the "keeper"; its booking_group is the
          // authoritative group. The other code's row gets its group_id
          // rewritten to the keeper's group_id, keeping its own 6-char code
          // intact (the two codes don't have to match, per the spec).
          const keeper = seekerCode // earlier created_at due to ORDER BY ASC
          const other = partnerCode.id === seekerCode.id ? null : partnerCode

          if (keeper.group_id && other && keeper.group_id !== other.group_id) {
            // Use the keeper's existing total_price if it's a real number,
            // else fall back to the other's price, else to 0.
            const { data: keeperGroup } = await supabase
              .from("booking_groups")
              .select("id, total_price, max_occupants, current_occupants, group_code")
              .eq("id", keeper.group_id)
              .single()
            const totalPrice = Number(
              keeperGroup?.total_price ??
                keeper.negotiated_price ??
                other.negotiated_price ??
                0,
            )
            const sharePerPerson = Math.ceil(totalPrice / maxOccupants)

            // If the keeper had a stale one-person group, expand capacity to fit both
            const newOccupantCount = Math.min(maxOccupants, (keeperGroup?.current_occupants ?? 1) + 1)
            await supabase
              .from("booking_groups")
              .update({
                current_occupants: newOccupantCount,
                max_occupants: Math.max(keeperGroup?.max_occupants ?? maxOccupants, 2),
                status: newOccupantCount >= (keeperGroup?.max_occupants ?? maxOccupants) ? "complete" : "forming",
                updated_at: new Date().toISOString(),
              })
              .eq("id", keeper.group_id)

            // Move the other code into the keeper's group
            await supabase
              .from("agreement_codes")
              .update({
                group_id: keeper.group_id,
                slot_number: newOccupantCount,
                share_amount: sharePerPerson,
                negotiated_price: totalPrice,
              })
              .eq("id", other.id)

            // Sync keeper's share_amount too (may have been the full total when solo)
            await supabase
              .from("agreement_codes")
              .update({ share_amount: sharePerPerson, negotiated_price: totalPrice })
              .eq("id", keeper.id)

            // Mark the other's orphan group (if any) as cancelled so it doesn't
            // linger on the booking lookup
            if (other.group_id && other.group_id !== keeper.group_id) {
              await supabase
                .from("booking_groups")
                .update({ status: "cancelled" })
                .eq("id", other.group_id)
            }

            // Link the seeker rows to the shared group too
            await supabase
              .from("roommate_seekers")
              .update({ group_id: keeper.group_id, slot_number: 1 })
              .eq("id", seekerId)
            await supabase
              .from("roommate_seekers")
              .update({ group_id: keeper.group_id, slot_number: newOccupantCount })
              .eq("id", partnerId)

            // Build a personalised "your personal code + group code" message
            // for BOTH students. Each student sees THEIR OWN personal code
            // highlighted, so the AI doesn't have to re-derive this later.
            const groupCode = keeperGroup?.group_code ?? keeper.code.replace(/-\d+$/, "")
            const buildNote = (personalCode: string) =>
              ({
                role: "assistant",
                id: crypto.randomUUID(),
                parts: [
                  {
                    type: "text",
                    text: [
                      `Great news — both of you agreed to match, so I've linked your bookings together. Here are the final details:`,
                      ``,
                      `- Your personal code: **${personalCode}**`,
                      `- Your shared group code: **${groupCode}**`,
                      `- Your share to pay: **NGN ${sharePerPerson.toLocaleString()} per year**${
                        totalPrice > sharePerPerson
                          ? ` (your half of the NGN ${totalPrice.toLocaleString()} total)`
                          : ""
                      }`,
                      `- Check your live status [here](https://tobixfuoye.com.ng/booking/${personalCode}).`,
                      `- Send your personal code (**${personalCode}**) to the Tobix WhatsApp Agent Bot to finalise payment.`,
                      ``,
                      `Come back to this chat any time for updates — once your roommate pays, I'll let you know here.`,
                    ].join("\n"),
                  },
                ],
              }) as const

            // Append to both chats
            for (const { sessId, acId, msg } of [
              {
                sessId: seeker.session_id,
                acId: seeker.accommodation_id ?? accommodationId,
                msg: buildNote(keeper.code),
              },
              {
                sessId: partner.session_id,
                acId: partner.accommodation_id ?? accommodationId,
                msg: buildNote(other.code),
              },
            ]) {
              const { data: chatRow } = await supabase
                .from("chat_histories")
                .select("id, messages")
                .eq("session_id", sessId)
                .is("auth_user_id", null)
                .is("booking_flow", null)
                .eq("accommodation_id", acId)
                .maybeSingle()
              if (chatRow?.id) {
                const msgs = Array.isArray(chatRow.messages) ? chatRow.messages : []
                await supabase
                  .from("chat_histories")
                  .update({ messages: [...msgs, msg], updated_at: new Date().toISOString() })
                  .eq("id", chatRow.id)
                  .is("auth_user_id", null)
                  .is("booking_flow", null)
              }
            }
          }
        }
      } catch (mergeErr) {
        console.error("[roommate-consent] code merge error:", mergeErr)
      }

      // Inject confirmation into partner's chat — they need to know the other person agreed too
      const partnerConfirmMsg = {
        role: "assistant",
        id: crypto.randomUUID(),
        parts: [{ type: "text", text: `[MATCH_CONFIRMED: {"message":"Great news! Your match partner has also agreed. Our team will reach out to both of you shortly with each other's contact details."}]` }],
      }

      const { data: partnerChatRow } = await supabase
        .from("chat_histories")
        .select("id, messages")
        .eq("session_id", partner.session_id)
        .is("auth_user_id", null)
        .is("booking_flow", null)
        .eq("accommodation_id", partner.accommodation_id ?? accommodationId)
        .maybeSingle()

      if (partnerChatRow) {
        const msgs = Array.isArray(partnerChatRow.messages) ? partnerChatRow.messages : []
        await supabase.from("chat_histories").update({
          messages: [...msgs, partnerConfirmMsg],
          updated_at: new Date().toISOString(),
        }).eq("id", partnerChatRow.id).is("auth_user_id", null).is("booking_flow", null)
      }
    } else {
      outcome = "waiting"

      // Notify partner that this user agreed (proposal for partner to respond)
      const partnerProposalMsg = {
        role: "assistant",
        id: crypto.randomUUID(),
        parts: [{ type: "text", text: `[MATCH_PROPOSAL: {"partner_agreed":true,"message":"A potential roommate has agreed to match with you! Check the match notification below and let us know if you agree too."}]` }],
      }

      const { data: partnerChatRow } = await supabase
        .from("chat_histories")
        .select("id, messages")
        .eq("session_id", partner.session_id)
        .is("auth_user_id", null)
        .is("booking_flow", null)
        .eq("accommodation_id", partner.accommodation_id ?? accommodationId)
        .maybeSingle()

      if (partnerChatRow) {
        const msgs = Array.isArray(partnerChatRow.messages) ? partnerChatRow.messages : []
        // Only inject if not already there
        const alreadyNotified = msgs.some((m: Record<string, unknown>) =>
          JSON.stringify(m).includes("MATCH_PROPOSAL")
        )
        if (!alreadyNotified) {
          await supabase.from("chat_histories").update({
            messages: [...msgs, partnerProposalMsg],
            updated_at: new Date().toISOString(),
          }).eq("id", partnerChatRow.id).is("auth_user_id", null).is("booking_flow", null)
        }
      }
    }
  }

  const { data: emailRows } = await supabase.from("roommate_seekers").select("id, preferences, full_name, accommodation_name, level, faculty").in("id", [seekerId, partnerId])
  for (const recipient of emailRows ?? []) {
    const recipientEmail = typeof recipient.preferences === "object" && recipient.preferences && "email" in recipient.preferences && typeof recipient.preferences.email === "string" ? recipient.preferences.email : null
    if (!recipientEmail) continue
    const other = (emailRows ?? []).find((row) => row.id !== recipient.id)
    const status = outcome === "both_agreed" ? "Both students accepted the roommate match" : outcome === "split" ? "The roommate match was declined" : "Your roommate match response was recorded"
    await sendEmail({
      to: recipientEmail,
      subject: `${status} — TobixFuoye Hub`,
      html: roommateMatchEmail({ name: recipient.full_name || "Student", matchName: other?.full_name || "your proposed roommate", matchLevel: other?.level || undefined, matchFaculty: other?.faculty || undefined, accommodationName: recipient.accommodation_name || "FUOYE accommodation", bookingUrl: `${process.env.NEXT_PUBLIC_SITE_URL || "https://tobixfuoye.com.ng"}/accommodation/roommate` }),
    })
  }

  return NextResponse.json({ success: true, outcome })
  }
