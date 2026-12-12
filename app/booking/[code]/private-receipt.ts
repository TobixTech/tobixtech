"use server"
import { verifiedBookingUser } from "@/lib/booking-owner"
import { createServiceClient } from "@/lib/supabase/service"
import { readHousingReceipt } from "@/lib/unibix/housing-receipt"
import { uidPattern } from "@/lib/unibix/identity"

export async function downloadPrivateReceipt(agreementId: string, paymentId: string) {
  const viewer = await verifiedBookingUser()
  if (!viewer || typeof agreementId !== "string" || typeof paymentId !== "string" ||
      !uidPattern.test(agreementId) || !uidPattern.test(paymentId)) return null
  const receipt = await readHousingReceipt(createServiceClient(),viewer.id,agreementId,paymentId)
  if (!receipt || receipt.status !== "paid") return null
  const { makeHousingReceiptPdf } = await import("@/lib/unibix/housing-receipt-pdf")
  return makeHousingReceiptPdf(receipt)
}
