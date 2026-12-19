import "server-only"
import type { SupabaseClient } from "@supabase/supabase-js"

type Kind = "set" | "post" | "result"
type Status = "accepted" | "unregistered" | "not_sent" | "unknown" | "skipped"
type Notice = { title: string; body: string; route: "cbt" }
type Sender = ((token: string, notice: Notice) => Promise<{status: "accepted" | "unregistered" | "retry" | "misconfigured" | "rejected"}>) &
  { canAuthenticate: () => Promise<boolean> }
type Job = {event_id: string; device_id: string; claim_id: string}
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i
const tokenPattern = /^[A-Za-z0-9_:-]{40,512}$/

// Generic lock-screen text. No score, student's name, account ID or attempt ID.
// Titles are fixed to avoid injecting user-supplied post text into a push alert.
const notices: Record<Kind, Notice> = {
  set: { title: "New CBT practice sets", body: "Open UniBix to see the latest practice sets.", route: "cbt" },
  post: { title: "New CBT announcement", body: "Open UniBix to read the latest CBT announcement.", route: "cbt" },
  result: { title: "Your CBT result is ready", body: "Sign in to UniBix to review your result.", route: "cbt" },
}

function job(value: unknown): value is Job {
  const x = value as Partial<Job> | null
  return !!x && [x.event_id,x.device_id,x.claim_id].every(a => typeof a==="string" && uuid.test(a))
}
function noticeFor(x: unknown): Notice | null {
  return x==="set" || x==="post" || x==="result" ? notices[x] : null
}

export async function dispatchCbtPushBatch(db: Pick<SupabaseClient, "rpc">, send: Sender, cutoff?: string) {
  // Independent per-feature rollout switches live in the cron entrypoint.
  if (!await send.canAuthenticate()) return { ready: false, claimed: 0, recorded: 0 }
  const batch = await (cutoff === undefined ? db.rpc("unibix_cbt_push_claim",{p_limit:12}) : db.rpc("unibix_cbt_push_claim_since",{p_limit:12,p_not_before:cutoff}))
  if (batch.error || !Array.isArray(batch.data) || batch.data.length > 12 || !batch.data.every(job)) {
    return { ready: false, claimed: 0, recorded: 0 }
  }
  let recorded = 0
  async function deliver(item: Job) {
    const refs = {p_event:item.event_id,p_device:item.device_id,p_claim:item.claim_id}
    const target = await (cutoff === undefined ? db.rpc("unibix_cbt_push_target",refs) : db.rpc("unibix_cbt_push_target_since",{...refs,p_not_before:cutoff}))
    // A DB failure isn't evidence that the student opted out. Let the stale claim settle unknown.
    if (target.error || !Array.isArray(target.data) || target.data.length>1) return
    let status: Status = "skipped"
    let token: string | null = null
    const value = target.data[0]
    const notice = noticeFor(value?.kind)
    if (notice && typeof value?.token === "string" && tokenPattern.test(value.token)) {
      token = value.token
      try {
        const result = await send(value.token,notice)
        status = result.status === "accepted" ? "accepted" : result.status === "unregistered" ? "unregistered"
          : result.status === "rejected" || result.status === "misconfigured" ? "not_sent" : "unknown"
      } catch { status = "unknown" }
    }
    const result = await db.rpc("unibix_cbt_push_finish",{
      ...refs,p_status:status,p_token:status==="unregistered"?token:null,
    })
    if (!result.error && result.data === true) recorded++
  }
  // Bound provider fan-out and endpoint runtime (three waves of four).
  for (let i=0;i<batch.data.length;i+=4) await Promise.allSettled(batch.data.slice(i,i+4).map(deliver))
  return { ready: true, claimed: batch.data.length, recorded }
}
