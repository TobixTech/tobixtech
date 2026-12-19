import { launchEnabled } from "@/lib/unibix/launch-controls"
import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"
import { hasTrustedAdminRole } from "@/lib/admin-role"
import { authOrigin,mobileIdentity,uidPattern } from "@/lib/unibix/identity"
import { ownedProfile } from "@/lib/unibix/profile"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const listings = "unibix_marketplace_listings"
const inquiries = "unibix_marketplace_inquiries"
const reports = "unibix_marketplace_reports"
const cards = "id,category,campus,title,description,condition,price_naira,published_at,move_out_sale"
const ownCards = cards + ",state,revision,updated_at,moderation_note"
const inquirySelect = "id,listing_id,initial_message,seller_reply,created_at,replied_at,unibix_marketplace_listings!inner(title,state)"
const categories = ["textbooks","room-essentials","electronics","other"] as const
const campuses = ["oye","ikole"] as const
const conditions = ["like-new","good","fair"] as const
const reasons = ["scam","prohibited","contact-info","misleading","other"] as const
const reply = (body:unknown,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}})
const invalid = ()=>reply({error:"Check the listing or request fields and try again."},400)
const unavailable = ()=>reply({error:"The marketplace is unavailable right now."},503)
const changed = ()=>reply({error:"That item has changed or is no longer available. Refresh and try again."},409)
const stringIn = (v:unknown, values:readonly string[])=>typeof v==="string"&&values.includes(v)?v:null
const validId = (v:unknown):v is string => typeof v==="string"&&uidPattern.test(v)
const pageNumber = (v:unknown)=>v===undefined?0:typeof v==="number"&&Number.isInteger(v)&&v>=0&&v<=49?v:null
const version = (v:unknown):v is number=>typeof v==="number"&&Number.isInteger(v)&&v>0&&v<2147483647
const limit=20

function cleanText(v:unknown,min:number,max:number) {
  if(typeof v!=="string"||v.length>max||/[\p{Cc}\p{Cf}]/u.test(v.replace(/[\r\n\t]/g," ")))return null
  const s=v.normalize("NFKC").trim().replace(/\s+/g," ")
  if(s.length<min||s.length>max)return null
  // Do not collect public contact details, payment handles, or external contact links.
  if(/@|\b(?:https?|www|wa\.me|t\.me)\b|(?:\d[\s+().-]*){7}|\b(?:whatsapp|telegram|account number|bank transfer)\b/i.test(s))return null
  return s
}

async function body(request:Request) {
  const limit=4096, reader=request.body?.getReader()
  if(!reader)return null
  try{
    const decoder=new TextDecoder("utf-8",{fatal:true});let text="",bytes=0
    for(;;){
      const next=await reader.read()
      if(next.done)break
      bytes+=next.value.byteLength
      if(bytes>limit){await reader.cancel();return null}
      text+=decoder.decode(next.value,{stream:true})
    }
    const v:unknown=JSON.parse(text+decoder.decode())
    return v&&typeof v==="object"&&!Array.isArray(v)?v as Record<string,unknown>:null
  }catch{return null}
}

async function authenticate(request:Request){
  if(request.headers.has("authorization")){
    const who=await mobileIdentity(request)
    return who?{who,admin:false}:null
  }
  const authUrl=process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/,"")
  const dbUrl=(process.env.SUPABASE_URL??authUrl)?.replace(/\/$/,"")
  if(authUrl!==authOrigin||dbUrl!==authOrigin)return null
  const auth=await createClient()
  const {data:{user},error}=await auth.auth.getUser()
  const email=user?.email?.trim().toLowerCase()
  if(error||!user||user.is_anonymous||!user.email_confirmed_at||!email||!uidPattern.test(user.id))return null
  return {who:{userId:user.id,email},admin:hasTrustedAdminRole(user)}
}

export async function POST(request:Request){
  if(!request.headers.has("authorization")&&
      (request.headers.get("origin")!==new URL(request.url).origin||request.headers.get("sec-fetch-site")==="cross-site"))
    return reply({error:"Forbidden."},403)
  try{
    const v=await body(request)
    if(!v||typeof v.action!=="string")return invalid()
    const identity=await authenticate(request)
    if(!identity)return reply({error:"Sign in to Tobix Fuoye to use the marketplace."},401)
    const {who,admin}=identity, db=createServiceClient(), actor=who.userId, action=v.action
    const staff=["moderation-queue","moderate","resolve-reports"].includes(action)
    if(staff&&!admin)return reply({error:"Forbidden."},403)
    if(!staff){
      if(!await launchEnabled("marketplace",db))return reply({error:"Marketplace is paused."},404)
      const profile=await ownedProfile(db,who)
      if(!profile||profile.auth_user_id!==actor)return reply({error:"Connect your FUOYE profile first."},403)
    }

    const page=pageNumber(v.page)
    if(page===null)return invalid()
    const offset=page*limit, more=(length:number)=>length>limit&&page<49
    if(action==="draft-id")return reply({id:crypto.randomUUID()})
    if(action==="browse"){
      const category=v.category===undefined?null:stringIn(v.category,categories)
      const campus=v.campus===undefined?null:stringIn(v.campus,campuses)
      if(v.category!==undefined&&!category||v.campus!==undefined&&!campus||v.moveOut!==undefined&&typeof v.moveOut!=="boolean")return invalid()
      const search=typeof v.search==="string"?v.search.trim().normalize("NFC"):""
      if(v.search!==undefined&&(typeof v.search!=="string"||search.length>60||/[\p{Cc}\p{Cf}]/u.test(search)))return invalid()
      let query=db.from(listings).select(cards+",seller_id").eq("state","published")
      const titleSearch=search.replace(/[^\p{L}\p{N}\p{M} .'-]/gu," ").replace(/ +/g," ").trim()
      if(search&&!titleSearch)return reply({items:[],hasMore:false,moveOutAvailable:true})
      if(titleSearch)query=query.ilike("title","%"+titleSearch+"%")
      if(category)query=query.eq("category",category)
      if(campus)query=query.eq("campus",campus)
      if(v.moveOut===true)query=query.eq("move_out_sale",true).order("price_naira")
      const {data,error}=await query.order("published_at",{ascending:false}).order("id",{ascending:false}).range(offset,offset+limit)
      if(error)return unavailable()
      const items=(data as unknown as (Record<string,unknown>&{seller_id:string})[]).slice(0,limit)
        .map(({seller_id,...item})=>({...item,owned:seller_id===actor}))
      return reply({items,hasMore:more(data.length),moveOutAvailable:true})
    }
    if(action==="mine"){
      const {data,error}=await db.from(listings).select(ownCards).eq("seller_id",actor)
        .order("updated_at",{ascending:false}).order("id",{ascending:false}).range(offset,offset+limit)
      return error?unavailable():reply({items:data.slice(0,limit),hasMore:more(data.length)})
    }
    if(action==="inbox"){
      const as=v.as==="buyer"||v.as==="seller"?v.as:null
      if(!as)return invalid()
      let query=db.from(inquiries).select(inquirySelect).in("unibix_marketplace_listings.state",["published","sold"])
      query=as==="buyer"?query.eq("buyer_id",actor):query.eq("unibix_marketplace_listings.seller_id",actor)
      const {data,error}=await query.order("created_at",{ascending:false}).order("id",{ascending:false}).range(offset,offset+limit)
      return error?unavailable():reply({items:data.slice(0,limit),hasMore:more(data.length)})
    }
    if(action==="moderation-queue"){
      const [pending,open]=await Promise.all([
        db.from(listings).select(ownCards).eq("state","pending").order("updated_at").order("id").range(offset,offset+limit),
        db.from(reports).select("id,listing_id,reason,created_at,unibix_marketplace_listings!inner("+ownCards+")")
          .is("resolved_at",null).order("created_at").order("id").range(offset,offset+limit),
      ])
      if(pending.error||open.error)return unavailable()
      return reply({items:pending.data.slice(0,limit),reports:open.data.slice(0,limit),hasMore:more(Math.max(pending.data.length,open.data.length))})
    }

    if(!validId(v.id))return invalid()
    const id=v.id
    if(action==="create"||action==="edit"){
      const title=cleanText(v.title,5,80), description=cleanText(v.description,10,600)
      const category=stringIn(v.category,categories),campus=stringIn(v.campus,campuses),condition=stringIn(v.condition,conditions)
      const price=v.priceNaira
      if(!title||!description||!category||!campus||!condition||typeof price!=="number"||!Number.isInteger(price)||price<1||price>1000000)
        return reply({error:"Use a title, description, category, condition, and a whole-naira price. Leave out phone numbers, links, and payment details."},400)
      if((v.moveOutSale!==undefined&&typeof v.moveOutSale!=="boolean")||
        (v.submitForReview!==undefined&&typeof v.submitForReview!=="boolean"))return invalid()
      const nextState=v.submitForReview===true?"pending":"draft"
      const fields={title,description,category,campus,condition,price_naira:price,...(typeof v.moveOutSale==="boolean"?{move_out_sale:v.moveOutSale}:{})}
      if(action==="create"){
        const {data,error}=await db.from(listings).insert({id,seller_id:actor,...fields,state:nextState}).select(ownCards).single()
        if(error?.code==="23505"){
          const prior=await db.from(listings).select(ownCards).eq("id",id).eq("seller_id",actor).maybeSingle()
          if(prior.error)return unavailable()
          if(!prior.data)return changed()
          if(v.submitForReview===undefined)return reply({item:prior.data})
          const existing=prior.data as unknown as Record<string,unknown>
          const matches=Object.entries(fields).every(([key,value])=>existing[key]===value)
          return matches&&(existing.state===nextState||(nextState==="pending"&&existing.state==="published"))
            ?reply({item:prior.data}):changed()
        }
        return error?unavailable():reply({item:data},201)
      }
      if(!version(v.revision))return invalid()
      const {data,error}=await db.from(listings).update({...fields,state:nextState,revision:v.revision+1,updated_at:new Date().toISOString(),moderation_note:null})
        .eq("id",id).eq("seller_id",actor).eq("revision",v.revision).in("state",["draft","rejected"]).select(ownCards).maybeSingle()
      return error?unavailable():data?reply({item:data}):changed()
    }
    if(action==="submit"||action==="sold"||action==="withdraw"){
      if(!version(v.revision))return invalid()
      const states=action==="submit"?["draft"]:action==="sold"?["published"]:["draft","pending","published","rejected"]
      const state=action==="submit"?"pending":action==="sold"?"sold":"withdrawn"
      const {data,error}=await db.from(listings).update({state,revision:v.revision+1,updated_at:new Date().toISOString()})
        .eq("id",id).eq("seller_id",actor).eq("revision",v.revision).in("state",states).select(ownCards).maybeSingle()
      return error?unavailable():data?reply({item:data}):changed()
    }
    if(action==="moderate"){
      if(!version(v.revision))return invalid()
      const decision=stringIn(v.decision,["publish","reject","hide"])
      const note=v.note===undefined?null:cleanText(v.note,3,300)
      if(!decision||((decision!=="publish"||v.note!==undefined)&&!note))return invalid()
      const state=decision==="publish"?"published":decision==="hide"?"hidden":"rejected", now=new Date().toISOString()
      const {data,error}=await db.from(listings).update({
        state,revision:v.revision+1,updated_at:now,moderation_note:note,moderated_by:actor,
        ...(decision==="publish"?{published_at:now}:{}),
      }).eq("id",id).eq("revision",v.revision).in("state",decision==="hide"?["published","sold"]:["pending"])
        .select(ownCards).maybeSingle()
      return error?unavailable():data?reply({item:data}):changed()
    }
    if(action==="resolve-reports"){
      const {data,error}=await db.from(reports).update({resolved_at:new Date().toISOString(),resolved_by:actor})
        .eq("id",id).is("resolved_at",null).select("id").maybeSingle()
      return error?unavailable():data?reply({ok:true}):changed()
    }
    if(action==="report"){
      const reason=stringIn(v.reason,reasons)
      if(!reason)return invalid()
      const {data,error}=await db.rpc("unibix_marketplace_file_report",{p_listing:id,p_reporter:actor,p_reason:reason})
      return error?unavailable():data?reply({ok:true}):changed()
    }
    if(action==="inquire"||action==="reply"){
      const message=cleanText(v.message,5,240)
      if(!message)return reply({error:"Write 5–240 characters without contact links, phone numbers, or payment details."},400)
      const {data,error}=action==="inquire"
        ?await db.rpc("unibix_marketplace_inquire",{p_listing:id,p_buyer:actor,p_message:message})
        :await db.rpc("unibix_marketplace_reply",{p_inquiry:id,p_seller:actor,p_message:message})
      return error?unavailable():data?reply({ok:true}):changed()
    }
    return invalid()
  }catch{return unavailable()}
}
