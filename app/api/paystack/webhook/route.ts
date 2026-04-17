import { type NextRequest, NextResponse } from "next/server"
import { createClient as createServerSupabase } from "@/lib/supabase/server"
import { sendText } from "@/lib/whatsapp"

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
    const db = await createServerSupabase()
    const { data } = await db.from("site_settings").select("value").eq("key", key).maybeSingle()
    const n = Number(data?.value)
    return Number.isFinite(n) && n > 0 ? n : fallback
  } catch {
    return fallback
  }
}

async function getSettingBool(key: string, fallback: boolean): Promise<boolean> {
  try {
    const db = await createServerSupabase()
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

  // We only care about successful charges for now
  if (event?.event !== "charge.success") {
    return NextResponse.json({ ok: true })
  }

  const data = event.data ?? {}
  const reference: string = data?.reference ?? ""
  const paidAmountKobo: number = Number(data?.amount ?? 0)
  const channel: string = data?.channel ?? ""
  if (!reference) return NextResponse.json({ ok: true })

  const db = await createServerSupabase()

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

  // 3. Group-level rollup — if everyone paid, flip to 'paid' and start inspection
  if (bp.group_id) {
    const { data: group } = await db
      .from("booking_groups")
      .select("id, max_occupants, inspection_hours, inspection_status")
      .eq("id", bp.group_id)
      .maybeSingle()

    const { count: paidCount } = await db
      .from("agreement_codes")
      .select("id", { count: "exact", head: true })
      .eq("group_id", bp.group_id)
      .eq("payment_status", "paid")

    if (group && paidCount !== null && paidCount >= group.max_occupants) {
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

  return NextResponse.json({ ok: true })
}
