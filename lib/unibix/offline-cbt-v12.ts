import "server-only"
import type { createServiceClient } from "@/lib/supabase/service"
import type { MobileIdentity } from "./identity"

type DB = ReturnType<typeof createServiceClient>
type Owner = { id: string; auth_user_id: string | null }
type Action = "offline-cbt-versions" | "offline-cbt-list" | "offline-cbt-download"
type Row = Record<string, unknown>
const source = "independently-authored-offline-practice"
const table = "unibix_offline_practice_packs"
const pageSize = 30
const queryText = /^[\p{L}\p{N} .&\x27-]{0,60}$/u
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
  return value === "offline-cbt-versions" || value === "offline-cbt-list" || value === "offline-cbt-download"
}

const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: {
  "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff",
} })
const bad = (status: number) => reply({ error: "Unable to open the offline practice library." }, status)

function card(value: unknown) {
  if (!row(value) || typeof value.id !== "string" || !packId.test(value.id) ||
      !integer(value.version, 1, 1_000_000) || !integer(value.question_count, 1, 100) ||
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
    if (action === "offline-cbt-versions") {
      const ids=input.ids
      if(!Array.isArray(ids)||!ids.length||ids.length>64||ids.some(id=>typeof id!=="string"||!packId.test(id)))return bad(400)
      const {data,error}=await db.from(table).select("id,version").eq("is_published",true).eq("provenance",source).in("id",ids)
      return error||!Array.isArray(data)?bad(503):reply(data)
    }
    if (action === "offline-cbt-list") {
      let catalogue = db.from(table).select(fields).eq("is_published", true).eq("provenance", source)
      if(input.p_max!==100)catalogue=catalogue.lte("question_count",60)
      // 1.2.9 and earlier accept only a bare list of up to 80 metadata rows.
      if (input.p_page === undefined) {
        const { data, error } = await catalogue.order("course_code").order("title").order("id").limit(80)
        if (error || !Array.isArray(data)) return bad(503)
        const cards = data.map(card)
        return cards.some(x => x === null) ? bad(503) : reply(cards)
      }
      // The queue client starts at page 0. Builds 28/29 use a cursor, send
      // p_page=1 and include p_search. Older cursor clients may omit p_search
      // on the first call. A bare page 1 must therefore serve both envelopes.
      const bare = input.p_search === undefined && input.p_after === undefined && input.p_max === undefined
      if (bare && integer(input.p_page, 0, 10_000)) {
        const index = input.p_page
        const start = index * 80
        const ordered = catalogue.order("id")
        const { data, error } = index === 1
          ? await ordered.limit(161)
          : await ordered.range(start, start + 80)
        if (error || !Array.isArray(data)) return bad(503)
        const cards = data.map(card)
        if (!cards.every(x => x !== null)) return bad(503)
        const page = index === 1 ? cards.slice(start) : cards
        const numbered = { items: page.slice(0,80), nextPage: page.length > 80 ? index+1 : null }
        if (index !== 1) return reply(numbered)
        return reply({ ...numbered, rows: cards.slice(0,pageSize),
          nextCursor: cards.length > pageSize ? cards[pageSize-1].id : null })
      }
      const { p_after: after, p_search: search = "" } = input
      if (input.p_page !== 1 || (after !== undefined && (typeof after !== "string" || !packId.test(after))) ||
          typeof search !== "string" || !queryText.test(search)) return bad(400)

      let page = catalogue
      if (typeof after === "string") page = page.gt("id", after)
      const term = search.trim()
      if (term) {
        const match = /^([a-z]{2,8})[ -]*(\d{2,4}[a-z]?)$/i.exec(term)
        const codes = new Set(match ? [term, match[1] + " " + match[2], match[1] + match[2], match[1] + "-" + match[2]] : [term])
        // queryText excludes PostgREST list grammar, escapes, and wildcard inputs.
        page = page.or(["title.ilike.%" + term + "%", ...[...codes].map(code => "course_code.ilike.%" + code + "%")].join(","))
      }
      const { data, error } = await page.order("id").limit(pageSize + 1)
      if (error || !Array.isArray(data)) return bad(503)
      const cards = data.slice(0, pageSize).map(card)
      if (!cards.every(x => x !== null)) return bad(503)
      return reply({ rows: cards, nextCursor: data.length > pageSize ? cards[cards.length - 1].id : null })
    }
    if (action !== "offline-cbt-download" || typeof input.p_id !== "string" || !packId.test(input.p_id) ||
        !integer(input.p_version, 1, 1_000_000)) return bad(400)
    const { data, error } = await db.from(table).select(fields + ",provenance,questions")
      .eq("is_published", true).eq("provenance", source).eq("id", input.p_id).eq("version", input.p_version).maybeSingle()
    if (error) return bad(503)
    if (!data) return bad(404)
    const validated = pack(data)
    if (validated && input.p_max!==100 && validated.questionCount>60) return bad(404)
    if (!validated || validated.id !== input.p_id || validated.version !== input.p_version) return bad(503)
    return reply(validated)
  } catch { return bad(503) }
}
