"use client"

import { usePathname } from "next/navigation"
import { AdSlot } from "@/components/ads/ad-slot"

/** A predictable, lightweight fallback across public content pages.
 * No ads in admin, account, checkout or a live timed CBT attempt.
 */
export function SitewideAdPlacements() {
  const pathname = usePathname() || "/"
  const path = pathname.toLowerCase()
  if (["/admin", "/api", "/auth", "/maintenance", "/account", "/profile", "/checkout", "/payment",
    "/booking", "/contact", "/privacy", "/terms", "/data-deletion"].some(root => path === root || path.startsWith(root + "/"))) return null
  if (path.startsWith("/exam-practice/") && !path.startsWith("/exam-practice/course/") && !path.startsWith("/exam-practice/exams/")) return null
  // Pages with existing dedicated ad slots should not receive two extra banners.
  const hasDedicatedSlots = path === "/" || path === "/exam-practice" ||
    path.startsWith("/talk") || path.startsWith("/accommodation") ||
    path.startsWith("/courses") || path.startsWith("/admission")
  return <div aria-label="Sponsored content" className="mx-auto w-full max-w-6xl space-y-5 px-4 py-8">
    {!hasDedicatedSlots && <AdSlot slot="sitewide_inline" dismissKey={`sitewide-inline-${path}`} />}
    <AdSlot slot="sitewide_footer" dismissKey={`sitewide-footer-${path}`} />
  </div>
}
