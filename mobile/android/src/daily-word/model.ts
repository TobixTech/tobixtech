export type WordCategory = "reflection" | "bible" | "quran"
export type DailyWord = { id: string; category: WordCategory; title: string; body: string; source: string | null; arabic: string | null }
export type DailyEntry = { day: string; word: DailyWord | null }
export type DailyPreference = { popup: boolean; seenDay: string | null }

export const categoryLabel: Record<WordCategory, string> = { reflection: "Reflection", bible: "Bible verse", quran: "Quran verse" }
export const preferenceKey = "uniBix:word-of-the-day:preference"
export const reminderRoute = "word-of-the-day"
export const reminderSchedule = [
  { name: "tuesday", weekday: 3, hour: 8, minute: 0 },
  { name: "friday", weekday: 6, hour: 8, minute: 0 },
] as const

const starter: DailyWord[] = [
  { id: "b1e00001-0000-4000-8000-000000000001", category: "reflection", title: "Begin with one thing",
    body: "Pick one thing you can finish today. Give it your attention before you ask yourself to do more.", source: null, arabic: null },
  { id: "b1e00001-0000-4000-8000-000000000002", category: "bible", title: "A place to turn",
    body: "God is our refuge and strength, a very present help in trouble.", source: "Psalm 46:1 · World English Bible", arabic: null },
  { id: "b1e00001-0000-4000-8000-000000000003", category: "quran", title: "Ease with hardship",
    body: "Indeed, with hardship comes ease.", source: "Quran 94:5 · English rendering", arabic: "فَإِنَّ مَعَ الْعُسْرِ يُسْرًا" },
  { id: "b1e00001-0000-4000-8000-000000000004", category: "reflection", title: "Make room for rest",
    body: "Take a real break when your attention fades. Then return to one clear task instead of trying to recover the whole day at once.", source: null, arabic: null },
  { id: "b1e00001-0000-4000-8000-000000000005", category: "bible", title: "Encourage someone",
    body: "Therefore exhort one another, and build each other up, even as you also do.", source: "1 Thessalonians 5:11 · World English Bible", arabic: null },
  { id: "b1e00001-0000-4000-8000-000000000006", category: "quran", title: "Ask for knowledge",
    body: "My Lord, increase me in knowledge.", source: "Quran 20:114 · excerpt · English rendering", arabic: "رَبِّ زِدْنِي عِلْمًا" },
]

const dayPattern = /^\d{4}-\d{2}-\d{2}$/
const uid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i
const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value)
const bounded = (value: unknown, max: number): value is string =>
  typeof value === "string" && !!value.trim() && value.length <= max && !/[\x00-\x08\x0b-\x1f\x7f\u202a-\u202e\u2066-\u2069]/u.test(value)

export function lagosDay(now = Date.now()) { return new Date(now + 3_600_000).toISOString().slice(0, 10) }

export function starterWord(day: string): DailyEntry {
  const offset = Math.floor((Date.parse(day) - Date.UTC(2026, 0, 1)) / 86_400_000)
  const index = Number.isFinite(offset) ? (offset % starter.length + starter.length) % starter.length : 0
  return { day, word: starter[index] }
}

export function parseDailyEntry(value: unknown): DailyEntry | null {
  if (!record(value) || typeof value.day !== "string" || !dayPattern.test(value.day)) return null
  if (value.word === null) return { day: value.day, word: null }
  const word = value.word
  if (!record(word) || typeof word.id !== "string" || !uid.test(word.id) ||
      (word.category !== "reflection" && word.category !== "bible" && word.category !== "quran") ||
      !bounded(word.title, 90) || !bounded(word.body, 1000) ||
      (word.source === null ? word.category !== "reflection" : !bounded(word.source, 160)) ||
      (word.category === "quran" ? !bounded(word.arabic, 800) : word.arabic !== null)) return null
  return { day: value.day, word: {
    id: word.id, category: word.category, title: word.title, body: word.body,
    source: typeof word.source === "string" ? word.source : null, arabic: typeof word.arabic === "string" ? word.arabic : null,
  } }
}

export function parsePreference(value: string | null): DailyPreference {
  try {
    const parsed: unknown = JSON.parse(value ?? "null")
    if (record(parsed) && typeof parsed.popup === "boolean") return {
      popup: parsed.popup,
      seenDay: typeof parsed.seenDay === "string" && dayPattern.test(parsed.seenDay) ? parsed.seenDay : null,
    }
  } catch {}
  return { popup: true, seenDay: null }
}

export function shouldShowDailyWord(preference: DailyPreference, entry: DailyEntry) {
  return preference.popup && preference.seenDay !== entry.day && entry.word !== null
}
