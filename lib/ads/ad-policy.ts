/** Shared ad presentation and eligibility policy.
 * A visitor must never be trapped behind advertising.
 * Interstitials are a courtesy interruption: one per session, clearly dismissible,
 * and removed automatically even when a user does nothing.
 */
export const INTERSTITIAL_SKIP_AFTER_MS = 3000
export const INTERSTITIAL_AUTO_CLOSE_MS = 6000
export const INTERSTITIAL_FIRST_SHOW_DELAY_MS = 2500
export const INTERSTITIAL_SESSION_KEY = "tbx-ad-interstitial-shown-v2"
export const INTERSTITIAL_RECENT_KEY = "tbx-ad-interstitial-last-v2"
export const INTERSTITIAL_COOLDOWN_MS = 30 * 60 * 1000

export const AD_VARIANTS = ["card","banner","short","large","interstitial","floating"] as const
export type AdVariant = (typeof AD_VARIANTS)[number]
export const AD_TARGETS = ["all","home","accommodation","talk","talk_post","courses","admission","jamb","study"] as const
export type AdTarget = (typeof AD_TARGETS)[number]
export const AD_PLACEMENTS = ["inline","after_card","after_two_cards","interstitial"] as const

export function adTargetForPath(pathname: string): AdTarget | null {
  if (pathname === "/") return "home"
  if (pathname === "/exam-practice" || pathname.startsWith("/exam-practice/course/") || pathname.startsWith("/study-resources")) return "study"
  if (pathname.startsWith("/accommodation")) return "accommodation"
  if (pathname === "/talk" || pathname.startsWith("/talk/category/")) return "talk"
  if (pathname.startsWith("/talk/")) return "talk_post"
  if (pathname.startsWith("/courses")) return "courses"
  if (pathname.startsWith("/admission")) return "admission"
  if (pathname.startsWith("/jamb-guide")) return "jamb"
  return null // Global ads are still eligible on non-sensitive public pages.
}

/** No interstitial on exams, private actions, forms, payments or onboarding. */
export function isInterstitialSafePath(pathname: string): boolean {
  if (!pathname || !pathname.startsWith("/")) return false
  // Catalog browsing is eligible, but the actual exam and score flow never is.
  const path = pathname.toLowerCase()
  // Study catalog is browseable, but every actual CBT session, results page,
  // attempt detail and question page is strictly excluded from pop-ups.
  if (path.startsWith("/exam-practice/")) return false
  if (path.startsWith("/accommodation/roommate") || path.startsWith("/accommodation/request")) return false
  return ![
    "/admin", "/auth", "/maintenance", "/payment", "/booking", "/checkout", "/partner", "/advertise",
    "/exam-practice/exams", "/exam-practice/test", "/exam-practice/result", "/exam-practice/review", "/exam-practice/attempts",
    "/contact", "/review-support", "/profile", "/account", "/privacy",
    "/data-deletion", "/terms", "/api", "/list-hostel", "/become-tutor"
  ].some(prefix => path === prefix || path.startsWith(prefix + "/"))
}

/** Reject javascript:, protocol-relative redirects, invalid links and hidden schemes. */
export function safeAdHref(value: unknown): string | null {
  if (typeof value !== "string") return null
  const href = value.trim()
  if (!href || href.length > 2048 || /[\x00-\x1f\x7f]/.test(href)) return null
  if (href.startsWith("/") && !href.startsWith("//") && !href.startsWith("/\\")) return href
  try {
    const url = new URL(href)
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null
  } catch { return null }
}

export function safeAdImage(value: unknown): string | null {
  const url = safeAdHref(value)
  return url && (url.startsWith("https://") || url.startsWith("/")) ? url : null
}
