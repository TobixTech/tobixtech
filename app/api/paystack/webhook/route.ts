import { type NextRequest, NextResponse } from "next/server"
import { createServiceClient } from "@/lib/supabase/service"
import { sendText } from "@/lib/whatsapp"
import { sendPaymentConfirmation } from "@/lib/email"
import { postPaymentSticker } from "@/lib/chat-phase"

/**
 * Paystack webhook — handles `charge.success` for accommodation escrow payments.
 *
 * Verified via HMAC-SHA512 of the raw body using PAYSTACK_SECRET_KEY per
 * Paystack's spec.
 *
 * On success:
 *   1. Mark the matching `booking_payments` row as paid
 *   2. Mark the matching `agreement_codes.payment_status = 'paid'`
 *   3. If every slot in the group is paid, flip the group to `status='paid'`
 *      and start the inspection window using the default hours (or group override)
 *   4. Send a WhatsApp confirmation to the payer (if we have their number)
 */

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

async function verifyPaystackSignature(raw: string, signature: string | null): Promise<boolean> {
  const secret = process.env.PAYSTACK_SECRET_KEY ?? ""
  if (!secret || !signature) return false
  const crypto = await import("node:crypto")
  const hmac = crypto.createHmac("sha512", secret).update(raw, "utf8").digest("hex")
  if (hmac.length !== signature.length) return false
  let diff = 0
  for (let i = 0; i < hmac.length; i++) diff |= hmac.charCodeAt(i) ^ signature.charCodeAt(i)
  return diff === 0
}

async function getSettingInt(key: string, fallback: number): Promise<number> {
  try {
    const db = createServiceClient()
    const { data } = await db.from("site_settings").select("value").eq("key", key).maybeSingle()
    const n = Number(data?.value)
    return Number.isFinite(n) && n > 0 ? n : fallback
  } catch {
    return fallback
  }
}

async function getSettingBool(key: string, fallback: boolean): Promise<boolean> {
  try {
    const db = createServiceClient()
    const { data } = await db.from("site_settings").select("value").eq("key", key).maybeSingle()
    if (!data) return fallback
    return data.value === "true"
  } catch {
    return fallback
  }
}

export async function POST(req: NextRequest) {
  const raw = await req.text()
  const sig = req.headers.get("x-paystack-signature")
  const ok = await verifyPaystackSignature(raw, sig)
  if (!ok) {
    return NextResponse.json({ error: "bad signature" }, { status: 401 })
  }

  let event: any = {}
  try {
    event = JSON.parse(raw)
  } catch {
    return NextResponse.json({ ok: true })
  }

  // Only provider-confirmed full refunds on a matching Plus order revoke access.
  if(event?.event==="refund.processed"){
    const tx=event.data?.transaction
    if(typeof tx?.reference==="string"&&tx.reference.startsWith("UBP-")){
      try {
        const {reverse}=await import("@/lib/revenue/payments")
        if(!await reverse(tx.reference,event.data))return NextResponse.json({ok:false},{status:503})
      }catch{return NextResponse.json({ok:false},{status:503})}
    }
  }
  if (event?.event !== "charge.success") {
    return NextResponse.json({ ok: true })
  }

  const data = event.data ?? {}
  const reference: string = data?.reference ?? ""
  const paidAmountKobo: number = Number(data?.amount ?? 0)
  const channel: string = data?.channel ?? ""
  if (typeof reference==="string" && reference.startsWith("UBP-")) {
    try {
      const {verify}=await import("@/lib/revenue/payments")
      return await verify(reference)?NextResponse.json({ok:true}):NextResponse.json({ok:false},{status:503})
    }catch{return NextResponse.json({ok:false},{status:503})}
  }
  if (!reference) return NextResponse.json({ ok: true })

  // Use the SERVICE ROLE client so we can flip `agreement_codes.payment_status`
  // (RLS on that table only allows `authenticated` users; a Paystack webhook
  // has no auth cookies, so anon writes were being silently rejected — that's
  // why codes stayed "unpaid" even after Paystack confirmed the charge).
  const db = createServiceClient()

  // Lookup our pending booking_payment
  const { data: bp } = await db
    .from("booking_payments")
    .select("id, agreement_code_id, group_id, person_code, amount, status, payer_whatsapp")
    .eq("paystack_reference", reference)
    .maybeSingle()

  if (!bp) {
    // Probably a non-accommodation Paystack charge (course, etc.) — ignore
    return NextResponse.json({ ok: true })
  }
  if (bp.status === "paid" || bp.status === "released") {
    return NextResponse.json({ ok: true }) // idempotent
  }

  const expectedKobo = Number(bp.amount) * 100
  if (paidAmountKobo < expectedKobo) {
    await db
      .from("booking_payments")
      .update({ status: "failed", metadata: { ...(data?.metadata ?? {}), reason: "underpaid" } })
      .eq("id", bp.id)
    return NextResponse.json({ ok: true })
  }

  // 1. Mark booking_payment paid
  await db
    .from("booking_payments")
    .update({
      status: "paid",
      paid_at: new Date().toISOString(),
      channel,
      metadata: data,
    })
    .eq("id", bp.id)

  // 2. Mark agreement_code paid
  if (bp.agreement_code_id) {
    await db
      .from("agreement_codes")
      .update({ payment_status: "paid", paid_at: new Date().toISOString() })
      .eq("id", bp.agreement_code_id)
  }

  // 2b. Sticker into the student↔lister chat so the agent sees payment. Best-effort.
  if (bp.person_code) {
    try {
      await postPaymentSticker({ personCode: bp.person_code, amount: Number(bp.amount) })
    } catch (err) {
      console.error("[webhook] postPaymentSticker failed:", err)
    }
  }

  // 3. Group-level rollup — if everyone paid, flip to 'paid', start inspection,
  //    AND decrement rooms_available on the accommodation (the card now shows "4 rooms left" etc.).
  //    We only decrement when the WHOLE group has paid, so a half-paid shared
  //    booking does not vanish from listings.
  let groupFullyPaid = false
  let accommodationIdToDecrement: string | null = null
  if (bp.group_id) {
    const { data: group } = await db
      .from("booking_groups")
      .select("id, max_occupants, inspection_hours, inspection_status, accommodation_id")
      .eq("id", bp.group_id)
      .maybeSingle()

    const { count: paidCount } = await db
      .from("agreement_codes")
      .select("id", { count: "exact", head: true })
      .eq("group_id", bp.group_id)
      .eq("payment_status", "paid")

    if (group && paidCount !== null && paidCount >= group.max_occupants) {
      groupFullyPaid = true
      accommodationIdToDecrement = group.accommodation_id ?? null
      const inspectionEnabled = await getSettingBool("inspection_enabled", true)
      const defaultHours = await getSettingInt("inspection_hours_default", 72)
      const hours = group.inspection_hours ?? defaultHours

      const updates: Record<string, unknown> = {
        status: "paid",
        updated_at: new Date().toISOString(),
      }
      if (inspectionEnabled) {
        const deadline = new Date(Date.now() + hours * 60 * 60 * 1000)
        updates.inspection_status = "pending"
        updates.inspection_deadline = deadline.toISOString()
      } else {
        updates.inspection_status = "auto_released"
        updates.funds_released_at = new Date().toISOString()
      }
      await db.from("booking_groups").update(updates).eq("id", bp.group_id)
    }
  } else if (bp.agreement_code_id) {
    // Legacy: solo code with no group — treat this single payment as "group fully paid"
    groupFullyPaid = true
    const { data: code } = await db
      .from("agreement_codes")
      .select("accommodation_id")
      .eq("id", bp.agreement_code_id)
      .maybeSingle()
    accommodationIdToDecrement = code?.accommodation_id ?? null
  }

  // 3b. Decrement rooms_available when group is fully paid (idempotent via
  //     payment_status check above — the webhook is marked paid before this).
  if (groupFullyPaid && accommodationIdToDecrement) {
    const { data: listing } = await db
      .from("accommodations")
      .select("rooms_available")
      .eq("id", accommodationIdToDecrement)
      .maybeSingle()
    if (listing) {
      const newRooms = Math.max(0, (listing.rooms_available ?? 1) - 1)
      await db
        .from("accommodations")
        .update({
          rooms_available: newRooms,
          ...(newRooms === 0 ? { is_available: false } : {}),
        })
        .eq("id", accommodationIdToDecrement)
    }
  }

  // 4. WhatsApp confirmation to the payer
  if (bp.payer_whatsapp) {
    await sendText(
      bp.payer_whatsapp,
      `Payment received. Your code *${bp.person_code}* is now fully paid (NGN ${Number(
        bp.amount,
      ).toLocaleString("en-NG")}) and held by Tobix escrow. A staff member will reach out shortly to schedule your apartment inspection.`,
      { relatedGroupId: bp.group_id, relatedCode: bp.person_code },
    )
  }

  // 5. Email confirmation to the payer (if we have their email)
  if (bp.agreement_code_id) {
    const { data: codeData } = await db
      .from("agreement_codes")
      .select("occupant_email, occupant_name, code, group_id")
      .eq("id", bp.agreement_code_id)
      .maybeSingle()

    if (codeData?.occupant_email) {
      // Get accommodation name
      let accommodationName = "Accommodation"
      if (bp.group_id) {
        const { data: groupData } = await db
          .from("booking_groups")
          .select("accommodation_name")
          .eq("id", bp.group_id)
          .maybeSingle()
        if (groupData?.accommodation_name) accommodationName = groupData.accommodation_name
      }

      await sendPaymentConfirmation(codeData.occupant_email, {
        name: codeData.occupant_name ?? "Student",
        amount: Number(bp.amount),
        bookingCode: codeData.code,
        accommodationName,
        receiptUrl: `https://tobixfuoye.com.ng/booking/${bp.group_id ? codeData.code : codeData.code}`,
      })
    }
  }

  return NextResponse.json({ ok: true })
}
