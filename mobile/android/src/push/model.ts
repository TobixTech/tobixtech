import {replyRequestId} from "../tobix-ai/reply-job-model.ts"
import {campusNoticeFromPush} from "./urgent-campus.ts"
export type PushRoute = "home" | "settings" | "guide" | "cbt" | "tobix-ai" | "campus-notice" | "word-of-the-day"

export const channelId = "unibix-test-announcements"

export function parsePushRoute(data: unknown): PushRoute | null {
  if (typeof data !== "object" || data === null || !Object.hasOwn(data, "route")) return null
  switch ((data as Record<string, unknown>).route) {
    case "word-of-the-day": return "word-of-the-day"
    case "home": return "home"
    case "settings": return "settings"
    case "guide": return "guide"
    case "cbt": return "cbt"
    case "tobix-ai": return replyRequestId(data)?"tobix-ai":null
    case "campus-notice": return campusNoticeFromPush(data)?"campus-notice":null
    default: return null
  }
}

export function pushProjectId(value: unknown): string | null {
  return typeof value === "string" && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value) &&
    value !== "00000000-0000-0000-0000-000000000000" ? value : null
}

export function pushEndpoint(value: unknown): string | null {
  if (typeof value !== "string") return null
  try {
    const url = new URL(value)
    if (url.protocol !== "https:" || url.username || url.password || url.port || url.search || url.hash) return null
    if (url.hostname !== "tobixfuoye.com.ng" && url.hostname !== "www.tobixfuoye.com.ng") return null
    if (url.pathname !== "/api/mobile/push/subscriptions") return null
    return url.href
  } catch {
    return null
  }
}
