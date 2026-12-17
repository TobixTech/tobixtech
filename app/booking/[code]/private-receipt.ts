"use server"
import { verifiedBookingUser } from "@/lib/booking-owner"
import { createServiceClient } from "@/lib/supabase/service"
import { readHousingReceipt } from "@/lib/unibix/housing-receipt"
import { uidPattern } from "@/lib/unibix/identity"

export async function refreshPrivateReceipt(agreementId: string, paymentId: string) {
  const viewer = await verifiedBookingUser()
  if (!viewer || !uidPattern.test(agreementId) || !uidPattern.test(paymentId)) return null
  return readHousingReceipt(createServiceClient(),viewer.id,agreementId,paymentId)
}
