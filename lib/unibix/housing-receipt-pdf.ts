import "server-only"
import { jsPDF } from "jspdf"
import type { HousingReceiptRecord } from "./housing-receipt"

const amounts = new Intl.NumberFormat("en-NG", { maximumFractionDigits: 2 })
const dates = new Intl.DateTimeFormat("en-NG", { timeZone: "Africa/Lagos", dateStyle: "medium", timeStyle: "short" })
const money = (value: number | null) => typeof value === "number" && Number.isFinite(value) ? `NGN ${amounts.format(value)}` : "Unavailable"

export function makeHousingReceiptPdf(receipt: HousingReceiptRecord) {
  const settlement = [receipt.paid_at, receipt.verified_at].find(value => value && Number.isFinite(Date.parse(value)))
  if (receipt.status !== "paid" || !settlement || receipt.currency !== "NGN" || !Number.isSafeInteger(receipt.amount) || receipt.amount <= 0)
    return null

  const doc = new jsPDF({ unit: "pt", format: "a4" })
  doc.setProperties({ title: "UniBix housing payment receipt" })
  const left = 42
  const width = doc.internal.pageSize.getWidth() - 2 * left
  const rows = [
    ["Hostel", receipt.hostel || "Accommodation"],
    ...(receipt.room ? [["Room", receipt.room]] : []),
    ["Booking code", receipt.bookingCode],
    receipt.reference ? ["Payment reference", receipt.reference] : ["Receipt ID", receipt.id],
    ["Payment date", dates.format(new Date(settlement)) + " WAT"],
    ["Rent", money(receipt.rent_amount)],
    ["Platform fee", money(receipt.platform_fee_amount)],
    ["Processing fee", money(receipt.processing_fee_amount)],
    ["VAT", money(receipt.vat_amount)],
  ]
  doc.setFillColor(16, 60, 55)
  doc.roundedRect(left, 42, width, 124, 12, 12, "F")
  doc.setTextColor(255, 255, 255)
  doc.setFontSize(12)
  doc.text("UniBix | TobixFuoye Housing", left + 22, 70)
  doc.text("Payment confirmed", left + 22, 99)
  doc.setFontSize(24)
  doc.text(money(receipt.amount), left + 22, 134)
  let y = 202
  for (const [label, value] of rows) {
    doc.setFontSize(10)
    doc.setTextColor(55, 86, 81)
    doc.text(label, left, y)
    doc.setFontSize(12)
    doc.setTextColor(16, 49, 44)
    for (const line of doc.splitTextToSize(value, width) as string[]) {
      y += 17
      if (y > 785) { doc.addPage(); y = 52 }
      doc.text(line, left, y)
    }
    y += 25
  }
  return Buffer.from(doc.output("arraybuffer")).toString("base64")
}
