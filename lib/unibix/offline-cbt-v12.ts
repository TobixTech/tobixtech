import "server-only"
import type { createServiceClient } from "@/lib/supabase/service"
import type { MobileIdentity } from "./identity"

type DB = ReturnType<typeof createServiceClient>
type Owner = { id: string; auth_user_id: string | null }
type Action = "offline-cbt-list" | "offline-cbt-download"
type Row = Record<string, unknown>
const source = "independently-authored-offline-practice"
const table = "unibix_offline_practice_packs"
const fields = "id,version,course_code,title,summary,question_count"
const packId = /^[a-z0-9](?:[a-z0-9-]{0,78}[a-z0-9])?$/
const questionId = /^q[a-z0-9-]{0,30}$/
const uid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i
const control = /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f\u202a-\u202e\u2066-\u2069]/u
const row = (value: unknown): value is Row => !!value && typeof value === "object" && !Array.isArray(value)
const string = (value: unknown, min: number, max: number): value is string =>
  typeof value === "string" && value.trim().length >= min && value.length <= max && !control.test(value)
const integer = (value: unknown, min: number, max: number): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= min && value <= max

export function isOfflineCbtAction(value: unknown): value is Action {
  return value === "offline-cbt-list" || value === "offline-cbt-download"
}

const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: {
  "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff",
} })
const bad = (status: number) => reply({ error: "Unable to open the offline practice library." }, status)

function card(value: unknown) {
  if (!row(value) || typeof value.id !== "string" || !packId.test(value.id) ||
      !integer(value.version, 1, 1_000_000) || !integer(value.question_count, 1, 60) ||
      !string(value.course_code, 1, 25) || !/^[A-Z0-9][A-Z0-9 -]*$/i.test(value.course_code) ||
      !string(value.title, 1, 140) || !string(value.summary, 0, 1000)) return null
  return { id: value.id, version: value.version, code: value.course_code.trim(), title: value.title.trim(),
    summary: value.summary.trim(), questionCount: value.question_count }
}

function pack(value: unknown) {
  const meta = card(value)
  if (!meta || !row(value) || value.provenance !== source || !Array.isArray(value.questions) ||
      value.questions.length !== meta.questionCount) return null
  const seen = new Set<string>(), prompts = new Set<string>()
  const questions = []
  for (const q of value.questions) {
    if (!row(q) || typeof q.id !== "string" || !questionId.test(q.id) || seen.has(q.id) ||
        !string(q.prompt, 8, 2400) || !string(q.explanation, 8, 2400) ||
        !Array.isArray(q.choices) || q.choices.length !== 4 || !q.choices.every(v => string(v, 1, 480)) ||
        !integer(q.answer, 0, 3)) return null
    const choices = q.choices.map(v => v.trim())
    if (new Set(choices.map(v => v.normalize("NFKC").toLowerCase())).size !== 4) return null
    const prompt = q.prompt.trim(), stamp = prompt.normalize("NFKC").toLowerCase().replace(/[\s\p{P}]+/gu, "")
    if (!stamp || prompts.has(stamp)) return null
    seen.add(q.id); prompts.add(stamp)
    questions.push({ id: q.id, prompt, choices, answer: q.answer, explanation: q.explanation.trim() })
  }
  const data = { ...meta, kind: "offline-practice", questions }
  return Buffer.byteLength(JSON.stringify(data)) <= 86_000 ? data : null
}

/**
 * Dedicated practice-only pool. Official attempts, question tables, and scores are never read.
 * Caller MUST supply a fresh verified UniBix school identity and its server-fetched owned profile.
 */
export async function offlineCbtApi(db: DB, identity: MobileIdentity, owner: Owner, action: Action, input: Row) {
  if (!identity || !uid.test(identity.userId) || !owner || owner.auth_user_id !== identity.userId) return bad(403)
  if (process.env.UNIBIX_OFFLINE_CBT_ENABLED !== "1") return bad(503)
  try {
    if (action === "offline-cbt-list") {
      const paged = input.p_page !== undefined
      if (paged && !integer(input.p_page, 0, 10000)) return bad(400)
      const start = paged ? Number(input.p_page) * 80 : 0
      const { data, error } = await db.from(table).select(fields).eq("is_published", true).eq("provenance", source)
        .order("course_code").order("title").order("id").range(start, start + (paged ? 80 : 79))
      if (error || !Array.isArray(data)) return bad(503)
      const cards = data.map(card)
      if (cards.some(x => x === null)) return bad(503)
      return paged ? reply({ items: cards.slice(0,80), nextPage: cards.length > 80 ? Number(input.p_page)+1 : null }) : reply(cards)
    }
    if (action !== "offline-cbt-download" || typeof input.p_id !== "string" || !packId.test(input.p_id) ||
        !integer(input.p_version, 1, 1_000_000)) return bad(400)
    const { data, error } = await db.from(table).select(fields + ",provenance,questions")
      .eq("is_published", true).eq("provenance", source).eq("id", input.p_id).eq("version", input.p_version).maybeSingle()
    if (error) return bad(503)
    if (!data) return bad(404)
    const validated = pack(data)
    if (!validated || validated.id !== input.p_id || validated.version !== input.p_version) return bad(503)
    return reply(validated)
  } catch { return bad(503) }
}

