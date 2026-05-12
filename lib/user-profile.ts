/**
 * Shadow Profile System
 * 
 * Tracks users anonymously using device fingerprinting.
 * Collects emails naturally at key engagement points.
 * Builds interest profiles based on user activity.
 */

import { createClient } from "@/lib/supabase/client"

// Generate a stable device fingerprint
export function generateFingerprint(): string {
  if (typeof window === "undefined") return "server"
  
  // Check for existing fingerprint
  const stored = localStorage.getItem("tbx_fp")
  if (stored) return stored
  
  // Generate new fingerprint from browser characteristics
  const canvas = document.createElement("canvas")
  const ctx = canvas.getContext("2d")
  ctx?.fillText("Tobix", 10, 10)
  const canvasHash = canvas.toDataURL().slice(-50)
  
  const components = [
    navigator.userAgent,
    navigator.language,
    screen.width + "x" + screen.height,
    new Date().getTimezoneOffset(),
    canvasHash,
    Math.random().toString(36).slice(2, 8), // Add some randomness for uniqueness
  ]
  
  // Simple hash function
  const fingerprint = btoa(components.join("|")).slice(0, 32)
  localStorage.setItem("tbx_fp", fingerprint)
  
  return fingerprint
}

// Get or create user profile
export async function getOrCreateProfile() {
  const supabase = createClient()
  const fingerprint = generateFingerprint()
  
  // Try to find existing profile
  const { data: existing } = await supabase
    .from("user_profiles")
    .select("*")
    .eq("device_fingerprint", fingerprint)
    .maybeSingle()
  
  if (existing) {
    // Update last seen
    await supabase
      .from("user_profiles")
      .update({ 
        last_seen_at: new Date().toISOString(),
        page_views: (existing.page_views || 0) + 1,
      })
      .eq("id", existing.id)
    
    return existing
  }
  
  // Create new profile
  const metadata = typeof window !== "undefined" ? {
    device: /Mobile|Android|iPhone/i.test(navigator.userAgent) ? "mobile" : "desktop",
    browser: navigator.userAgent.includes("Chrome") ? "chrome" 
      : navigator.userAgent.includes("Firefox") ? "firefox"
      : navigator.userAgent.includes("Safari") ? "safari" : "other",
    referrer: document.referrer || null,
    screen: `${screen.width}x${screen.height}`,
  } : {}
  
  const { data: newProfile } = await supabase
    .from("user_profiles")
    .insert({
      device_fingerprint: fingerprint,
      metadata,
    })
    .select()
    .single()
  
  return newProfile
}

// Collect email for a profile
export async function collectEmail(
  email: string,
  source: "ai_chat" | "modal" | "booking" | "notify_me" | "admission" | "other",
  options?: {
    name?: string
    whatsapp?: string
    trigger?: string
    pageUrl?: string
  }
) {
  const supabase = createClient()
  const fingerprint = generateFingerprint()
  
  // Get current profile
  const { data: profile } = await supabase
    .from("user_profiles")
    .select("id, email")
    .eq("device_fingerprint", fingerprint)
    .maybeSingle()
  
  if (!profile) {
    // Create profile with email
    const { data: newProfile } = await supabase
      .from("user_profiles")
      .insert({
        device_fingerprint: fingerprint,
        email,
        email_collected_at: new Date().toISOString(),
        email_source: source,
        name: options?.name,
        whatsapp: options?.whatsapp,
      })
      .select()
      .single()
    
    // Log the collection event
    if (newProfile) {
      await supabase.from("email_collection_events").insert({
        profile_id: newProfile.id,
        email,
        source,
        trigger: options?.trigger,
        page_url: options?.pageUrl || (typeof window !== "undefined" ? window.location.href : null),
      })
    }
    
    return { success: true, isNew: true, profile: newProfile }
  }
  
  // Update existing profile if no email yet
  if (!profile.email) {
    await supabase
      .from("user_profiles")
      .update({
        email,
        email_collected_at: new Date().toISOString(),
        email_source: source,
        name: options?.name || undefined,
        whatsapp: options?.whatsapp || undefined,
      })
      .eq("id", profile.id)
    
    // Log the collection event
    await supabase.from("email_collection_events").insert({
      profile_id: profile.id,
      email,
      source,
      trigger: options?.trigger,
      page_url: options?.pageUrl || (typeof window !== "undefined" ? window.location.href : null),
    })
    
    return { success: true, isNew: false, profile }
  }
  
  // Email already exists - check if same
  if (profile.email === email) {
    return { success: true, isNew: false, alreadyHad: true, profile }
  }
  
  // Different email - might be a different user or updated email
  // Just log the event but don't overwrite
  await supabase.from("email_collection_events").insert({
    profile_id: profile.id,
    email,
    source,
    trigger: options?.trigger || "email_update_attempt",
    page_url: options?.pageUrl || (typeof window !== "undefined" ? window.location.href : null),
  })
  
  return { success: true, isNew: false, alreadyHad: true, profile }
}

// Track user interest
export async function trackInterest(
  type: "accommodation" | "department" | "search" | "page",
  value: string
) {
  const supabase = createClient()
  const fingerprint = generateFingerprint()
  
  const { data: profile } = await supabase
    .from("user_profiles")
    .select("id, interests, engagement_score")
    .eq("device_fingerprint", fingerprint)
    .maybeSingle()
  
  if (!profile) return
  
  const interests = (profile.interests as Record<string, string[]>) || {}
  const key = type + "s" // accommodations, departments, searches, pages
  
  if (!interests[key]) interests[key] = []
  if (!interests[key].includes(value)) {
    interests[key].push(value)
    // Keep only last 20 items per category
    if (interests[key].length > 20) interests[key].shift()
  }
  
  // Increase engagement score based on activity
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

// Increment AI conversation count
export async function trackAIConversation() {
  const supabase = createClient()
  const fingerprint = generateFingerprint()
  
  await supabase
    .from("user_profiles")
    .update({ 
      ai_conversations: supabase.rpc ? undefined : 1, // Will be incremented below
    })
    .eq("device_fingerprint", fingerprint)
  
  // Use raw SQL increment
  await supabase.rpc("increment_ai_conversations", { fp: fingerprint }).catch(() => {
    // Fallback if RPC doesn't exist
  })
}

// Check if we should show email collection modal
export function shouldShowEmailModal(profile: { 
  email?: string | null
  page_views?: number
  ai_conversations?: number
  engagement_score?: number
} | null): boolean {
  if (!profile) return false
  if (profile.email) return false // Already have email
  
  // Show modal after engagement threshold
  const pageViews = profile.page_views || 0
  const aiChats = profile.ai_conversations || 0
  const score = profile.engagement_score || 0
  
  // Trigger conditions:
  // - 3+ page views, OR
  // - 1+ AI conversation, OR
  // - Engagement score 10+
  return pageViews >= 3 || aiChats >= 1 || score >= 10
}

// Get user's stored email (for pre-filling forms)
export async function getStoredEmail(): Promise<string | null> {
  const supabase = createClient()
  const fingerprint = generateFingerprint()
  
  const { data } = await supabase
    .from("user_profiles")
    .select("email")
    .eq("device_fingerprint", fingerprint)
    .maybeSingle()
  
  return data?.email || null
}

// Get user's stored info (for pre-filling forms)
export async function getStoredUserInfo(): Promise<{
  email?: string
  name?: string
  whatsapp?: string
  gender?: string
  level?: string
  faculty?: string
} | null> {
  const supabase = createClient()
  const fingerprint = generateFingerprint()
  
  const { data } = await supabase
    .from("user_profiles")
    .select("email, name, whatsapp, gender, level, faculty")
    .eq("device_fingerprint", fingerprint)
    .maybeSingle()
  
  return data
}

// Update profile info
export async function updateProfileInfo(info: {
  name?: string
  whatsapp?: string
  gender?: string
  level?: string
  faculty?: string
}) {
  const supabase = createClient()
  const fingerprint = generateFingerprint()
  
  await supabase
    .from("user_profiles")
    .update({
      ...info,
      updated_at: new Date().toISOString(),
    })
    .eq("device_fingerprint", fingerprint)
}
