import { z } from "zod"
import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"
import { hasTrustedAdminRole } from "@/lib/admin-role"

export const dynamic = "force-dynamic"
const respond = (data: unknown, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } })
async function isAdmin() {
  const auth = await createClient()
  const { data: { user }, error } = await auth.auth.getUser()
  return !error && user && !user.is_anonymous && user.email_confirmed_at && hasTrustedAdminRole(user)
}
const input = z.object({
  title: z.string().trim().min(4).max(120),
  slug: z.string().regex(/^[a-z0-9][a-z0-9-]{2,79}$/),
  opensAt: z.string().datetime({offset:true}),
  closesAt: z.string().datetime({offset:true}),
  duration: z.number().int().min(1).max(60),
  total: z.number().int().min(15).max(30),
  examIds: z.array(z.string().uuid()).min(1).max(10).refine(ids => new Set(ids).size === ids.length),
}).strict()

export async function GET() {
  if (!(await isAdmin())) return respond({error:"Staff access required."}, 403)
  const db = createServiceClient()
  const [exams, drafts] = await Promise.all([
    db.from("practice_exams")
      .select("id,course_code,title,department,level,total_questions")
      .in("school",["Federal University Oye-Ekiti (FUOYE)","FUOYE"])
      .eq("published",true).eq("is_frozen",false).gt("total_questions",0)
      .order("course_code").order("title").order("id"),
    db.from("unibix_cbt_rounds")
      .select("id,title,slug,opens_at,closes_at,duration_seconds,unibix_cbt_round_questions(count)")
      .eq("state","draft").order("opens_at",{ascending:false}).limit(30),
  ])
  if (exams.error || drafts.error) return respond({error:"Could not load the exam bank and drafts."},503)
  return respond({exams: exams.data, drafts: drafts.data})
}

export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin || request.headers.get("sec-fetch-site") === "cross-site")
    return respond({error:"Forbidden."},403)
  if (!(await isAdmin())) return respond({error:"Staff access required."},403)
  const reader = request.body?.getReader()
  if (!reader) return respond({error:"Check the challenge details."},400)
  const decoder = new TextDecoder("utf-8",{fatal:true})
  let size = 0, body = ""
  let value: unknown
  try {
    for (;;) {
      const next = await reader.read()
      if (next.done) break
      size += next.value.byteLength
      if (size > 4096) { await reader.cancel(); return respond({error:"Request too large."},413) }
      body += decoder.decode(next.value,{stream:true})
    }
    value = JSON.parse(body + decoder.decode())
  } catch { return respond({error:"Check the challenge details."},400) }
  const parsed = input.safeParse(value)
  if (!parsed.success) return respond({error:"Check the title, slug, dates, question total and selected exams."},400)
  const d = parsed.data
  if (Date.parse(d.closesAt)-Date.parse(d.opensAt) < d.duration*60000)
    return respond({error:"The date window must cover at least the full test duration."},400)
  const db = createServiceClient()
  const { data, error } = await db.rpc("unibix_cbt_create_bank_draft",{
    p_slug:d.slug,p_title:d.title,p_opens_at:d.opensAt,p_closes_at:d.closesAt,
    p_duration:d.duration*60,p_exam_ids:d.examIds,p_total:d.total,
  })
  if (error) {
    const errors: Record<string,string> = {
      invalid_bank_draft:"Check the challenge details.",
      invalid_bank_sources:"One of the selected exams is no longer available for this challenge.",
      not_enough_distinct_bank_questions:"At least one exam has too few distinct questions for its share. Lower the total or choose a different exam.",
      bank_draft_slug_taken:"That draft slug already exists. Check the saved drafts or use a new slug.",
    }
    if (Object.hasOwn(errors,error.message)) return respond({error:errors[error.message]},409)
    return respond({error:"Could not confirm the save. Refresh the draft list before retrying."},503)
  }
  return respond(data,201)
}
