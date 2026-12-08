const uid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/

// V2 never widens the existing V1 queue rollout.
export function aiNotificationScope(env, base) {
  if(base===null||env.UNIBIX_AI_NOTIFICATION_SCHEMA_READY!=="1"||env.UNIBIX_AI_NOTIFICATION_PREVIEW_ENABLED!=="1")return null
  const mode=env.UNIBIX_AI_NOTIFICATION_SCOPE
  const pilot=env.UNIBIX_AI_NOTIFICATION_PILOT_UID
  if(mode==="pilot" && typeof pilot==="string" && uid.test(pilot)
      && (base.scopedOwner===null||base.scopedOwner===pilot))return {owner:pilot,tag:"pilot:"+pilot}
  if(mode==="public" && (pilot===undefined||pilot===""))return {owner:base.scopedOwner,tag:"public"}
  return null
}

export function aiNotificationAllowed(scope,verifiedUid) {
  return scope!==null && typeof verifiedUid==="string" && uid.test(verifiedUid)
    && (scope.owner===null||scope.owner===verifiedUid)
}
