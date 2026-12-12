export const wordCategories = ["reflection", "bible", "quran"] as const
export const wordCategoryNames = { reflection: "Reflection", bible: "Bible verse", quran: "Quran verse" } as const

export function lagosDay(now = Date.now()) {
  return new Date(now + 3_600_000).toISOString().slice(0, 10)
}
