import { hasTrustedAdminRole } from "@/lib/admin-role"
import { createServerClient } from "@supabase/ssr"
import { type NextRequest, NextResponse } from "next/server"
import { createServiceClient } from "@/lib/supabase/service"
import { sendEmail } from "@/lib/email"
import {queueNotification} from "@/lib/notifications/queue"
import {createHash,createHmac,randomUUID,timingSafeEqual} from "node:crypto"
import {
  MAX_CAMPAIGN_RECIPIENTS, MAX_PASTED_RECIPIENT_CHARS, encodeCampaignAudience,
  isCampaignProfileId, normalizeCampaignEmail, resolveCampaignSelection, type CampaignStudent,
} from "@/lib/email-campaign-selection"

const REVIEW_LIFETIME_MS = 10 * 60_000
const CAPACITY_ERROR = "There are too many eligible students to load this audience safely."
const noStore = { "Cache-Control": "private, no-store" }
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

async function eligibleStudents(db: ReturnType<typeof createServiceClient>) {
  const eligible = new Map<string, CampaignStudent>()
  let after: string | undefined
  for (;;) {
    const query = db.from("user_profiles").select("id,email,name").not("email","is",null).order("id").limit(250)
    const {data:profiles,error:profileError} = await (after ? query.gt("id",after) : query)
    if(profileError)throw new Error("Could not load registered students")
    if(!profiles?.length)break
    for(let offset=0; offset<profiles.length; offset+=70){
      const batch=profiles.slice(offset,offset+70)
      const emails=[...new Set(batch.map(profile=>normalizeCampaignEmail(profile.email)).filter(Boolean))]
      if(!emails.length)continue
      // Marketing consent is separate from a registered or otherwise supplied address.
      const {data:prefs,error:prefError}=await db.from("email_preferences")
        .select("email").eq("opted_in",true).eq("consent_source","student_opt_in").in("email",emails)
      if(prefError)throw new Error("Could not check marketing consent")
      const optedIn=new Set((prefs||[]).map(row=>normalizeCampaignEmail(row.email)))
      for(const profile of batch){
        const email=normalizeCampaignEmail(profile.email)
        if(email && isCampaignProfileId(profile.id) && optedIn.has(email) && !eligible.has(email)){
          eligible.set(email,{id:profile.id,email,name:profile.name||"Student"})
          if(eligible.size>MAX_CAMPAIGN_RECIPIENTS)throw new Error(CAPACITY_ERROR)
        }
      }
    }
    if(profiles.length<250)break
    after=profiles[profiles.length-1].id
  }
  return [...eligible.values()].sort((a,b)=>a.email.localeCompare(b.email))
}

function selectionInput(body: Record<string,unknown>) {
  const recipientIds=body.recipientIds ?? []
  const pastedRecipients=body.pastedRecipients ?? ""
  if(!Array.isArray(recipientIds) || recipientIds.length>MAX_CAMPAIGN_RECIPIENTS ||
     !recipientIds.every(isCampaignProfileId) || typeof pastedRecipients!=="string" ||
     pastedRecipients.length>MAX_PASTED_RECIPIENT_CHARS)return null
  return {ids:recipientIds.map(id=>id.toLowerCase()),pasted:pastedRecipients}
}

function reviewSignature(expiry: number, fingerprint: string) {
  const secret=process.env.SUPABASE_SERVICE_ROLE_KEY
  if(!secret)throw new Error("Campaign review signing is unavailable")
  return createHmac("sha256",secret).update("tobix:email-campaign-review:v1:").update(String(expiry)).update(":").update(fingerprint).digest("hex")
}

function checkReview(token: unknown, fingerprint: string) {
  if(typeof token!=="string"||!/^\d{13}\.[0-9a-f]{64}$/.test(token))return false
  const [time,signature]=token.split(".")
  const expiry=Number(time)
  const now=Date.now()
  return expiry>=now && expiry<=now+REVIEW_LIFETIME_MS &&
    timingSafeEqual(Buffer.from(signature,"hex"),Buffer.from(reviewSignature(expiry,fingerprint),"hex"))
}

export async function GET(req: NextRequest) {
  if (!(await requireAdmin(req))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const db = createServiceClient()
  if(req.nextUrl.searchParams.get("view")==="eligible"){
    try{return NextResponse.json({students:await eligibleStudents(db)},{headers:noStore})}
    catch(error){return NextResponse.json({error:error instanceof Error && error.message===CAPACITY_ERROR ? CAPACITY_ERROR : "Could not verify eligible students"},{status:503,headers:noStore})}
  }
  const { data, error } = await db.from("email_campaigns").select("*").order("created_at", { ascending: false }).limit(50)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ campaigns: data || [] }, {headers:noStore})
}

export async function POST(req: NextRequest) {
  const admin = await requireAdmin(req)
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const body = await req.json().catch(() => null)
  if(!body || typeof body!=="object" || Array.isArray(body))return NextResponse.json({error:"Invalid campaign request"},{status:400})
  const action = body.action || "draft"
  if(!["draft","review","send","test"].includes(action))return NextResponse.json({error:"Invalid campaign action"},{status:400})
  const id = clean(body.id, 80)
  if(id && !isCampaignProfileId(id))return NextResponse.json({error:"Invalid campaign ID"},{status:400})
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
  const selection=selectionInput(body)
  if(!selection)return NextResponse.json({error:"Invalid recipient selection or selection over the limit"},{status:400})
  let resolved:ReturnType<typeof resolveCampaignSelection<CampaignStudent>>
  try{
    resolved=resolveCampaignSelection(selection.ids.length || selection.pasted.trim() ? await eligibleStudents(db) : [],selection.ids,selection.pasted)
  }catch(error){
    return NextResponse.json({error:error instanceof Error && error.message===CAPACITY_ERROR ? CAPACITY_ERROR : "Could not verify subscriber consent"},{status:503})
  }
  const {selected:list,...summary}=resolved
  if (action === "draft") {
    payload.audience=encodeCampaignAudience(list.map(student=>student.id))
    if(id){
      const {data,error}=await db.from("email_campaigns").update(payload)
        .eq("id",id).eq("status","draft").select().maybeSingle()
      if(error)return NextResponse.json({error:"Unable to update draft"},{status:500})
      if(!data)return NextResponse.json({error:"Draft not found or already queued"},{status:409})
      return NextResponse.json({campaign:data,summary})
    }
    const {data,error}=await db.from("email_campaigns").insert(payload).select().single()
    if(error)return NextResponse.json({error:"Unable to save draft"},{status:500})
    return NextResponse.json({campaign:data,summary})
  }
  if (!list.length) return NextResponse.json({error:"No eligible recipients selected. Enter or select opted-in registered students first.",summary},{status:action==="send"?409:400,headers:noStore})
  const sendId=action==="review" ? id||randomUUID() : body.reviewId
  if(!isCampaignProfileId(sendId)||(id&&sendId!==id))return NextResponse.json({error:"Review recipients before queuing."},{status:409,headers:noStore})
  // Bind the specific message and recipient address snapshot to this admin and campaign.
  const fingerprint=JSON.stringify([admin.id,id,sendId,payload.name,payload.headline,payload.template_type,
    payload.subject,payload.preheader,payload.content,payload.cta_label,payload.cta_url,
    list.map(student=>[student.id,student.email])])
  if(action==="review"){
    const expiry=Date.now()+REVIEW_LIFETIME_MS
    return NextResponse.json({students:list,summary,reviewId:sendId,reviewToken:expiry+"."+reviewSignature(expiry,fingerprint)},{headers:noStore})
  }
  if(!checkReview(body.reviewToken,fingerprint))return NextResponse.json({error:"Recipients or message changed, or the review expired. Review again before queuing."},{status:409,headers:noStore})
  const { count,error:rateError } = await db.from("email_campaigns").select("id", { count: "exact", head: true }).gte("created_at", new Date(Date.now() - 3600000).toISOString()).in("status", ["queued", "sending", "sent", "sent_with_errors"])
  if(rateError)return NextResponse.json({error:"Campaign queue is temporarily unavailable"},{status:503})
  if ((count || 0) >= MAX_CAMPAIGNS_PER_HOUR) return NextResponse.json({ error: "Hourly campaign limit reached. Try again later.", retryAfterSeconds: 3600 }, { status: 429 })
  // Persist the reviewed UUID even for a new campaign so replay cannot create duplicates.
  // The existing outbox helper and dispatcher still recheck consent at queue and delivery.
  const sendPayload={...payload,audience:"selected_profiles",status:"sending",recipient_count:list.length}
  const campaignQuery=id
    ?db.from("email_campaigns").update(sendPayload).eq("id",id).eq("status","draft").select().maybeSingle()
    :db.from("email_campaigns").insert({...sendPayload,id:sendId}).select().maybeSingle()
  const {data:campaign,error:createError}=await campaignQuery
  if(createError||!campaign)return NextResponse.json({error:"Campaign could not be queued or was already submitted"},{status:409})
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
  if(!queued)return NextResponse.json({
    error:"No emails were queued. Refresh eligible students and review a new campaign before retrying.",
    campaignId:campaign.id,queued,failed,totalRecipients:list.length,
  },{status:409,headers:noStore})
  return NextResponse.json({
    ok:true,campaignId:campaign.id,queued,failed,totalRecipients:list.length
  },{headers:noStore})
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
