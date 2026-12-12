import { createServiceClient } from "@/lib/supabase/service"
import { lagosDay } from "@/lib/unibix/daily-word"

export const dynamic = "force-dynamic"
const headers = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" }

export async function GET() {
  try {
    const day = lagosDay()
    const { data, error } = await createServiceClient().rpc("unibix_daily_word_for", { p_day: day })
    if (error) throw error
    return Response.json({ day, word: data }, { headers })
  } catch {
    return Response.json({ error: "Could not load Word of the Day." }, { status: 503, headers })
  }
}
