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
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
}
