const assert = require("node:assert/strict")
const { test } = require("node:test")
const { readReceipt, readReceiptPdf } = require("../src/accommodation-payments/receipt-model.ts")

const id = "f16eeb39-019a-44b6-91c7-5ad72a1b822a"
const bookingId = "121ac381-9d86-4913-bad5-796a593a460c"
const code = "TBX-DEMO1"
const receipt = { id, agreementId: bookingId, bookingCode: code, currency: "NGN", amount: 351000,
  status: "paid", paid_at: "2026-12-12T10:00:00Z", reference: "X".repeat(128) }

test("booking identity, settlement and long references are preserved", () => {
  assert.equal(readReceipt({ receipt }, bookingId, "TBX-WRONG"), null)
  assert.equal(readReceipt({ receipt }, id, code), null)
  const record = readReceipt({ receipt }, bookingId, code)
  assert.equal(record.paid, true)
  assert.equal(record.reference.length, 128)
  assert.equal(readReceipt({ receipt: { ...receipt, paid_at: "invalid" } }, bookingId, code).paid, false)
  assert.equal(readReceipt({ receipt: { ...receipt, status: "awaiting_receipt" } }, bookingId, code).paid, false)
})

test("the Android writer only accepts a PDF for the selected transaction", () => {
  const pdf = Buffer.from("%PDF-1.4 test", "utf8").toString("base64")
  assert.equal(readReceiptPdf({ paymentId: id, pdf }, id), pdf)
  assert.equal(readReceiptPdf({ paymentId: bookingId, pdf }, id), null)
  assert.equal(readReceiptPdf({ paymentId: id, pdf: Buffer.from("not a PDF").toString("base64") }, id), null)
})
