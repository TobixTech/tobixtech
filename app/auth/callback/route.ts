import { hasTrustedAdminRole } from "@/lib/admin-role"
import { createClient } from "@/lib/supabase/server"
import { NextRequest, NextResponse } from "next/server"

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl
  const code = searchParams.get("code")
  // Default redirect is home, not admin - admin access is protected by middleware
  const requested = searchParams.get("next") ?? "/"
  const next = /^\/(?![\/\\])/.test(requested) && !/[\\\u0000-\u001f]/.test(requested) ? requested : "/"

  if (code) {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) {
      // Check if user is admin and next param is /admin
      const { data: { user } } = await supabase.auth.getUser()
      if (next.startsWith("/admin") && hasTrustedAdminRole(user)) {
        return NextResponse.redirect(`${origin}${next}`)
      }
      // For non-admin or if next isn't /admin, redirect to the specified next or home
      if (!next.startsWith("/admin")) {
        return NextResponse.redirect(`${origin}${next}`)
      }
      // Admin route requested but user is not admin - go home
      return NextResponse.redirect(`${origin}/`)
    }
  }

  return NextResponse.redirect(`${origin}/auth/error`)
}
