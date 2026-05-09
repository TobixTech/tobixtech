import { createClient } from "@/lib/supabase/server"

// Central site URL - used across the entire application
export const SITE_URL = "https://tobixfuoye.com.ng"
export const SITE_NAME = "TobixTech"

export interface SiteConfig {
  academicYear: string
}

// Default fallback if DB is unavailable
const DEFAULT: SiteConfig = {
  academicYear: "2026/2027",
}

export async function getSiteConfig(): Promise<SiteConfig> {
  try {
    const supabase = await createClient()
    const { data } = await supabase
      .from("site_settings")
      .select("key, value")

    if (!data || data.length === 0) return DEFAULT

    const map = Object.fromEntries(data.map((r) => [r.key, r.value]))
    return {
      academicYear: map["academic_year"] ?? DEFAULT.academicYear,
    }
  } catch {
    return DEFAULT
  }
}
