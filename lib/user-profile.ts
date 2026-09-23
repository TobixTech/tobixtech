/**
 * User Profile System
 * 
 * Creates ONE stable ID per device/browser using localStorage.
 * Collects emails early (via AI chat or modal) and links to all activities.
 * Once email is collected, user never gets asked again.
 */

import { createClient } from "@/lib/supabase/client"

const DEVICE_ID_KEY = "tbx_device_id"
const USER_EMAIL_KEY = "tbx_user_email"
const USER_INFO_KEY = "tbx_user_info"

// Get or create a stable device ID - ONE per browser, persisted forever
export function getDeviceId(): string {
  if (typeof window === "undefined") return "server"
  
  // Check localStorage first - this is the source of truth
  let deviceId = localStorage.getItem(DEVICE_ID_KEY)
  
  if (!deviceId) {
    // Generate a new stable UUID-like ID
    deviceId = "tbx-" + crypto.randomUUID()
    localStorage.setItem(DEVICE_ID_KEY, deviceId)
  }
  
  return deviceId
}

// Check if user has already provided email (stored locally)
export function hasStoredEmail(): boolean {
  if (typeof window === "undefined") return false
  return !!localStorage.getItem(USER_EMAIL_KEY)
}

// Get stored email from localStorage
export function getLocalEmail(): string | null {
  if (typeof window === "undefined") return null
  return localStorage.getItem(USER_EMAIL_KEY)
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
  const stored = localStorage.getItem(USER_INFO_KEY)
  if (!stored) return null
  try {
    return JSON.parse(stored)
  } catch {
    return null
  }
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
  
  const supabase = createClient()
  const deviceId = getDeviceId()
  
  // Save to localStorage immediately
  localStorage.setItem(USER_EMAIL_KEY, info.email)
  localStorage.setItem(USER_INFO_KEY, JSON.stringify(info))
  
  // Check if profile exists
  const { data: existing } = await supabase
    .from("user_profiles")
    .select("id, email")
    .eq("device_fingerprint", deviceId)
    .maybeSingle()
  
  const profileData = {
    device_fingerprint: deviceId,
    email: info.email,
    name: info.name || null,
    whatsapp: info.whatsapp || null,
    gender: info.gender || null,
    level: info.level || null,
    faculty: info.faculty || null,
    email_collected_at: new Date().toISOString(),
    email_source: source,
    last_seen_at: new Date().toISOString(),
    metadata: {
      device: /Mobile|Android|iPhone/i.test(navigator.userAgent) ? "mobile" : "desktop",
      browser: navigator.userAgent.includes("Chrome") ? "chrome" 
        : navigator.userAgent.includes("Firefox") ? "firefox"
        : navigator.userAgent.includes("Safari") ? "safari" : "other",
      screen: `${screen.width}x${screen.height}`,
    },
  }
  
  if (existing) {
    // Update existing profile
    await supabase
      .from("user_profiles")
      .update({
        ...profileData,
        page_views: undefined, // Don't reset
      })
      .eq("id", existing.id)
    
    // Log the collection event if email is new
    if (!existing.email || existing.email !== info.email) {
      await supabase.from("email_collection_events").insert({
        profile_id: existing.id,
        email: info.email,
        source,
        trigger: "user_provided",
        page_url: window.location.href,
      })
    }
    
    return { success: true, isNew: false, profileId: existing.id }
  }
  
  // Create new profile
  const { data: newProfile } = await supabase
    .from("user_profiles")
    .insert({
      ...profileData,
      page_views: 1,
      engagement_score: 0,
      ai_conversations: 0,
    })
    .select("id")
    .single()
  
  if (newProfile) {
    await supabase.from("email_collection_events").insert({
      profile_id: newProfile.id,
      email: info.email,
      source,
      trigger: "first_collection",
      page_url: window.location.href,
    })
  }
  
  return { success: true, isNew: true, profileId: newProfile?.id }
}

// Get or create profile (for tracking page views etc)
// IMPORTANT: Only creates profile if user has provided email
// Without email, we just track locally via device ID but don't create DB records
export async function ensureProfile() {
  if (typeof window === "undefined") return null
  
  const supabase = createClient()
  const deviceId = getDeviceId()
  const localEmail = getLocalEmail()
  const localInfo = getLocalUserInfo()

  try {
    const response = await fetch("/api/profile/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ deviceId, email: localEmail, name: localInfo?.name }),
    })
    if (response.ok) {
      const tracked = await response.json()
      return { id: tracked.profileId, page_views: 1, name: localInfo?.name || null, email: localEmail || null }
    }
  } catch {
    // Fall back to the direct client path when the tracking endpoint is unavailable.
  }
  
  // Anonymous AI visitors still get a shadow profile so the admin dashboard
  // can count and update them. Email is added later by saveUserInfo().
  // Try to find existing profile by device OR email
  let existing = null
  
  const { data: byDevice } = await supabase
    .from("user_profiles")
    .select("*")
    .eq("device_fingerprint", deviceId)
    .maybeSingle()
  
  if (byDevice) {
    existing = byDevice
  } else {
    // Check by email in case user is on new device
    const { data: byEmail } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("email", localEmail)
      .maybeSingle()
    
    if (byEmail) {
      existing = byEmail
      // Update device fingerprint to new device
      await supabase
        .from("user_profiles")
        .update({ device_fingerprint: deviceId })
        .eq("id", byEmail.id)
    }
  }
  
  if (existing) {
    // Update last seen and page views
    await supabase
      .from("user_profiles")
      .update({ 
        last_seen_at: new Date().toISOString(),
        page_views: (existing.page_views || 0) + 1,
        // Sync local info if DB doesn't have it
        name: existing.name || localInfo?.name || undefined,
        whatsapp: existing.whatsapp || localInfo?.whatsapp || undefined,
      })
      .eq("id", existing.id)
    
    // Sync back to localStorage if DB has info we don't have locally
    if (existing.email || existing.name) {
      const info = {
        email: existing.email,
        name: existing.name,
        whatsapp: existing.whatsapp,
        gender: existing.gender,
        level: existing.level,
        faculty: existing.faculty,
      }
      localStorage.setItem(USER_INFO_KEY, JSON.stringify(info))
    }
    
    return existing
  }
  
  // Create a shadow profile for new visitors, even before email collection.
  const metadata = {
    device: /Mobile|Android|iPhone/i.test(navigator.userAgent) ? "mobile" : "desktop",
    browser: navigator.userAgent.includes("Chrome") ? "chrome" 
      : navigator.userAgent.includes("Firefox") ? "firefox"
      : navigator.userAgent.includes("Safari") ? "safari" : "other",
    screen: `${screen.width}x${screen.height}`,
  }
  
  const { data: newProfile } = await supabase
    .from("user_profiles")
    .insert({
      device_fingerprint: deviceId,
      email: localEmail || null,
      name: localInfo?.name || null,
      whatsapp: localInfo?.whatsapp || null,
      gender: localInfo?.gender || null,
      level: localInfo?.level || null,
      faculty: localInfo?.faculty || null,
      email_source: "synced",
      email_collected_at: new Date().toISOString(),
      metadata,
      page_views: 1,
      engagement_score: 0,
      ai_conversations: 0,
    })
    .select()
    .single()
  
  return newProfile
}

// Track user interest (only if they have a profile with email)
export async function trackInterest(
  type: "accommodation" | "department" | "search" | "page",
  value: string
) {
  if (typeof window === "undefined") return
  if (!hasStoredEmail()) return // Only track for users with email
  
  const supabase = createClient()
  const deviceId = getDeviceId()
  
  const { data: profile } = await supabase
    .from("user_profiles")
    .select("id, interests, engagement_score")
    .eq("device_fingerprint", deviceId)
    .maybeSingle()
  
  if (!profile) return
  
  const interests = (profile.interests as Record<string, string[]>) || {}
  const key = type + "s" // accommodations, departments, searches, pages
  
  if (!interests[key]) interests[key] = []
  if (!interests[key].includes(value)) {
    interests[key].push(value)
    if (interests[key].length > 20) interests[key].shift()
  }
  
  const scoreIncrease = type === "accommodation" ? 5 : type === "department" ? 3 : 1
  
  await supabase
    .from("user_profiles")
    .update({ 
      interests,
      engagement_score: (profile.engagement_score || 0) + scoreIncrease,
      updated_at: new Date().toISOString(),
    })
    .eq("id", profile.id)
}

// Increment AI conversation count (only if they have a profile with email)
export async function trackAIConversation() {
  if (typeof window === "undefined") return
  if (!hasStoredEmail()) return // Only track for users with email
  
  const supabase = createClient()
  const deviceId = getDeviceId()
  
  const { data: profile } = await supabase
    .from("user_profiles")
    .select("id, ai_conversations")
    .eq("device_fingerprint", deviceId)
    .maybeSingle()
  
  if (profile) {
    await supabase
      .from("user_profiles")
      .update({ 
        ai_conversations: (profile.ai_conversations || 0) + 1,
        updated_at: new Date().toISOString(),
      })
      .eq("id", profile.id)
  }
}

// Link chat session to user profile
export async function linkSessionToProfile(sessionId: string) {
  if (typeof window === "undefined") return
  
  const deviceId = getDeviceId()
  const localEmail = getLocalEmail()
  
  // Store in localStorage for quick access
  const sessions = JSON.parse(localStorage.getItem("tbx_sessions") || "[]")
  if (!sessions.includes(sessionId)) {
    sessions.push(sessionId)
    localStorage.setItem("tbx_sessions", JSON.stringify(sessions.slice(-50))) // Keep last 50
  }
  
  // Also update chat_histories to link to device
  const supabase = createClient()
  await supabase
    .from("chat_histories")
    .update({ 
      device_id: deviceId,
      user_email: localEmail || undefined,
    })
    .eq("session_id", sessionId)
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
