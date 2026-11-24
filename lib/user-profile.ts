/**
 * User Profile System
 * 
 * Creates ONE stable ID per device/browser using localStorage.
 * Collects emails early (via AI chat or modal) and links to all activities.
 * Once email is collected, user never gets asked again.
 */


const DEVICE_ID_KEY = "tbx_device_id"
const USER_EMAIL_KEY = "tbx_user_email"
const USER_INFO_KEY = "tbx_user_info"
const DEVICE_ID_COOKIE = "tbx_device_id"
let memoryDeviceId: string | null = null
let memoryEmail: string | null = null
let memoryUserInfo: ReturnType<typeof getLocalUserInfo> = null

// Get or create a stable device ID - ONE per browser, persisted forever
export function getDeviceId(): string {
  if (typeof window === "undefined") return "server"

  try {
    const storedId = window.localStorage.getItem(DEVICE_ID_KEY)
    if (storedId && /^tbx-[a-z0-9-]+$/i.test(storedId)) {
      memoryDeviceId = storedId
      return storedId
    }
  } catch {
    // Some browser privacy modes block local storage; use the first-party cookie below.
  }

  const cookieId = document.cookie
    .split("; ")
    .find(cookie => cookie.startsWith(`${DEVICE_ID_COOKIE}=`))
    ?.slice(DEVICE_ID_COOKIE.length + 1)
  if (cookieId && /^tbx-[a-z0-9-]+$/i.test(cookieId)) {
    memoryDeviceId = cookieId
    try {
      window.localStorage.setItem(DEVICE_ID_KEY, cookieId)
    } catch {
      // The cookie remains the persistent fallback.
    }
    return cookieId
  }

  if (memoryDeviceId) return memoryDeviceId
  const randomId = typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`
  const deviceId = `tbx-${randomId}`
  memoryDeviceId = deviceId
  try {
    window.localStorage.setItem(DEVICE_ID_KEY, deviceId)
  } catch {
    // Continue with a first-party cookie and in-memory fallback.
  }
  try {
    document.cookie = `${DEVICE_ID_COOKIE}=${deviceId}; Path=/; Max-Age=31536000; SameSite=Lax${window.location.protocol === "https:" ? "; Secure" : ""}`
  } catch {
    // Keep the stable ID in memory if browser cookie storage is also blocked.
  }
  return deviceId
}

// Check if user has already provided email (stored locally)
export function hasStoredEmail(): boolean {
  if (typeof window === "undefined") return false
  return Boolean(getLocalEmail())
}

// Get stored email from localStorage
export function getLocalEmail(): string | null {
  if (typeof window === "undefined") return null
  try {
    return window.localStorage.getItem(USER_EMAIL_KEY) || memoryEmail
  } catch {
    return memoryEmail
  }
}

// Get stored user info from localStorage
export function getLocalUserInfo(): {
  email?: string
  name?: string
  whatsapp?: string
  gender?: string
  level?: string
  faculty?: string
} | null {
  if (typeof window === "undefined") return null
  try {
    const stored = window.localStorage.getItem(USER_INFO_KEY)
    if (stored) return JSON.parse(stored)
  } catch {
    // Use the in-memory copy for the current page when storage is blocked.
  }
  return memoryUserInfo
}

// Save user info locally and to database
export async function saveUserInfo(info: {
  email: string
  name?: string
  whatsapp?: string
  gender?: string
  level?: string
  faculty?: string
}, source: "ai_chat" | "modal" | "booking" | "notify_me" | "admission" | "other" = "other") {
  if (typeof window === "undefined") return { success: false }
  
  const deviceId = getDeviceId()

  const normalizedInfo = { ...info, email: info.email.trim().toLowerCase() }
  const response = await fetch("/api/profile/save", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...normalizedInfo, deviceId, source }) })
  const result = await response.json().catch(() => null)
  if (!response.ok || !result?.success) throw new Error(result?.error || "Could not save your profile")
  memoryEmail = normalizedInfo.email
  memoryUserInfo = normalizedInfo
  try {
    window.localStorage.setItem(USER_EMAIL_KEY, normalizedInfo.email)
    window.localStorage.setItem(USER_INFO_KEY, JSON.stringify({email:normalizedInfo.email,name:normalizedInfo.name}))
  } catch {
    // The profile is already safely saved on the server and this tab keeps an in-memory copy.
  }
  return result
  
}

export function restoreUserProfile(info: {
  email: string
  name?: string | null
  whatsapp?: string | null
  gender?: string | null
  level?: string | null
  faculty?: string | null
}) {
  const normalizedInfo = {
    ...info,
    email: info.email.trim().toLowerCase(),
    name: info.name ?? undefined,
    whatsapp: info.whatsapp ?? undefined,
    gender: info.gender ?? undefined,
    level: info.level ?? undefined,
    faculty: info.faculty ?? undefined,
  }
  memoryEmail = normalizedInfo.email
  memoryUserInfo = normalizedInfo
  try {
    window.localStorage.setItem(USER_EMAIL_KEY, normalizedInfo.email)
    window.localStorage.setItem(USER_INFO_KEY, JSON.stringify(normalizedInfo))
  } catch {
    // The verified profile remains available in memory for this page session.
  }
}

// Track only an identifiable profile. Anonymous visitors stay out of user_profiles.
export async function ensureProfile() {
  if(typeof window==="undefined")return null
  // The browser's old email cache is not an authentication credential.
  // The server resolves and owns the profile through Supabase Auth.
  try{
    const response=await fetch("/api/profile/track",{
      method:"POST",headers:{"Content-Type":"application/json"},
      cache:"no-store",
      body:JSON.stringify({deviceId:getDeviceId()})
    })
    if(!response.ok)return null
    const tracked=await response.json()
    if(!tracked?.profileId||!tracked?.email)return null
    restoreUserProfile({email:tracked.email,name:tracked.name??null})
    return {id:tracked.profileId,page_views:tracked.pageViews??0,
      name:tracked.name??null,email:tracked.email as string}
  }catch{return null}
}

// Track user interest (only if they have a profile with email)
export async function trackInterest(type:"accommodation"|"department"|"search"|"page",value:string){
 if(typeof window==="undefined"||!hasStoredEmail())return
 try{await fetch("/api/profile/activity",{method:"POST",headers:{"Content-Type":"application/json"},
   body:JSON.stringify({kind:"interest",category:type,value})})}catch{}
}
export async function trackAIConversation(){
 if(typeof window==="undefined"||!hasStoredEmail())return
 try{await fetch("/api/profile/activity",{method:"POST",headers:{"Content-Type":"application/json"},
  body:JSON.stringify({kind:"ai_conversation"})})}catch{}
}
export async function linkSessionToProfile(sessionId:string){
 if(typeof window==="undefined"||!sessionId)return
 // Local session list is not an authorization token. Do not write chat ownership
 // directly from the browser: the server must verify the session's owner.
 try{
  const sessions=JSON.parse(localStorage.getItem("tbx_sessions")||"[]") as unknown
  const current=Array.isArray(sessions)?sessions.filter((x):x is string=>typeof x==="string"):[]
  if(!current.includes(sessionId))current.push(sessionId)
  localStorage.setItem("tbx_sessions",JSON.stringify(current.slice(-50)))
 }catch{}
}

// Check if email collection is needed
export function needsEmailCollection(): boolean {
  if (typeof window === "undefined") return false
  return !hasStoredEmail()
}

// Legacy function names for backward compatibility
export const generateFingerprint = getDeviceId
export const getStoredEmail = getLocalEmail
export const getStoredUserInfo = getLocalUserInfo
export async function collectEmail(
  email: string,
  source: "ai_chat" | "modal" | "booking" | "notify_me" | "admission" | "other",
  options?: { name?: string; whatsapp?: string }
) {
  return saveUserInfo({ email, ...options }, source)
}
export const getOrCreateProfile = ensureProfile
export function shouldShowEmailModal(): boolean {
  return needsEmailCollection()
}

