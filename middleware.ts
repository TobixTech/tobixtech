import { updateSession } from "@/lib/supabase/middleware"
import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

// Protected course content routes (PIN-gated)
const protectedCourseRoutes = [
  "/courses/meta-facebook-ads/content",
  "/courses/web-development-fundamentals/content",
  "/courses/react-nextjs-bootcamp/content",
]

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

  // Supabase session refresh + /admin route protection
  return await updateSession(request)
}

export const config = {
  matcher: [
    // Exclude static assets AND the webhook endpoints from middleware entirely
    "/((?!_next/static|_next/image|favicon.ico|api/whatsapp/webhook|api/paystack/webhook|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
}
