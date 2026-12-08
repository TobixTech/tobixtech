const uid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/

// Two deliberate controls: enabled worker + an explicit rollout scope.
export function aiReplyRollout(env) {
  if (env.UNIBIX_AI_REPLY_JOBS_ENABLED !== "1" || env.UNIBIX_TOBIX_AI_ENABLED !== "1") return null
  const mode = env.UNIBIX_AI_REPLY_SCOPE
  const owner = env.UNIBIX_AI_REPLY_PILOT_UID
  if (mode === "pilot" && typeof owner === "string" && uid.test(owner)) return {scopedOwner:owner}
  if (mode === "public" && (owner === undefined || owner === "")) return {scopedOwner:null}
  return null
}

export function aiReplyAllowed(rollout, verifiedUid) {
  return rollout !== null && typeof verifiedUid === "string" && uid.test(verifiedUid)
    && (rollout.scopedOwner === null || rollout.scopedOwner === verifiedUid)
}
