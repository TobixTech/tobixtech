import { hasTrustedAdminRole } from "@/lib/admin-role"
import { createServerClient } from "@supabase/ssr"
import { type NextRequest, NextResponse } from "next/server"
import { createServiceClient } from "@/lib/supabase/service"
import { sendEmail } from "@/lib/email"
import {queueNotification} from "@/lib/notifications/queue"
import {createHash} from "node:crypto"

const MAX_RECIPIENTS = 2000
const MAX_CAMPAIGNS_PER_HOUR = 10
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://tobixfuoye.com.ng"

async function requireAdmin(req: NextRequest) {
  let response = NextResponse.next({ request: req })
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: { getAll: () => req.cookies.getAll(), setAll: (items) => { items.forEach(({ name, value }) => req.cookies.set(name, value)); response = NextResponse.next({ request: req }); items.forEach(({ name, value, options }) => response.cookies.set(name, value, options)) } },
  })
  const { data: { user } } = await supabase.auth.getUser()
  return hasTrustedAdminRole(user) ? user : null
}

function clean(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : ""
}

function campaignHtml(input: { recipientName: string; subject: string; preheader: string; headline: string; body: string; ctaLabel: string; ctaUrl: string; unsubscribeToken: string }) {
  const esc = (v: string) => v.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] || c))
  const paragraphs = esc(input.body).split(/\n+/).filter(Boolean).map((p) => `<p style="margin:0 0 16px;color:#cbd5e1;font-size:15px;line-height:1.7;">${p}</p>`).join("")
  return `<!doctype html><html><body style="margin:0;background:#07111f;font-family:Arial,sans-serif;color:#fff"><div style="max-width:600px;margin:0 auto;padding:28px 16px"><div style="border:1px solid #164e63;border-radius:18px;overflow:hidden;background:#0f1c2e"><div style="padding:24px 28px;background:#083344"><div style="color:#67e8f9;font-weight:800;letter-spacing:.08em;font-size:12px">TOBIX TECH</div><div style="color:#94a3b8;font-size:12px;margin-top:5px">FUOYE student updates</div></div><div style="padding:30px 28px"><p style="color:#67e8f9;font-size:13px;margin:0 0 12px">Hi ${esc(input.recipientName)},</p><h1 style="font-size:28px;line-height:1.2;margin:0 0 20px;color:#fff">${esc(input.headline)}</h1>${paragraphs}${input.ctaUrl ? `<a href="${esc(input.ctaUrl)}" style="display:inline-block;margin-top:8px;background:#22d3ee;color:#082f49;padding:14px 20px;border-radius:9px;font-weight:800;text-decoration:none">${esc(input.ctaLabel || "Read more")}</a>` : ""}</div><div style="border-top:1px solid #1e3a4a;padding:20px 28px;text-align:center;color:#64748b;font-size:11px;line-height:1.6">You are receiving this because you opted in to Tobix Tech updates.<br/><a href="${SITE_URL}/api/email/unsubscribe?token=${encodeURIComponent(input.unsubscribeToken)}" style="color:#67e8f9">Unsubscribe from admin updates</a></div></div></div></body></html>`
}

async function recipients(db: ReturnType<typeof createServiceClient>) {
  // Marketing is strictly opt-in. A student providing an email for CBT or bookings
  // is not marketing consent. Historical rows without consent_source are excluded.
  const {data:prefs,error:prefError}=await db.from("email_preferences")
    .select("email,unsubscribe_token").eq("opted_in",true).eq("consent_source","student_opt_in").limit(MAX_RECIPIENTS+1)
  if(prefError)throw new Error("Could not check marketing consent")
  if(!(prefs||[]).length)return []
  const emails=(prefs||[]).map(x=>x.email.toLowerCase())
  const {data:profiles,error:profilesError}=await db.from("user_profiles")
    .select("email,name").in("email",emails)
  if(profilesError)throw new Error("Could not load confirmed recipients")
  const names=new Map((profiles||[]).filter(p=>p.email).map(p=>[p.email!.toLowerCase(),p.name||"Student"]))
  const seen=new Set<string>()
  return (prefs||[]).filter(p=>{
    const email=p.email.toLowerCase()
    if(!names.has(email)||seen.has(email))return false
    seen.add(email)
    return true
  }).map(p=>({email:p.email.toLowerCase(),name:names.get(p.email.toLowerCase())||"Student",token:p.unsubscribe_token}))
}

export async function GET(req: NextRequest) {
  if (!(await requireAdmin(req))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const db = createServiceClient()
  const { data, error } = await db.from("email_campaigns").select("*").order("created_at", { ascending: false }).limit(50)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ campaigns: data || [] })
}

export async function POST(req: NextRequest) {
  const admin = await requireAdmin(req)
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const body = await req.json().catch(() => ({}))
  const action = body.action || "draft"
  if(!["draft","send","test"].includes(action))return NextResponse.json({error:"Invalid campaign action"},{status:400})
  const id = clean(body.id, 80)
  if(id && !/^[0-9a-f]{8}-[0-9a-f-]{27,36}$/i.test(id))return NextResponse.json({error:"Invalid campaign ID"},{status:400})
  const db = createServiceClient()
  const payload = { name: clean(body.name, 100) || "Untitled campaign", headline:clean(body.headline,180) || clean(body.name,100) || "TobixFuoye update", template_type: clean(body.templateType, 40) || "custom", subject: clean(body.subject, 180), preheader: clean(body.preheader, 180), content: clean(body.content, 12000), cta_label: clean(body.ctaLabel, 60), cta_url: clean(body.ctaUrl, 500), audience: "opted_in", status: "draft", created_by: admin.id, updated_at: new Date().toISOString() }
  if (payload.cta_url && !/^https:\/\//i.test(payload.cta_url))return NextResponse.json({error:"CTA URL must use HTTPS"},{status:400})
  if (!payload.subject || !payload.content) return NextResponse.json({ error: "Subject and message are required" }, { status: 400 })
  if(action==="test"){
    if(!admin.email)return NextResponse.json({error:"Admin account has no email"},{status:400})
    const result=await sendEmail({to:admin.email,subject:"[TEST] "+payload.subject,
      html:campaignHtml({recipientName:"Admin",subject:payload.subject,preheader:payload.preheader,
      headline:payload.name,body:payload.content,ctaLabel:payload.cta_label,ctaUrl:payload.cta_url,
      unsubscribeToken:"test-preview"})})
    return result.ok?NextResponse.json({ok:true}):NextResponse.json({error:"Test send failed"},{status:503})
  }
  if (action === "draft") {
    if(id){
      const {data,error}=await db.from("email_campaigns").update(payload)
        .eq("id",id).eq("status","draft").select().maybeSingle()
      if(error)return NextResponse.json({error:"Unable to update draft"},{status:500})
      if(!data)return NextResponse.json({error:"Draft not found or already queued"},{status:409})
      return NextResponse.json({campaign:data})
    }
    const {data,error}=await db.from("email_campaigns").insert(payload).select().single()
    if(error)return NextResponse.json({error:"Unable to save draft"},{status:500})
    return NextResponse.json({campaign:data})
  }
  const { count } = await db.from("email_campaigns").select("id", { count: "exact", head: true }).gte("created_at", new Date(Date.now() - 3600000).toISOString()).in("status", ["queued", "sending", "sent", "sent_with_errors"])
  if ((count || 0) >= MAX_CAMPAIGNS_PER_HOUR) return NextResponse.json({ error: "Hourly campaign limit reached. Try again later.", retryAfterSeconds: 3600 }, { status: 429 })
  let list:Awaited<ReturnType<typeof recipients>>
  try{list=await recipients(db)}catch{return NextResponse.json({error:"Could not verify subscriber consent"},{status:503})}
  if (!list.length) return NextResponse.json({ error: "No opted-in users with valid emails found" }, { status: 400 })
  if (list.length > MAX_RECIPIENTS) return NextResponse.json({ error: `This campaign has ${list.length} eligible recipients. The maximum is ${MAX_RECIPIENTS}.` }, { status: 400 })
  // Sending an existing draft must reuse that campaign, never create a duplicate.
  const campaignQuery=id
    ?db.from("email_campaigns").update({...payload,status:"sending",recipient_count:list.length})
       .eq("id",id).eq("status","draft").select().maybeSingle()
    :db.from("email_campaigns").insert({...payload,status:"sending",recipient_count:list.length,created_by:admin.id}).select().maybeSingle()
  const {data:campaign,error:createError}=await campaignQuery
  if(createError||!campaign)return NextResponse.json({error:id?"Draft not found or already sent":"Unable to create campaign"},{status:id?409:500})
  let queued=0,failed=0
  for(const recipient of list){
    const emailDigest=createHash("sha256").update(recipient.email).digest("hex")
    const result=await queueNotification({
      eventType:"campaign_broadcast",recipientEmail:recipient.email,subject:payload.subject,
      payload:{campaignId:campaign.id,name:recipient.name,title:payload.headline,
        message:payload.content,url:payload.cta_url},
      idempotencyKey:"campaign:"+campaign.id+":"+emailDigest
    })
    if(result.queued)queued++;else failed++
    await db.from("email_campaign_sends").upsert({
      campaign_id:campaign.id,email:recipient.email,status:result.queued?"pending":"failed",
      error:result.queued?null:"Queue failure"
    },{onConflict:"campaign_id,email"})
  }
  await db.from("email_campaigns").update({
    status:queued?"queued":"failed",recipient_count:list.length,sent_count:0,
    failed_count:failed,updated_at:new Date().toISOString()
  }).eq("id",campaign.id)
  return NextResponse.json({
    ok:queued>0,campaignId:campaign.id,queued,failed,totalRecipients:list.length
  })
}

export async function DELETE(req:NextRequest){
 const admin=await requireAdmin(req)
 if(!admin)return NextResponse.json({error:"Unauthorized"},{status:401})
 const id=req.nextUrl.searchParams.get("id")?.trim()||""
 if(!/^[0-9a-f]{8}-[0-9a-f-]{27,36}$/i.test(id))
   return NextResponse.json({error:"Invalid draft ID"},{status:400})
 const db=createServiceClient()
 const {data,error}=await db.from("email_campaigns").delete()
   .eq("id",id).eq("status","draft").select("id").maybeSingle()
 if(error)return NextResponse.json({error:"Could not delete draft"},{status:500})
 if(!data)return NextResponse.json({error:"Only saved drafts can be deleted"},{status:409})
 return NextResponse.json({ok:true})
}
