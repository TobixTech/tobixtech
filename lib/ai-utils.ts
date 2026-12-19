/**
 * ai-utils.ts
 *
 * Shared utilities for all Tobix AI routes:
 *   - createAIModel()      — Groq first, AI Gateway fallback when quota/service errors occur
 *   - checkRateLimit()     — per-session daily message cap
 *   - getCachedResponse()  — read a cached response for common questions
 *   - setCachedResponse()  — store a new response in cache
 *   - buildCacheKey()      — deterministic key from route + normalised question
 *
 * Goals:
 *   1. Use Groq as the primary AI provider
 *   2. Fall back to Vercel AI Gateway when Groq is unavailable
 *   3. Never let a Groq rate-limit/service error silently kill the stream
 *   4. Serve common repeated questions from cache (no AI call at all)
 */

import { createGroq } from "@ai-sdk/groq"
// Use the Gateway provider paired with the installed AI SDK v5 model specification.
import { gateway } from "ai"
import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"

// ─────────────────────────────────────────────────────────────────────────────
// MODEL FACTORY
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Returns the best available model at call time.
 *
 * Priority:
 *   1. Groq openai/gpt-oss-120b
 *      - Current Groq production model
 *      - Fast inference
 *      - 131K context window
 *      - Supports tool use, JSON mode and streaming
 *
 *   2. Vercel AI Gateway openai/gpt-4o-mini
 *      - Used as fallback when Groq is unavailable
 *
 * The caller does NOT need to know which provider is active.
 * It receives a model object that can be passed directly to
 * streamText() / generateText().
 *
 * Pass useFallback = true when Groq is already known to be unavailable.
 */
export function createAIModel(useFallback = false) {
  if (useFallback) {
    // Vercel AI Gateway fallback.
    // This uses a separate provider from Groq.
    return {
      model: gateway("openai/gpt-4o-mini"),
      provider: "ai-gateway" as const,
    }
  }

  const groq = createGroq({
    apiKey: process.env.GROQ_API_KEY ?? "",
  })

  return {
    model: groq("openai/gpt-oss-120b"),
    provider: "groq" as const,
  }
}

/**
 * Returns the primary Groq model.
 *
 * Callers can catch Groq errors and retry using:
 *
 *   createAIModel(true)
 *
 * when a fallback is required.
 */
export async function getModelWithFallback(): Promise<
  ReturnType<typeof createAIModel>
> {
  return createAIModel(false)
}

// ─────────────────────────────────────────────────────────────────────────────
// RATE LIMITING
// ─────────────────────────────────────────────────────────────────────────────

const DAILY_LIMITS: Record<string, number> = {
  negotiate: 30, // accommodation chat — generous, each turn matters
  accommodation_recommendations: 5, // generated accommodation shortlist
  fuoye_ai: 20, // general FUOYE info chat
  whatsapp: 50, // WhatsApp bot — higher because it is async
}

export interface RateLimitResult {
  allowed: boolean
  count: number
  limit: number
  remaining: number
}

/**
 * Increments the daily message counter for a session + route.
 *
 * Uses an upsert so the first call creates the row automatically.
 * Resets automatically each calendar day (UTC).
 */
export async function checkRateLimit(
  sessionId: string,
  route: string,
): Promise<RateLimitResult> {
  const limit = DAILY_LIMITS[route] ?? 25

  try {
    const db = await createClient()
    const today = new Date().toISOString().slice(0, 10)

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
      // If upsert fails, attempt a normal read + increment.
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
          .update({
            count: newCount,
            updated_at: new Date().toISOString(),
          })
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

      // Never block a user because of a database error.
      return {
        allowed: true,
        count: 0,
        limit,
        remaining: limit,
      }
    }

    const count = data?.count ?? 1

    return {
      allowed: count <= limit,
      count,
      limit,
      remaining: Math.max(0, limit - count),
    }
  } catch {
    // Never block a legitimate user because of a DB error.
    return {
      allowed: true,
      count: 0,
      limit,
      remaining: limit,
    }
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// RESPONSE CACHE
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Normalise a question for cache key generation:
 *   - lowercase
 *   - collapse whitespace
 *   - strip punctuation
 *
 * Example:
 *   "What is FUOYE?"
 *   "what is fuoye"
 *
 * Both produce the same cache key.
 */
function normaliseQuestion(text: string): string {
  return text
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/[.,!?;:'"()\[\]{}]+/g, "")
    .trim()
}

/**
 * Build a deterministic cache key from:
 *   route + normalised question
 *
 * We only cache single-turn questions.
 */
export function buildCacheKey(
  route: string,
  question: string,
): string {
  const normalised = normaliseQuestion(question)

  // Simple djb2-style hash.
  let hash = 5381

  for (let i = 0; i < normalised.length; i++) {
    hash =
      ((hash << 5) +
        hash +
        normalised.charCodeAt(i)) >>>
      0
  }

  return `${route}:${hash.toString(36)}`
}

/**
 * Returns a cached response if one exists and has not expired.
 *
 * Also increments hit_count without blocking the response.
 */
export async function getCachedResponse(
  route: string,
  question: string,
): Promise<string | null> {
  // Only cache short, single-sentence questions.
  if (question.length > 300) return null

  try {
  const db = createServiceClient()
  const key = buildCacheKey(route, question)

  const { data } = await db
  .from("ai_response_cache")
      .select("id, response, expires_at")
      .eq("cache_key", key)
      .gt("expires_at", new Date().toISOString())
      .maybeSingle()

    if (!data?.response) return null

    // Increment cache hit count without blocking.
  void db.rpc("increment_cache_hits", {
  row_id: data.id,
  })

    return data.response
  } catch {
    return null
  }
}

/**
 * Store a response in cache.
 *
 * Only caches short questions.
 *
 * Default TTL: 7 days.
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
  const db = createServiceClient()
  const key = buildCacheKey(route, question)

  const expiresAt = new Date(
      Date.now() +
        ttlDays * 24 * 60 * 60 * 1000,
    ).toISOString()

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
        {
          onConflict: "cache_key",
          ignoreDuplicates: false,
        },
      )
  } catch {
    // Cache write failure is non-fatal.
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// GROQ ERROR CLASSIFIER
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Returns true when an error indicates that Groq is temporarily
 * unavailable or the configured Groq model cannot be used.
 *
 * These errors should allow the caller to retry using the
 * Vercel AI Gateway fallback.
 */
export function isGroqQuotaError(err: unknown): boolean {
  if (!err) return false

  const error = err as {
    message?: string
    statusCode?: number
    status?: number
    code?: string
  }

  const msg = String(error.message ?? err).toLowerCase()

  const statusCode =
    error.statusCode ??
    error.status ??
    0

  return (
    // Rate limiting
    statusCode === 429 ||
    msg.includes("429") ||
    msg.includes("rate limit") ||
    msg.includes("rate_limit") ||
    msg.includes("quota") ||

    // Temporary Groq availability problems
    statusCode === 503 ||
    msg.includes("503") ||
    msg.includes("overloaded") ||
    msg.includes("service unavailable") ||

    // Model unavailable / inaccessible
    statusCode === 404 ||
    msg.includes("404") ||
    msg.includes("model_not_found") ||
    msg.includes("model not found") ||
    msg.includes("does not exist") ||
    msg.includes("do not have access to it")
  )
}
