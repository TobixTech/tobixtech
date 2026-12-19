import { cacheDirectory, deleteAsync, EncodingType, makeDirectoryAsync, StorageAccessFramework, writeAsStringAsync } from "expo-file-system/legacy"
import { isAvailableAsync, shareAsync } from "expo-sharing"
import { useEffect, useRef, useState } from "react"
import { Platform, StyleSheet, Text, View } from "react-native"
import type { SchoolGateway } from "../official/gateway"
import { colors } from "../theme"
import { Button } from "../ui"
import { readReceiptPdf, type PrivateReceipt } from "./receipt-model"

const money = new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0, minimumFractionDigits: 0 })
const date = new Intl.DateTimeFormat("en-NG", { timeZone: "Africa/Lagos", dateStyle: "medium", timeStyle: "short" })
const price = (value: number | null) => value === null ? "Unavailable" : money.format(value)

export function HousingPaymentReceipt({ gateway, receipt, title }: { gateway: SchoolGateway; receipt: PrivateReceipt; title: string }) {
  const [message, setMessage] = useState("")
  const [saving, setSaving] = useState(false)
  const active = useRef<AbortController | null>(null)
  useEffect(() => () => active.current?.abort(), [])

  async function download() {
    if (active.current || !receipt.paid) return
    const controller = new AbortController()
    active.current = controller
    setSaving(true)
    setMessage("")
    try {
      const ios = Platform.OS === "ios"
      const folder = ios ? null : await StorageAccessFramework.requestDirectoryPermissionsAsync()
      if (folder?.granted === false || controller.signal.aborted) return
      const reply = await gateway.request("accommodation-payment-receipt", {
        bookingId: receipt.bookingId, paymentId: receipt.id, download: true,
      }, controller.signal)
      const pdf = readReceiptPdf(reply, receipt.id)
      if (!pdf) throw Error("Receipt unavailable")
      if (controller.signal.aborted) return
      const fileName = `UniBix-receipt-${receipt.code.replace(/[^A-Za-z0-9_-]/g, "_").slice(0, 80)}`
      if (ios) {
        if (!cacheDirectory || !await isAvailableAsync()) throw Error("Receipt sharing unavailable")
        if (controller.signal.aborted) return
        const directory = `${cacheDirectory}receipt-${Date.now()}-${Math.random().toString(36).slice(2)}/`
        await makeDirectoryAsync(directory)
        try {
          const file = directory + fileName + ".pdf"
          await writeAsStringAsync(file, pdf, { encoding: EncodingType.Base64 })
          if (!controller.signal.aborted) await shareAsync(file, { mimeType: "application/pdf", UTI: "com.adobe.pdf" })
        } finally {
          await deleteAsync(directory, { idempotent: true }).catch(() => {})
        }
        return
      }
      if (!folder?.granted) return
      const path = await StorageAccessFramework.createFileAsync(folder.directoryUri, fileName, "application/pdf")
      try {
        if (controller.signal.aborted) throw Error("Cancelled")
        await StorageAccessFramework.writeAsStringAsync(path, pdf, { encoding: EncodingType.Base64 })
      } catch (error) {
        await StorageAccessFramework.deleteAsync(path, { idempotent: true }).catch(() => {})
        throw error
      }
      if (!controller.signal.aborted) setMessage("Receipt saved as a PDF in the folder you selected.")
    } catch {
      if (!controller.signal.aborted) setMessage("Couldn’t save the receipt. Refresh the booking and try again.")
    } finally {
      active.current = null
      if (!controller.signal.aborted) setSaving(false)
    }
  }

  const details = [
    ...(receipt.room ? [["Room", receipt.room]] : []),
    ["Booking code", receipt.code], [receipt.reference ? "Payment reference" : "Receipt ID", receipt.reference ?? receipt.id],
    [receipt.paid ? "Payment date" : "Created", receipt.when ? date.format(new Date(receipt.when)) + " WAT" : "Unavailable"],
  ]
  const charges = [["Rent", price(receipt.rent)], ["Platform fee", price(receipt.platformFee)],
    ["Processing fee", price(receipt.processingFee)], ["VAT", price(receipt.vat)],
    ...(receipt.paid ? [] : [["Quoted total", price(receipt.amount)]])]
  return <View style={s.card}>
    <View style={s.header}>
      <Text accessibilityRole="header" style={s.title}>{receipt.status}</Text>
      <Text style={s.caption}>{receipt.paid ? "Total paid" : "Confirmed amount paid"}</Text>
      <Text style={s.total}>{receipt.paid ? price(receipt.amount) : "Unconfirmed"}</Text>
    </View>
    <View style={s.body}>
      <Text accessibilityRole="header" style={s.title}>{receipt.hostel ?? title}</Text>
      {details.map(([label, value]) => <View key={label} style={s.row}>
        <Text style={s.caption}>{label}</Text><Text selectable style={s.value}>{value}</Text>
      </View>)}
      <Text accessibilityRole="header" style={s.title}>{receipt.paid ? "Payment breakdown" : "Quoted charges"}</Text>
      {charges.map(([label, value]) => <View key={label} style={s.row}>
        <Text style={s.caption}>{label}</Text><Text style={s.value}>{value}</Text>
      </View>)}
      {!receipt.paid && <Text style={s.caption}>A transfer slip alone does not confirm payment.</Text>}
      {receipt.paid && (Platform.OS === "android" || Platform.OS === "ios") && <Button label={saving ? "Preparing receipt…" : Platform.OS === "ios" ? "Save or share PDF" : "Download receipt"}
        icon="download-outline" solid disabled={saving} onPress={() => void download()}/>}
      {!!message && <Text accessibilityLiveRegion="polite" style={s.caption}>{message}</Text>}
    </View>
  </View>
}

const s = StyleSheet.create({
  card: { borderRadius: 18, borderWidth: 1, borderColor: colors.line, overflow: "hidden" },
  header: { backgroundColor: colors.cyanDim, padding: 16, gap: 5 },
  body: { backgroundColor: colors.panel, padding: 16, gap: 12 },
  row: { gap: 2 },
  title: { color: colors.ink, fontWeight: "800", fontSize: 16 },
  total: { color: colors.ink, fontWeight: "900", fontSize: 26 },
  caption: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  value: { color: colors.ink, fontSize: 15, lineHeight: 21 },
})
