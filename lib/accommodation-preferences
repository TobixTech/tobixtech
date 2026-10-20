export type AccommodationPreferences = {
  budgetMin?: number
  budgetMax?: number
  roomType?: string
  area?: string
  campus?: "oye" | "ikole"
  amenities?: string[]
}

const PREFERENCES_KEY = "tbx_accommodation_preferences_v1"

export function getAccommodationPreferences(): AccommodationPreferences | null {
  if (typeof window === "undefined") return null
  try {
    const stored = window.localStorage.getItem(PREFERENCES_KEY)
    if (!stored) return null
    const value: unknown = JSON.parse(stored)
    if (!value || typeof value !== "object" || Array.isArray(value)) return null
    const record = value as Record<string, unknown>
    const budgetMin = typeof record.budgetMin === "number" && Number.isFinite(record.budgetMin) ? record.budgetMin : undefined
    const budgetMax = typeof record.budgetMax === "number" && Number.isFinite(record.budgetMax) ? record.budgetMax : undefined
    return {
      budgetMin,
      budgetMax,
      roomType: typeof record.roomType === "string" ? record.roomType : undefined,
      area: typeof record.area === "string" ? record.area : undefined,
      campus: record.campus === "oye" || record.campus === "ikole" ? record.campus : undefined,
      amenities: Array.isArray(record.amenities) ? record.amenities.filter((item): item is string => typeof item === "string") : [],
    }
  } catch {
    return null
  }
}

export function saveAccommodationPreferences(preferences: AccommodationPreferences) {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(PREFERENCES_KEY, JSON.stringify(preferences))
  } catch {
    // Browsing remains available if this browser blocks local storage.
  }
}
