import { NextResponse } from "next/server"
import { createServiceClient } from "@/lib/supabase/service"

export const dynamic = "force-dynamic"

export async function GET() {
  const db = createServiceClient()
  const { data, error } = await db.from("ad_runtime_settings")
    .select("interstitial_enabled,interstitial_auto_close_seconds")
    .eq("id", 1).maybeSingle()
  if (error) {
    return NextResponse.json({ interstitial_enabled: false, interstitial_auto_close_seconds: 12 }, {
      headers: { "Cache-Control": "no-store" },
    })
  }
  return NextResponse.json({
    interstitial_enabled: data?.interstitial_enabled === true,
    interstitial_auto_close_seconds: Math.max(10, Math.min(15, data?.interstitial_auto_close_seconds ?? 12)),
  }, { headers: { "Cache-Control": "no-store" } })
}
