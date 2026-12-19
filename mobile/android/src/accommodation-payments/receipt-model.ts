const id = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i
const object = (value: unknown): value is Record<string, unknown> => Boolean(value && typeof value === "object" && !Array.isArray(value))
const text = (value: unknown, limit: number) => typeof value === "string" && value.length <= limit && value.trim() ? value : null
const money = (value: unknown) => typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : null
const date = (value: unknown) => typeof value === "string" && value.length <= 80 && Number.isFinite(Date.parse(value)) ? value : null

export function readReceipt(value: unknown, bookingId: string, code: string | null) {
  if (!object(value) || !object(value.receipt) || !code) return null
  const receipt = value.receipt
  if (receipt.agreementId !== bookingId || receipt.bookingCode !== code || receipt.currency !== "NGN" ||
      typeof receipt.id !== "string" || !id.test(receipt.id)) return null
  const amount = money(receipt.amount)
  const settlement = date(receipt.paid_at) ?? date(receipt.verified_at)
  const paid = receipt.status === "paid" && settlement !== null && amount !== null && amount > 0
  const status = paid ? "Payment confirmed" : receipt.status === "refunded" ? "Payment refunded" : "Awaiting verification"
  return {
    id: receipt.id, bookingId, code, paid, status, amount, when: paid ? settlement : date(receipt.created_at),
    hostel: text(receipt.hostel, 160), room: text(receipt.room, 80), reference: text(receipt.reference, 512),
    rent: money(receipt.rent_amount), platformFee: money(receipt.platform_fee_amount),
    processingFee: money(receipt.processing_fee_amount), vat: money(receipt.vat_amount),
  }
}

export type PrivateReceipt = NonNullable<ReturnType<typeof readReceipt>>

export function readReceiptPdf(value: unknown, paymentId: string) {
  if (!object(value) || value.paymentId !== paymentId || typeof value.pdf !== "string" ||
      value.pdf.length > 262_144 || value.pdf.length % 4 !== 0 || !/^JVBERi0[A-Za-z0-9+/]+={0,2}$/.test(value.pdf)) return null
  return value.pdf
}
