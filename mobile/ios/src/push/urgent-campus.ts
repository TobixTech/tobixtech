const idPattern=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
export const urgentChannelId="unibix-fuoye-urgent-notices"
export function campusNoticeFromPush(value:unknown):string|undefined {
  if(!value||typeof value!=="object"||!Object.hasOwn(value,"route")||!Object.hasOwn(value,"noticeId"))return
  const {route,noticeId}=value as Record<string,unknown>
  if(route==="campus-notice"&&typeof noticeId==="string"&&idPattern.test(noticeId))return noticeId.toLowerCase()
}
export function officialCampusSource(raw:unknown):string|undefined {
  if(typeof raw!=="string"||raw.length>512||!/^https:\/\//i.test(raw)||/[\u0000-\u0020\\]/.test(raw))return
  try{
    const u=new URL(raw)
    if(u.protocol==="https:"&&!u.port&&!u.username&&!u.password&&!u.search&&!u.hash&&
      /^(?:[a-z0-9-]+\.)*fuoye\.edu\.ng$/.test(u.hostname)&&/^\/[a-z0-9][a-z0-9._/-]*[a-z0-9/]$/i.test(u.pathname))return u.toString()
  }catch{}
}
export function urgentNoticeScope(importance:number|undefined,blocked:number):"fuoye"|false {
  return typeof importance==="number"&&Number.isFinite(importance)&&importance>blocked?"fuoye":false
}
