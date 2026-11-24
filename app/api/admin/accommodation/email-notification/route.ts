import { hasTrustedAdminRole } from "@/lib/admin-role"
import { createServerClient } from "@supabase/ssr"
import { type NextRequest, NextResponse } from "next/server"
import { createServiceClient } from "@/lib/supabase/service"
import {queueNotification} from "@/lib/notifications/queue"
import {createHash} from "node:crypto"

export async function POST(req: NextRequest) {
  // The admin page is protected by the Supabase session. Requiring a separate
  // localStorage password here made valid admins fail with Unauthorized.
  let response = NextResponse.next({ request: req })
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => req.cookies.getAll(),
        setAll: (cookiesToSet) => {
          cookiesToSet.forEach(({ name, value }) => req.cookies.set(name, value))
          response = NextResponse.next({ request: req })
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
        },
      },
    },
  )
  const { data: { user } } = await supabase.auth.getUser()
  if (!user || !hasTrustedAdminRole(user)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { accommodationId } = await req.json().catch(() => ({}))
  if (!accommodationId) return NextResponse.json({ error: "accommodationId required" }, { status: 400 })

  const db = createServiceClient()
  const { data: accommodation, error: accommodationError } = await db
    .from("accommodations")
    .select("id,name,location,type,min_price,max_price,rooms_available,amenities,description,image_url,is_available")
    .eq("id", accommodationId)
    .single()

  if (accommodationError || !accommodation) return NextResponse.json({ error: "Accommodation not found" }, { status: 404 })
  if (!accommodation.is_available) return NextResponse.json({ error: "Make the accommodation available before notifying users" }, { status: 400 })

  const {data:prefs,error:prefError}=await db.from("email_preferences")
    .select("email").eq("accommodation_updates",true).limit(200)
  if(prefError)return NextResponse.json({error:"Cannot load accommodation subscribers"},{status:503})
  const subscribers=(prefs||[]).filter(x=>typeof x.email==="string")
  if(!subscribers.length)return NextResponse.json({error:"No accommodation subscribers"},{status:400})
  let queued=0
  for(const recipient of subscribers){
    const key=createHash("sha256").update(recipient.email.toLowerCase()).digest("hex")
    const result=await queueNotification({
      recipientEmail:recipient.email,eventType:"accommodation_update",
      subject:"🏠 New verified student accommodation",
      payload:{title:accommodation.name+" is available",
        message:"New accommodation information is available on TobixFuoye. Confirm availability before making any payment.",
        url:"https://tobixfuoye.com.ng/accommodation"},
      idempotencyKey:"new-accommodation:"+accommodation.id+":"+key
    })
    if(result.queued)queued++
  }
  return NextResponse.json({ok:true,accommodationId:accommodation.id,queued})
}
