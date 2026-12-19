import { z } from "zod"
import { hasTrustedAdminRole } from "@/lib/admin-role"
import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"
import { wordCategories } from "@/lib/unibix/daily-word"

export const dynamic = "force-dynamic"
const pageSize = 30
const headers = { "Cache-Control": "private, no-store" }
const reply = (body: object, status = 200) => Response.json(body, { status, headers })
const columns = "id,category,title,body,source,arabic,publish_on,published,revision"
const text = (min: number, max: number) => z.string().trim().min(min).max(max)
  .refine(value => !/[\x00-\x08\x0b-\x1f\x7f\u202a-\u202e\u2066-\u2069]/u.test(value))
const validDate = z.string().date().nullable()
const fields = z.object({
  category: z.enum(wordCategories), title: text(2,90), body: text(5,1000),
  source: text(3,160).nullable(), arabic: text(3,800).refine(value => /\p{Script=Arabic}/u.test(value)).nullable(),
  publish_on: validDate, published: z.boolean(),
})
const edit = fields.extend({ id: z.string().uuid(), revision: z.number().int().min(1).max(2_000_000_000) }).strict()

async function isStaff() {
  const auth = await createClient()
  const { data: { user }, error } = await auth.auth.getUser()
  return !error && user && !user.is_anonymous && !!user.email_confirmed_at && hasTrustedAdminRole(user)
}

export async function GET(request: Request) {
  try {
    if (!await isStaff()) return reply({ error: "Staff access only." }, 403)
    const offset = Number(new URL(request.url).searchParams.get("offset") ?? 0)
    if (!Number.isSafeInteger(offset) || offset < 0 || offset > 30_000 || offset % pageSize)
      return reply({ error: "Invalid page." }, 400)
    const { data, error } = await createServiceClient().from("unibix_daily_words").select(columns)
      .order("created_at", { ascending: false }).order("id").range(offset, offset + pageSize)
    if (error) throw error
    return reply({ items: data.slice(0, pageSize), nextOffset: data.length > pageSize ? offset + pageSize : null })
  } catch {
    return reply({ error: "Could not load entries." }, 503)
  }
}

export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin || request.headers.get("sec-fetch-site") === "cross-site")
    return reply({ error: "Forbidden." }, 403)
  try {
    if (!await isStaff()) return reply({ error: "Staff access only." }, 403)
    if (Number(request.headers.get("content-length")) > 8192) return reply({ error: "Entry is too large." }, 413)
    const raw = await request.text()
    if (Buffer.byteLength(raw) > 8192) return reply({ error: "Entry is too large." }, 413)
    let value: unknown
    try { value = JSON.parse(raw) } catch { return reply({ error: "Invalid entry." }, 400) }
    const updating = !!value && typeof value === "object" && Object.hasOwn(value, "id")
    const record = fields.safeParse(value)
    const existing = updating ? edit.safeParse(value) : null
    if (!record.success || (existing && !existing.success)) return reply({ error: "Check the title, text, source, and date." }, 400)
    const entry = record.data
    if ((entry.category !== "reflection" && !entry.source) || ((entry.category === "quran") !== Boolean(entry.arabic)))
      return reply({ error: "Enter a source for each verse and Arabic text for a Quran verse. Put the English translation in the text field." }, 400)
    const db = createServiceClient()
    const result = existing?.success
      ? await db.from("unibix_daily_words").update({ ...entry, revision: existing.data.revision + 1 })
        .eq("id", existing.data.id).eq("revision", existing.data.revision).select(columns).maybeSingle()
      : await db.from("unibix_daily_words").insert(entry).select(columns).single()
    if (result.error?.code === "23505") return reply({ error: "That date already has a published entry." }, 409)
    if (result.error) throw result.error
    if (!result.data) return reply({ error: "This entry changed. Reload before saving again." }, 409)
    return reply({ item: result.data }, updating ? 200 : 201)
  } catch {
    return reply({ error: "Could not save the entry. Refresh before retrying." }, 503)
  }
}
