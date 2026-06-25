import { scryptSync, randomBytes, timingSafeEqual } from "node:crypto"

/**
 * Lightweight email + PIN auth for hostel listers, layered on top of the
 * existing `partner_token` system. A lister first validates their profile by
 * setting a PIN against their email; subsequent visits log in with email+PIN.
 *
 * PINs are 4-6 digits, hashed with scrypt (salt:hash hex). We never store the
 * raw PIN. This is deliberately self-contained (Node crypto only) so it needs
 * no extra dependencies.
 */

export function hashPin(pin: string): string {
  const salt = randomBytes(16).toString("hex")
  const derived = scryptSync(pin, salt, 64).toString("hex")
  return `${salt}:${derived}`
}

export function verifyPin(pin: string, stored: string | null | undefined): boolean {
  if (!stored || !stored.includes(":")) return false
  const [salt, hash] = stored.split(":")
  try {
    const derived = scryptSync(pin, salt, 64)
    const hashBuf = Buffer.from(hash, "hex")
    if (hashBuf.length !== derived.length) return false
    return timingSafeEqual(hashBuf, derived)
  } catch {
    return false
  }
}

export function isValidPin(pin: unknown): pin is string {
  return typeof pin === "string" && /^\d{4,6}$/.test(pin)
}

export function isValidEmail(email: unknown): email is string {
  return typeof email === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

export function normaliseEmail(email: string): string {
  return email.trim().toLowerCase()
}
