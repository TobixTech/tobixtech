import { createClient } from "@supabase/supabase-js"

/**
 * Server-only Supabase client that uses the SERVICE ROLE KEY.
 *
 * This client BYPASSES Row Level Security (RLS) entirely.
 *
 * ONLY use this from trusted, server-only code paths that do not receive
 * arbitrary user input — e.g. verified webhooks (Paystack, WhatsApp) and
 * server-to-server reconciliation routes. NEVER expose this to the client,
 * never import from a client component, never run as a Server Action
 * triggered by an unauthenticated user without explicit signature/auth
 * verification FIRST.
 *
 * We create a fresh client per call (cheap — it's just fetch wrappers) so
 * there's no cross-request state leakage across Vercel's warm lambdas.
 */
export function createServiceClient() {
  const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!url || !key) {
    throw new Error(
      "createServiceClient: SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY env vars are missing",
    )
  }

  return createClient(url, key, {
    auth: {
      // Service role must never try to persist or refresh user sessions —
      // it has no user. Disable all session handling.
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
    // Explicitly tell postgrest we're using the service role so RLS is
    // bypassed on every request.
    global: {
      headers: {
        "X-Client-Info": "tobix-service-role",
      },
    },
  })
}
