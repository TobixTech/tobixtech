type Rollout = {scopedOwner:string|null}
export function aiReplyRollout(env:Record<string,string|undefined>): Rollout|null
export function aiReplyAllowed(rollout:Rollout|null, verifiedUid:unknown): boolean
