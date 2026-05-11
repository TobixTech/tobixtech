/**
 * ai-utils.ts
 *
 * Shared utilities for all Tobix AI routes:
 *   - createAIModel()      — Groq first, AI Gateway fallback when quota is hit
 *   - checkRateLimit()     — per-session daily message cap
 *   - getCachedResponse()  — read a cached response for common questions
 *   - setCachedResponse()  — store a new response in cache
 *   - buildCacheKey()      — deterministic key from route + normalised question
 *
 * Goals:
 *   1. Keep Groq free tier alive as long as possible
 *   2. Never let a rate-limit 429 silently kill the stream
 *   3. Serve common repeated questions from cache (no AI call at all)
 */

import { createGroq } from "@ai-sdk/groq"
import { createClient } from "@/lib/supabase/server"

// ─────────────────────────────────────────────────────────────────────────────
// MODEL FACTORY
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Returns the best available model at call time.
 *
 * Priority:
 *   1. Groq llama-3.3-70b-versatile  (fastest, free tier)
 *   2. AI Gateway openai/gpt-4o-mini  (fallback, zero-config on Vercel)
 *
 * The caller does NOT need to know which provider is active — it just gets a
 * model object it can pass directly to streamText / generateText.
 *
 * Pass `forceGateway = true` when you already know Groq is down (e.g. after a
 * 429 error was caught) so we skip the Groq attempt entirely.
 */
/**
 * Model selection strategy:
 *
 * PRIMARY  — llama-3.3-70b-versatile  (best quality, used first)
 * FALLBACK — llama-3.1-8b-instant     (smaller model, separate rate-limit bucket on Groq)
 *
 * Both use the same GROQ_API_KEY but have independent free-tier quotas, so
 * when the 70b model hits its daily limit the 8b model can still respond.
 * This avoids adding any new SDK dependency and keeps webpack happy.
 */
export function createAIModel(useFallback = false) {
  const groq = createGroq({ apiKey: process.env.GROQ_API_KEY ?? "" })
  if (useFallback) {
    return { model: groq("llama-3.1-8b-instant"), provider: "groq-fallback" as const }
  }
  return { model: groq("llama-3.3-70b-versatile"), provider: "groq" as const }
}

/**
 * Wraps streamText so that if Groq returns a 429 (rate limit) or 503
 * (service unavailable), we automatically retry once with the AI Gateway.
 *
 * Usage:
 *   const result = await streamWithFallback({ system, messages, maxOutputTokens })
 *   return result.toDataStreamResponse()
 */
export async function getModelWithFallback(): Promise<ReturnType<typeof createAIModel>> {
  // Always start with the primary model. Callers catch quota errors and retry
  // with createAIModel(true) to get the smaller fallback model.
  return createAIModel(false)
}

// ─────────────────────────────────────────────────────────────────────────────
// RATE LIMITING
// ─────────────────────────────────────────────────────────────────────────────

const DAILY_LIMITS: Record<string, number> = {
  negotiate: 30,   // accommodation chat — generous, each turn matters
  fuoye_ai:  20,   // general FUOYE info chat
  whatsapp:  50,   // WhatsApp bot (higher — it's async, no UI)
}

export interface RateLimitResult {
  allowed: boolean
  count: number
  limit: number
  remaining: number
}

/**
 * Increments the daily message counter for a session + route.
 * Returns whether the request is allowed and how many remain.
 *
 * Uses an upsert so the first call creates the row automatically.
 * Resets automatically each calendar day (UTC) — the row's date column
 * ensures the counter restarts at midnight without any cron job.
 */
export async function checkRateLimit(
  sessionId: string,
  route: string,
): Promise<RateLimitResult> {
  const limit = DAILY_LIMITS[route] ?? 25
  try {
    const db = await createClient()
    const today = new Date().toISOString().slice(0, 10) // YYYY-MM-DD

    // Upsert: insert on first call, increment on subsequent calls
    const { data, error } = await db
      .from("ai_rate_limits")
      .upsert(
        {
          session_id: sessionId,
          route,
          message_date: today,
          count: 1,
          updated_at: new Date().toISOString(),
        },
        {
          onConflict: "session_id,route,message_date",
          ignoreDuplicates: false,
        },
      )
      .select("count")
      .single()

    if (error) {
      // If upsert fails, do a plain increment instead
      const { data: existing } = await db
        .from("ai_rate_limits")
        .select("count")
        .eq("session_id", sessionId)
        .eq("route", route)
        .eq("message_date", today)
        .maybeSingle()

      if (existing) {
        const newCount = (existing.count ?? 0) + 1
        await db
          .from("ai_rate_limits")
          .update({ count: newCount, updated_at: new Date().toISOString() })
          .eq("session_id", sessionId)
          .eq("route", route)
          .eq("message_date", today)
        return {
          allowed: newCount <= limit,
          count: newCount,
          limit,
          remaining: Math.max(0, limit - newCount),
        }
      }
      // Fallback: allow if we can't read the counter (don't block user on DB error)
      return { allowed: true, count: 0, limit, remaining: limit }
    }

    const count = data?.count ?? 1
    return {
      allowed: count <= limit,
      count,
      limit,
      remaining: Math.max(0, limit - count),
    }
  } catch {
    // Never block a legitimate user because of a DB error
    return { allowed: true, count: 0, limit, remaining: limit }
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// RESPONSE CACHE
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Normalise a question for cache key generation:
 *   - lowercase
 *   - collapse whitespace
 *   - strip leading/trailing punctuation
 * Two questions that are semantically the same should produce the same key.
 */
function normaliseQuestion(text: string): string {
  return text
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/[.,!?;:'"()\[\]{}]+/g, "")
    .trim()
}

/**
 * Build a deterministic cache key from the route and the last user message.
 * We only cache single-turn questions (not multi-turn conversations).
 */
export function buildCacheKey(route: string, question: string): string {
  const normalised = normaliseQuestion(question)
  // Simple djb2-style hash — fast, no crypto overhead
  let hash = 5381
  for (let i = 0; i < normalised.length; i++) {
    hash = ((hash << 5) + hash + normalised.charCodeAt(i)) >>> 0
  }
  return `${route}:${hash.toString(36)}`
}

/**
 * Returns a cached response if one exists and hasn't expired.
 * Also increments the hit_count so you can see what's popular in the DB.
 */
export async function getCachedResponse(
  route: string,
  question: string,
): Promise<string | null> {
  // Only cache short, single-sentence questions (not full conversations)
  if (question.length > 300) return null
  try {
    const db = await createClient()
    const key = buildCacheKey(route, question)
    const { data } = await db
      .from("ai_response_cache")
      .select("id, response, expires_at")
      .eq("cache_key", key)
      .gt("expires_at", new Date().toISOString())
      .maybeSingle()

    if (!data?.response) return null

    // Increment hit count fire-and-forget — don't block the response
    db.rpc("increment_cache_hits", { row_id: data.id }).catch(() => {})

    return data.response
  } catch {
    return null
  }
}

/**
 * Store a response in cache.
 * Only caches responses to short questions (not mid-negotiation turns).
 * TTL: 7 days by default (questions about JAMB cut-offs, accommodation prices etc
 * don't change that often, and admission season is ~3 months).
 */
export async function setCachedResponse(
  route: string,
  question: string,
  response: string,
  ttlDays = 7,
): Promise<void> {
  if (question.length > 300) return
  if (response.length < 10) return
  try {
    const db = await createClient()
    const key = buildCacheKey(route, question)
    const expiresAt = new Date(Date.now() + ttlDays * 24 * 60 * 60 * 1000).toISOString()
    await db
      .from("ai_response_cache")
      .upsert(
        {
          cache_key: key,
          route,
          question: question.slice(0, 500),
          response: response.slice(0, 8000),
          expires_at: expiresAt,
          hit_count: 0,
        },
        { onConflict: "cache_key", ignoreDuplicates: false },
      )
  } catch {
    // Cache write failure is non-fatal
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// GROQ ERROR CLASSIFIER
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Returns true if the error is a Groq quota/rate-limit error.
 * Used to decide whether to retry with the AI Gateway.
 */
export function isGroqQuotaError(err: unknown): boolean {
  if (!err) return false
  const msg = String((err as { message?: string })?.message ?? err)
  return (
    msg.includes("429") ||
    msg.includes("rate limit") ||
    msg.includes("quota") ||
    msg.includes("Rate limit") ||
    msg.includes("overloaded") ||
    msg.includes("503")
  )
}
