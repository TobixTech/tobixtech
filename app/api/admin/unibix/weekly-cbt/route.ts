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
const draft = z.object({ title: z.string().trim().min(3).max(120),
  opensAt: z.string().datetime(), closesAt: z.string().datetime(), durationMinutes: z.number().int().min(1).max(60),
  questions: z.array(question).min(15).max(30),
})
const id = z.string().regex(uidPattern)
const revision = z.number().int().min(1).max(1_000_000)
const lifecycleError = new Map<string,[string,number]>([
  ["round_not_found",["Challenge not found.",404]],
  ["stale_round_revision",["This challenge changed. Reload before trying again.",409]],
  ["round_not_unschedulable",["Only a scheduled challenge that has not opened can be cancelled.",409]],
  ["round_has_attempts",["Students have attempted this challenge. Its history cannot be cancelled or archived.",409]],
  ["round_not_archivable",["Only unselected private drafts without attempts can be archived.",409]],
  ["round_not_restorable",["Only archived private drafts can be restored.",409]],
  ["round_not_schedulable",["Choose a future draft that is not archived. The current scheduled round must finish or be cancelled first.",409]],
  ["invalid_round_action",["Invalid challenge action.",400]],
  ["round_not_endable",["Only the selected running challenge can be ended early. Refresh its current status.",409]],
  ["round_pause_not_allowed",["Only the selected running challenge can be paused.",409]],
  ["round_resume_not_allowed",["Only a currently paused challenge can be resumed.",409]],
  ["round_reopen_not_allowed",["Only an elapsed, unreviewed challenge can reopen. The new window must fit the full attempt duration.",409]],
  ["round_review_locked",["This challenge already has released standings or a reward and cannot be reopened.",409]],
])
const payload = z.discriminatedUnion("action", [
  draft.extend({ action: z.literal("create") }).strict(),
  draft.extend({ action: z.literal("edit"), id, revision }).strict(),
  z.object({ action: z.literal("read"), id }).strict(),
  z.object({ action: z.literal("schedule"), id, revision }).strict(),
  z.object({ action: z.literal("unschedule"), id, revision }).strict(),
  z.object({ action: z.literal("archive"), id, revision }).strict(),
  z.object({ action: z.literal("restore"), id, revision }).strict(),
  z.object({ action: z.literal("end"), id, revision, confirm:z.literal(true) }).strict(),
  z.object({ action:z.literal("pause"),id,revision,confirm:z.literal(true) }).strict(),
  z.object({ action:z.literal("resume"),id,revision,confirm:z.literal(true) }).strict(),
  z.object({ action:z.literal("reopen"),id,revision,confirm:z.literal(true),minutes:z.number().int().min(1).max(60) }).strict(),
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
    if (!parsed.success) return reply({ error: "Check the challenge details. Reload to get the latest draft revision before scheduling or changing its status." }, 400)
    const input = parsed.data
    const db = createServiceClient()
    if(input.action==="read"||input.action==="edit"){
      const builder=await db.rpc("unibix_cbt_builder_read",{p_round:input.id})
      if(builder.error)throw builder.error
      if(builder.data)return reply({error:"Use the question-bank builder to open or edit this draft."},409)
    }
    if(input.action==="pause"||input.action==="resume"||input.action==="reopen"){
      const result=await db.rpc("unibix_cbt_pause_manage",{p_actor:user.id,p_round:input.id,p_revision:input.revision,p_action:input.action,p_minutes:input.action==="reopen"?input.minutes:null})
      if(result.error){const known=result.error.code==="P0001"?lifecycleError.get(result.error.message):undefined;if(known)return reply({error:known[0]},known[1]);throw result.error}
      return result.data?reply({round:result.data}):reply({error:"Could not verify challenge status. Refresh before retrying."},409)
    }
    if(input.action==="schedule"||input.action==="unschedule"||input.action==="archive"||input.action==="restore"||input.action==="end"){
      const args={p_round:input.id,p_revision:input.revision}
      const result=input.action==="schedule"
        ? await db.rpc("unibix_cbt_schedule_round",args)
        : input.action==="end" ? await db.rpc("unibix_cbt_end_round",args)
        : await db.rpc("unibix_cbt_manage_round",{...args,p_action:input.action})
      if(result.error){
        const known=result.error.code==="P0001"?lifecycleError.get(result.error.message):undefined
        if(known)return reply({error:known[0]},known[1])
        throw result.error
      }
      if(!result.data)return reply({error:"Challenge status could not be confirmed. Reload before retrying."},409)
      return reply({round:result.data})
    }
    if (input.action === "read") {
      const round = await db.from("unibix_cbt_rounds")
        .select("id,title,opens_at,closes_at,duration_seconds,draft_revision").eq("id", input.id).eq("state", "draft").is("archived_at",null).maybeSingle()
      if (round.error) throw round.error
      if (!round.data) return reply({ error: "Only draft challenges can be edited." }, 409)
      const bank = await db.from("unibix_cbt_round_questions")
        .select("prompt,options,correct_option").eq("round_id", input.id).order("position").limit(30)
      if (bank.error) throw bank.error
      return reply({ draft: { ...round.data, questions: bank.data.map(item => ({
        prompt: item.prompt, options: item.options, correctOption: item.correct_option,
      })) } })
    }
    const opens = Date.parse(input.opensAt)
    const closes = Date.parse(input.closesAt)
    const prompts = new Set(input.questions.map(item => item.prompt.normalize("NFKC").toLowerCase().replace(/[\p{P}\s]/gu, "")))
    if (opens <= Date.now() || closes < opens + input.durationMinutes * 60_000 || prompts.has("") || prompts.size !== input.questions.length)
      return reply({ error: "Choose a future opening time, allow enough time to finish, and remove duplicate questions." }, 400)
    const args = { p_title: input.title, p_opens: input.opensAt,
      p_closes: input.closesAt, p_duration: input.durationMinutes * 60, p_questions: input.questions }
    if (input.action === "edit") {
      const result = await db.rpc("unibix_update_weekly_draft", { ...args, p_round: input.id, p_revision: input.revision })
      if (result.error) throw result.error
      return result.data === true ? reply({ id: input.id })
        : reply({ error: "This draft changed or was scheduled. Open it again before editing." }, 409)
    }
    const result = await db.rpc("unibix_create_weekly_draft", args)
    if (result.error) throw result.error
    return reply({ id: result.data }, 201)
  } catch {
    return reply({ error: "Could not save the challenge. Reload to check whether it was saved." }, 503)
  }
}
