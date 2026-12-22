import { appDocument } from "@/lib/unibix/discovery"
import { appOrigin, appRoute } from "@/lib/unibix/app-host"
import { updateSession } from "@/lib/supabase/middleware"
import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import {selectMaintenanceRule,type MaintenanceRule} from "@/lib/site-maintenance"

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

// Short-lived in-memory snapshot reduces latency for normal public pages.
// Admin saves become effective on the next cache refresh (at most ~10 seconds).
let maintenanceCache:{expires:number;rules:MaintenanceRule[]}|null=null
async function activeMaintenanceRules():Promise<MaintenanceRule[]> {
 if(maintenanceCache && Date.now()<maintenanceCache.expires)return maintenanceCache.rules
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL
 const key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
 if(!url||!key)return []
 try {
  const controller=new AbortController()
  const timeout=setTimeout(()=>controller.abort(),1500)
  try{
   const endpoint=(url.endsWith("/")?url.slice(0,-1):url)+"/rest/v1/site_maintenance_rules?select=path,enabled,include_children,title,message&enabled=eq.true"
   const response=await fetch(endpoint,{headers:{apikey:key,Authorization:"Bearer "+key},cache:"no-store",signal:controller.signal})
   if(!response.ok)throw new Error("Status rules unavailable")
   const rules=await response.json() as MaintenanceRule[]
   maintenanceCache={rules,expires:Date.now()+10000}
   return rules
  }finally{clearTimeout(timeout)}
 }catch{
  // Keep the last successfully loaded policy on transient outages.
  return maintenanceCache?.rules??[]
 }
}
function bypassMaintenance(path:string):boolean {
 return ["/admin","/auth","/api","/maintenance","/_next"].some(root=>path===root||path.startsWith(root+"/")) ||
  path==="/robots.txt" || path==="/ads.txt" || path==="/sitemap.xml" ||
  path==="/favicon.ico" || /\.(?:css|js|json|xml|txt|svg|png|jpe?g|gif|webp|ico|woff2?|map|pdf)$/i.test(path)
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  if(request.nextUrl.origin===appOrigin && (request.method==="GET"||request.method==="HEAD")){
    const document=appDocument(pathname)
    if(document)return document
  }
  const app = appRoute(new URL(request.url),request.method,request.headers.get("user-agent")||"")
  if(app?.kind==="deny")return new NextResponse(null,{status:404,headers:{"Cache-Control":"no-store"}})
  if(app?.kind==="download"||app?.kind==="tab"){
    const target=app.kind==="download"?new URL("https://tobixfuoye.com.ng/unibix"):new URL("/uni",request.url)
    if(app.kind==="tab")target.hash=app.tab
    return NextResponse.redirect(target,{status:307,headers:{"Cache-Control":"private, no-store","Vary":"User-Agent"}})
  }

  // Use the canonical web host for fallback, including legacy /s analytics and cookies.
  if(request.nextUrl.hostname==="app.tobixfuoye.com.ng"){
    if(pathname==="/.well-known/assetlinks.json")return NextResponse.next()
    if(request.method!=="GET"&&request.method!=="HEAD")return new NextResponse(null,{status:405})
    const canonical=new URL("https://tobixfuoye.com.ng")
    canonical.pathname=pathname
    canonical.search=request.nextUrl.search
    return NextResponse.redirect(canonical,302)
  }

  // Third-party webhooks must bypass all auth/session logic so Meta and
  // Paystack get an instant response well under their verification timeouts.
  if (
    pathname.startsWith("/api/whatsapp/webhook") ||
    pathname.startsWith("/api/paystack/webhook")
  ) {
    return NextResponse.next()
  }

  // Full-site and per-page maintenance. Never intercept admin, auth, APIs or assets.
  if ((request.method==="GET" || request.method==="HEAD") && !bypassMaintenance(pathname)) {
    const rule=selectMaintenanceRule(app?.kind==="shell"?"/uni":pathname,await activeMaintenanceRules())
    if(rule){
      const destination=request.nextUrl.clone()
      destination.pathname="/maintenance"
      destination.search=""
      destination.searchParams.set("title",rule.title)
      destination.searchParams.set("message",rule.message)
      destination.searchParams.set("requested",pathname)
      return NextResponse.rewrite(destination,{status:503,headers:{
       "Cache-Control":"no-store,max-age=0","X-Robots-Tag":"noindex,nofollow","Retry-After":"600"
      }})
    }
  }

  if(app?.kind==="shell"){
    const target=request.nextUrl.clone()
    target.pathname="/uni"
    return NextResponse.rewrite(target,{headers:{"Vary":"User-Agent"}})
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
