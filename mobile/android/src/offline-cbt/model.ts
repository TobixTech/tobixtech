export type OfflineCbtAction = "offline-cbt-versions" | "offline-cbt-list" | "offline-cbt-download"
export type OfflineCbtRequest = (action: OfflineCbtAction, args?: Record<string, unknown>, signal?: AbortSignal) => Promise<unknown>

export const MAX_PACKS = 64
export const MAX_QUESTIONS = 100
export const MAX_PACK_BYTES = 86_000
// Keep the account cache below the Android SQLite cursor window limit.
const MAX_CACHE_BYTES = 1_500_000

export type PracticeCard = {
  id: string; version: number; code: string; title: string; summary: string; questionCount: number
}
export type PracticeQuestion = { id: string; prompt: string; choices: [string, string, string, string]; answer: number; explanation: string }
export type PracticePack = PracticeCard & { kind: "offline-practice"; questions: PracticeQuestion[] }
export type PracticeProgress = { cursor: number; answers: Record<string, number>; finished: boolean }
export type SavedPractice = { pack: PracticePack; progress: PracticeProgress }

const row = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value)
const packId = /^[a-z0-9](?:[a-z0-9-]{0,78}[a-z0-9])?$/
const questionId = /^q[a-z0-9-]{0,30}$/
const control = /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f\u202a-\u202e\u2066-\u2069]/u
const string = (value: unknown, min: number, max: number): value is string =>
  typeof value === "string" && value.trim().length >= min && value.length <= max && !control.test(value)
const integer = (value: unknown, min: number, max: number): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= min && value <= max

export function byteCount(value: string) {
  let bytes = 0
  for (const c of value) {
    const point = c.codePointAt(0) ?? 0
    bytes += point <= 0x7f ? 1 : point <= 0x7ff ? 2 : point <= 0xffff ? 3 : 4
  }
  return bytes
}

export function validPackId(value: unknown): value is string {
  return typeof value === "string" && packId.test(value)
}

export function normalizePracticeAccount(value: unknown): string | null {
  if (typeof value !== "string") return null
  const email = value.trim().toLowerCase()
  return email.length <= 254 && /^[^\s@\x00-\x1f]+@[^\s@.\x00-\x1f]+(?:\.[^\s@.\x00-\x1f]+)+$/.test(email) ? email : null
}

export function parsePracticeCard(value: unknown): PracticeCard | null {
  if (!row(value) || !validPackId(value.id) || !integer(value.version, 1, 1_000_000) ||
      !string(value.code, 1, 25) || !/^[A-Z0-9][A-Z0-9 -]*$/i.test(value.code) ||
      !string(value.title, 1, 140) || !string(value.summary, 0, 1000) ||
      !integer(value.questionCount, 1, MAX_QUESTIONS)) return null
  return { id: value.id, version: value.version, code: value.code.trim(), title: value.title.trim(),
    summary: value.summary.trim(), questionCount: value.questionCount }
}

export function parsePracticeCatalog(value: unknown): PracticeCard[] | null {
  if (!Array.isArray(value) || value.length > 80) return null
  const ids = new Set<string>()
  const cards: PracticeCard[] = []
  for (const entry of value) {
    const item = parsePracticeCard(entry)
    if (!item || ids.has(item.id)) return null
    cards.push(item)
    ids.add(item.id)
  }
  return cards
}

export type PracticeCataloguePage = { rows: PracticeCard[]; nextCursor: string | null; legacy: boolean }

export function cleanPracticeSearch(value: string) {
  return value.replace(/[^\p{L}\p{N} .&'-]/gu, "").slice(0,60)
}

export function parsePracticeCataloguePage(value: unknown, after?: string, search = ""): PracticeCataloguePage | null {
  if (Array.isArray(value)) {
    // Transitional fallback while the paired website change isn't deployed.
    if (after !== undefined) return null
    const legacy = parsePracticeCatalog(value)
    const key = search.toLowerCase().replace(/[ -]/g, "")
    return legacy && { rows: legacy.filter(card => (card.code + " " + card.title).toLowerCase().replace(/[ -]/g, "").includes(key)),
      nextCursor: null, legacy: true }
  }
  if (!row(value)) return null
  const records = parsePracticeCatalog(value.rows)
  if (!records || records.length > 30 || records.some(card => card.id === after)) return null
  const cursor = value.nextCursor
  if (cursor !== null && (!validPackId(cursor) || records.length !== 30 || records[29].id !== cursor)) return null
  return { rows: records, nextCursor: cursor, legacy: false }
}

export const practiceCourseKey = (code: string) => code.toUpperCase().replace(/[^A-Z0-9]/g, "")

export async function findCoursePracticePacks(request: OfflineCbtRequest, courseCode: string, signal: AbortSignal) {
  const code = practiceCourseKey(courseCode)
  const search = cleanPracticeSearch(courseCode.trim())
  if (!code || !search) return { matches: [], legacy: false }
  const matches: PracticeCard[] = []
  let after: string | undefined
  for (let index = 0; index < 50; index++) {
    if (signal.aborted) throw new Error("Catalogue request cancelled")
    const raw = await request("offline-cbt-list", { p_page: 1, p_search: search, ...(after ? { p_after: after } : {}) }, signal)
    const page = parsePracticeCataloguePage(raw, after, search)
    if (!page || (after && page.nextCursor && page.nextCursor <= after)) throw new Error("Invalid course catalogue")
    matches.push(...page.rows.filter(pack => practiceCourseKey(pack.code) === code))
    if (!page.nextCursor) return { matches, legacy: page.legacy }
    after = page.nextCursor
  }
  throw new Error("Course catalogue exceeds the request limit")
}

export function parsePracticePack(value: unknown): PracticePack | null {
  const meta = parsePracticeCard(value)
  if (!meta || !row(value) || value.kind !== "offline-practice" || !Array.isArray(value.questions) ||
      value.questions.length !== meta.questionCount) return null
  const ids = new Set<string>(), prompts = new Set<string>()
  const questions: PracticeQuestion[] = []
  for (const q of value.questions) {
    if (!row(q) || typeof q.id !== "string" || !questionId.test(q.id) || ids.has(q.id) ||
        !string(q.prompt, 8, 2400) || !string(q.explanation, 8, 2400) ||
        !Array.isArray(q.choices) || q.choices.length !== 4 ||
        !q.choices.every(c => string(c, 1, 480)) || !integer(q.answer, 0, 3)) return null
    const choices = q.choices.map(c => c.trim()) as PracticeQuestion["choices"]
    if (new Set(choices.map(c => c.normalize("NFKC").toLowerCase())).size !== 4) return null
    const prompt = q.prompt.trim()
    const stamp = prompt.normalize("NFKC").toLowerCase().replace(/[\s\p{P}]+/gu, "")
    if (!stamp || prompts.has(stamp)) return null
    ids.add(q.id); prompts.add(stamp)
    questions.push({ id: q.id, prompt, choices, answer: q.answer, explanation: q.explanation.trim() })
  }
  const packed: PracticePack = { ...meta, kind: "offline-practice", questions }
  return byteCount(JSON.stringify(packed)) <= MAX_PACK_BYTES ? packed : null
}

export function newPracticeProgress(): PracticeProgress {
  return { cursor: 0, answers: {}, finished: false }
}

function cleanProgress(pack: PracticePack, value: unknown): PracticeProgress {
  if (!row(value) || typeof value.finished !== "boolean" || !integer(value.cursor, 0, pack.questionCount - 1) || !row(value.answers)) return newPracticeProgress()
  const answers: Record<string, number> = {}
  for (const q of pack.questions) {
    if (Object.hasOwn(value.answers, q.id) && integer(value.answers[q.id], 0, 3)) answers[q.id] = value.answers[q.id] as number
  }
  if (value.finished && Object.keys(answers).length === 0) return newPracticeProgress()
  return { cursor: value.cursor, answers, finished: value.finished }
}

export function decodePracticeCache(raw: string | null): SavedPractice[] {
  if (!raw || raw.length > MAX_CACHE_BYTES || byteCount(raw) > MAX_CACHE_BYTES) return []
  try {
    const data: unknown = JSON.parse(raw)
    if (!Array.isArray(data) || data.length > MAX_PACKS) return []
    const seen = new Set<string>()
    return data.flatMap(entry => {
      if (!row(entry)) return []
      const pack = parsePracticePack(entry.pack)
      if (!pack || seen.has(pack.id)) return []
      seen.add(pack.id)
      return [{ pack, progress: cleanProgress(pack, entry.progress) }]
    })
  } catch { return [] }
}

export function withDownloadedPack(current: SavedPractice[], downloaded: PracticePack): SavedPractice[] {
  const pack = parsePracticePack(downloaded)
  if (!pack) throw new Error("Invalid practice pack")
  const old = current.find(saved => saved.pack.id === pack.id)
  if (old && old.pack.version >= pack.version) {
    if (old.pack.version === pack.version && JSON.stringify(old.pack) !== JSON.stringify(pack)) throw new Error("Conflicting practice pack version")
    return current
  }
  if (old?.progress && !old.progress.finished && Object.keys(old.progress.answers).length) {
    throw new Error("Finish or restart the saved practice before updating it")
  }
  const next = [{ pack, progress: newPracticeProgress() }, ...current.filter(saved => saved.pack.id !== pack.id)]
  if (next.length > MAX_PACKS || byteCount(JSON.stringify(next)) > MAX_CACHE_BYTES) throw new Error("Offline practice storage is full")
  return next
}

/** Read feedback only for a locally committed answer (or completed review). */
export function practiceFeedback(saved: SavedPractice, questionId: string) {
  const question = saved.pack.questions.find(q => q.id === questionId)
  if (!question) return null
  const selected = Object.hasOwn(saved.progress.answers, questionId) ? saved.progress.answers[questionId] : undefined
  if (selected === undefined && !saved.progress.finished) return null
  return { selected, correct: question.answer, explanation: question.explanation }
}

export type PracticeChange = { type: "select"; questionId: string; choice: number } |
  { type: "move"; cursor: number } | { type: "finish" } | { type: "restart" }
export function updatePractice(saved: SavedPractice, change: PracticeChange): SavedPractice {
  const { pack, progress } = saved
  if (change.type === "restart") return { pack, progress: newPracticeProgress() }
  if (progress.finished) return saved
  if (change.type === "select" && integer(change.choice, 0, 3) && pack.questions[progress.cursor]?.id === change.questionId &&
      !Object.hasOwn(progress.answers, change.questionId)) {
    return { pack, progress: { ...progress, answers: { ...progress.answers, [change.questionId]: change.choice } } }
  }
  if (change.type === "move" && integer(change.cursor, 0, pack.questionCount - 1)) {
    return { pack, progress: { ...progress, cursor: change.cursor } }
  }
  if (change.type === "finish" && Object.keys(progress.answers).length) {
    return { pack, progress: { ...progress, finished: true, cursor: 0 } }
  }
  return saved
}

export function practiceScore(saved: SavedPractice) {
  const answered = saved.pack.questions.filter(q => Object.hasOwn(saved.progress.answers, q.id)).length
  const correct = saved.pack.questions.filter(q => saved.progress.answers[q.id] === q.answer).length
  return { correct, answered, total: saved.pack.questionCount,
    percent: Math.round(correct / saved.pack.questionCount * 100) }
}
