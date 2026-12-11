import { hasTrustedAdminRole } from "@/lib/admin-role"
import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"
import { uidPattern } from "@/lib/unibix/identity"
import { z } from "zod"

export const dynamic = "force-dynamic"
const reply = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } })
const question = z.object({
  prompt: z.string().trim().min(8).max(800),
  options: z.array(z.string().trim().min(1).max(240)).length(4)
    .refine(options => new Set(options.map(option => option.normalize("NFKC").toLowerCase())).size === 4),
  correctOption: z.number().int().min(1).max(4),
}).strict()
const payload = z.discriminatedUnion("action", [
  z.object({ action: z.literal("create"), title: z.string().trim().min(3).max(120),
    opensAt: z.string().datetime(), closesAt: z.string().datetime(), durationMinutes: z.number().int().min(1).max(60),
    questions: z.array(question).min(15).max(30),
  }).strict(),
  z.object({ action: z.literal("schedule"), id: z.string().regex(uidPattern) }).strict(),
])

export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin || request.headers.get("sec-fetch-site") === "cross-site")
    return reply({ error: "Forbidden." }, 403)
  try {
    const auth = await createClient()
    const { data: { user }, error } = await auth.auth.getUser()
    if (error || !user || user.is_anonymous || !user.email_confirmed_at || !hasTrustedAdminRole(user))
      return reply({ error: "Staff access only." }, 403)
    if (Number(request.headers.get("content-length")) > 65_536) return reply({ error: "Question file is too large." }, 413)
    const raw = await request.text()
    if (Buffer.byteLength(raw) > 65_536) return reply({ error: "Question file is too large." }, 413)
    let body: unknown
    try { body = JSON.parse(raw) } catch { return reply({ error: "Invalid challenge details." }, 400) }
    const parsed = payload.safeParse(body)
    if (!parsed.success) return reply({ error: "Check the title, dates, and 15–30 questions. Use four distinct choices and a correct option from 1 to 4." }, 400)
    const input = parsed.data
    const db = createServiceClient()
    if (input.action === "schedule") {
      const result = await db.rpc("unibix_select_weekly_round", { p_round: input.id })
      if (result.error) throw result.error
      return result.data === true ? reply({ scheduled: true })
        : reply({ error: "Choose a future draft. A scheduled challenge must finish before you can replace it." }, 409)
    }
    const opens = Date.parse(input.opensAt)
    const closes = Date.parse(input.closesAt)
    const prompts = new Set(input.questions.map(item => item.prompt.normalize("NFKC").toLowerCase().replace(/[\p{P}\s]/gu, "")))
    if (opens <= Date.now() || closes < opens + input.durationMinutes * 60_000 || prompts.has("") || prompts.size !== input.questions.length)
      return reply({ error: "Choose a future opening time, allow enough time to finish, and remove duplicate questions." }, 400)
    const result = await db.rpc("unibix_create_weekly_draft", { p_title: input.title, p_opens: input.opensAt,
      p_closes: input.closesAt, p_duration: input.durationMinutes * 60, p_questions: input.questions })
    if (result.error) throw result.error
    return reply({ id: result.data }, 201)
  } catch {
    return reply({ error: "Could not save the challenge. Reload to check whether it was saved." }, 503)
  }
}
