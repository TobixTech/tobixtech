import { updateSession } from "@/lib/supabase/middleware"
import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

// Protected course content routes (PIN-gated)
const protectedCourseRoutes = [
  "/courses/meta-facebook-ads/content",
  "/courses/web-development-fundamentals/content",
  "/courses/react-nextjs-bootcamp/content",
]

// Routes that genuinely need the Supabase session to be refreshed/checked.
// Public marketing pages must NOT trigger Supabase here, otherwise the
// response gets `cache-control: private, no-store` which kills SEO and
// causes Googlebot to report "Redirect error" on cached / redirected URLs.
function needsSupabaseSession(pathname: string): boolean {
  return (
    pathname.startsWith("/admin") ||
    pathname.startsWith("/auth") ||
    pathname.startsWith("/api/admin")
  )
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Third-party webhooks must bypass all auth/session logic so Meta and
  // Paystack get an instant response well under their verification timeouts.
  if (
    pathname.startsWith("/api/whatsapp/webhook") ||
    pathname.startsWith("/api/paystack/webhook")
  ) {
    return NextResponse.next()
  }

  // Course PIN protection (keep existing logic)
  if (protectedCourseRoutes.some((route) => pathname.startsWith(route))) {
    const hasValidAccess = request.cookies.get("course-access")?.value
    if (!hasValidAccess) {
      const courseId = pathname.split("/")[2]
      return NextResponse.redirect(new URL(`/courses/${courseId}`, request.url))
    }
  }

  // Only run Supabase session refresh + /admin protection on routes that
  // actually need it. All public/marketing/blog/talk pages skip Supabase so
  // they stay cacheable and SEO-friendly.
  if (needsSupabaseSession(pathname)) {
    return await updateSession(request)
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    // Exclude static assets AND the webhook endpoints from middleware entirely
    "/((?!_next/static|_next/image|favicon.ico|api/whatsapp/webhook|api/paystack/webhook|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
}
