// Official school notice sources only. No server-side navigation or arbitrary fetches.
export const urgentNoticeKinds = {
  fees_deadline: "Fees deadline",
  lecture_venue: "University-wide lecture venue change",
  exam_timetable: "University-wide exam timetable change",
  school_deadline: "Other urgent university deadline",
}
export const urgentNoticeMessage = "Open UniBix for the verified FUOYE notice."
export const urgentNoticeId = (id) => typeof id === "string" && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)
export function officialFuoyeSource(raw) {
  if (typeof raw !== "string" || raw.length>512 || !/^https:\/\//i.test(raw) || /[\u0000-\u0020\\]/.test(raw)) return null
  try {
    const url = new URL(raw)
    if (url.protocol !== "https:" || url.username || url.password || url.port || url.search || url.hash ||
        !/^(?:[a-z0-9-]+\.)*fuoye\.edu\.ng$/.test(url.hostname) ||
        !/^\/[a-z0-9][a-z0-9._/-]*[a-z0-9/]$/i.test(url.pathname)) return null
    return url.origin + url.pathname.replace(/\/$/, "")
  } catch { return null }
}
export function firstOfficialFuoyeSource(body) {
  if (typeof body !== "string") return null
  for (const match of body.slice(0,29_000).matchAll(/https:\/\/[^\s<>"'()[\]]+/gi)) {
    const source=officialFuoyeSource(match[0].replace(/[.,;]+$/g,""))
    if(source)return source
  }
  return null
}
export function urgentCampusPayload({device,id,title,expiresAt},now=Date.now()){
  const remaining=Math.floor((Date.parse(expiresAt)-now)/1_000)
  if(!/^[A-Za-z0-9_:-]{40,512}$/.test(device)||!urgentNoticeId(id)||typeof title!=="string"||
    !title.trim()||title.length>120||/[\u0000-\u001f\u007f]/.test(title)||!Number.isFinite(remaining)||remaining<1)return null
  return {message:{token:device,notification:{title,body:urgentNoticeMessage},data:{route:"campus-notice",noticeId:id},
    android:{ttl:Math.min(remaining,86_400)+"s",priority:"HIGH",notification:{channel_id:"unibix-fuoye-urgent-notices"}}}}
}
