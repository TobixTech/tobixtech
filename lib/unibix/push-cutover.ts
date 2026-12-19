import "server-only"

// Undefined preserves the existing host's behavior. A malformed setting blocks automatic sends.
export function automaticPushCutoff(value = process.env.UNIBIX_AUTOMATIC_PUSH_NOT_BEFORE): string | null | undefined {
  if (value === undefined) return undefined
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(value)) return null
  const timestamp = Date.parse(value)
  if (!Number.isFinite(timestamp)) return null
  const canonical = new Date(timestamp).toISOString()
  return canonical === value || canonical.replace(".000Z", "Z") === value ? canonical : null
}
