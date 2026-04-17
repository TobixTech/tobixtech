import { createServerClient } from "@supabase/ssr"
import { NextResponse, type NextRequest } from "next/server"

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          )
        },
      },
    },
  )

  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { pathname } = request.nextUrl

  // /admin requires the 2-PIN gate (admin-access cookie), NOT a Supabase user.
  // /admin-login is the gate itself, so it must stay reachable.
  if (pathname.startsWith("/admin") && pathname !== "/admin-login") {
    const hasAdminCookie = request.cookies.get("admin-access")?.value === "granted"
    if (!hasAdminCookie) {
      const url = request.nextUrl.clone()
      url.pathname = "/admin-login"
      return NextResponse.redirect(url)
    }
  }

  return supabaseResponse
}
