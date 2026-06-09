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

/**
 * Admission-specific config (dates + fees) used by the news page,
 * Post-UTME countdown and fees calculator. All values are stored in
 * the `site_settings` table so an admin can update them centrally
 * without a code change. Falls back to verified 2026/2027 figures.
 */
export interface AdmissionConfig {
  academicYear: string
  postUtmeDeadline: string // ISO date
  capsStartDate: string // ISO date
  capsEndDate: string // ISO date
  screeningFee: number
  minUtmeScore: number
  schoolFeeNew: number
  schoolFeeReturning: number
  acceptanceFee: number
  putmePortal: string
}

const ADMISSION_DEFAULT: AdmissionConfig = {
  academicYear: "2026/2027",
  postUtmeDeadline: "2026-07-03",
  capsStartDate: "2026-08-20",
  capsEndDate: "2027-02-05",
  screeningFee: 2000,
  minUtmeScore: 150,
  schoolFeeNew: 102000,
  schoolFeeReturning: 48000,
  acceptanceFee: 90000,
  putmePortal: "https://ecampus.fuoye.edu.ng/putme",
}

export async function getAdmissionConfig(): Promise<AdmissionConfig> {
  try {
    const supabase = await createClient()
    const { data } = await supabase.from("site_settings").select("key, value")
    if (!data || data.length === 0) return ADMISSION_DEFAULT

    const map = Object.fromEntries(data.map((r) => [r.key, r.value]))
    const num = (k: string, fallback: number) => {
      const n = Number(map[k])
      return Number.isFinite(n) && n > 0 ? n : fallback
    }
    return {
      academicYear: map["academic_year"] ?? ADMISSION_DEFAULT.academicYear,
      postUtmeDeadline: map["post_utme_deadline"] ?? ADMISSION_DEFAULT.postUtmeDeadline,
      capsStartDate: map["caps_start_date"] ?? ADMISSION_DEFAULT.capsStartDate,
      capsEndDate: map["caps_end_date"] ?? ADMISSION_DEFAULT.capsEndDate,
      screeningFee: num("screening_fee", ADMISSION_DEFAULT.screeningFee),
      minUtmeScore: num("min_utme_score", ADMISSION_DEFAULT.minUtmeScore),
      schoolFeeNew: num("school_fee_new", ADMISSION_DEFAULT.schoolFeeNew),
      schoolFeeReturning: num("school_fee_returning", ADMISSION_DEFAULT.schoolFeeReturning),
      acceptanceFee: num("acceptance_fee", ADMISSION_DEFAULT.acceptanceFee),
      putmePortal: map["putme_portal"] ?? ADMISSION_DEFAULT.putmePortal,
    }
  } catch {
    return ADMISSION_DEFAULT
  }
}
