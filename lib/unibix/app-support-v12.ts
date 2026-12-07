import "server-only"
import type { createServiceClient } from "@/lib/supabase/service"
import type { MobileIdentity } from "./identity"

type DB = ReturnType<typeof createServiceClient>
type Action = "app-support-overview" | "app-support-review" | "app-support-ticket"
type Json = Record<string, unknown>
export const appSupportTable = "unibix_app_support"
export const appSupportCategories = ["account","cbt","accommodation","technical","other"] as const
export const appSupportStates = ["received","in_review","resolved"] as const
export const appSupportFields = "id,kind,category,rating,subject,message,student_reply,status,revision,created_at,updated_at"
const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i
const badChars = /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f\u202a-\u202e\u2066-\u2069]/u
const singleBadChars = /[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/u
export const appSupportEnabled = () => process.env.UNIBIX_APP_SUPPORT_ENABLED === "1"
export function isAppSupportAction(value: unknown): value is Action {
  return value === "app-support-overview" || value === "app-support-review" || value === "app-support-ticket"
}
export function appSupportReply(body: unknown, status=200) {
  return Response.json(body, { status, headers: { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } })
}
const unavailable = () => appSupportReply({error:"Review and support is unavailable right now."},503)
const isRow = (x: unknown): x is Json => !!x && typeof x === "object" && !Array.isArray(x)
export const appSupportId = (x: unknown): x is string => typeof x === "string" && uuid.test(x)
export function appSupportText(x: unknown,min:number,max:number,multiline=true) {
  if (typeof x !== "string" || x.length > max || (multiline ? badChars : singleBadChars).test(x)) return null
  const text = x.trim()
  return text.length < min ? null : text
}

export function appSupportCard(raw: unknown) {
  if (!isRow(raw) || !appSupportId(raw.id) || (raw.kind !== "review" && raw.kind !== "ticket") ||
      !appSupportStates.some(state=>state===raw.status) ||
      typeof raw.revision !== "number" || !Number.isSafeInteger(raw.revision) || raw.revision < 1 || raw.revision > 1_000_000 ||
      typeof raw.created_at !== "string" || !Number.isFinite(Date.parse(raw.created_at)) ||
      typeof raw.updated_at !== "string" || !Number.isFinite(Date.parse(raw.updated_at))) return null
  const message = appSupportText(raw.message,raw.kind==="review"?0:12,raw.kind==="review"?1000:1600)
  if (message === null) return null
  const review = raw.kind === "review"
  const rating = review && typeof raw.rating === "number" && Number.isInteger(raw.rating) && raw.rating >= 1 && raw.rating <= 5 ? raw.rating : null
  const subject = review ? null : appSupportText(raw.subject,3,90,false)
  const category = appSupportCategories.find(item=>item===raw.category) ?? null
  if (review ? rating === null || raw.category !== null || raw.subject !== null : subject === null || category === null || raw.rating !== null) return null
  const reply = raw.student_reply === null ? null : appSupportText(raw.student_reply,1,1200)
  if ((raw.student_reply !== null && reply === null) || (review && reply !== null)) return null
  return { id:raw.id, kind:raw.kind, category, rating, subject, message, reply, status:raw.status,
    revision:raw.revision, createdAt:raw.created_at, updatedAt:raw.updated_at }
}

export async function appSupportApi(db: DB, identity: MobileIdentity, owner:{auth_user_id:string|null}, action:Action, input:Json) {
  if (!identity || !appSupportId(identity.userId) || owner?.auth_user_id !== identity.userId) return appSupportReply({error:"Sign in required."},403)
  if (!appSupportEnabled()) return unavailable()
  try {
    if (action === "app-support-overview") {
      const {data,error}=await db.from(appSupportTable).select(appSupportFields).eq("owner_uid",identity.userId)
        .order("created_at",{ascending:false}).order("id",{ascending:false}).limit(40)
      if(error||!Array.isArray(data)) return unavailable()
      const items=data.map(appSupportCard)
      return items.some(i=>!i)?unavailable():appSupportReply({items})
    }
    const review=action==="app-support-review"
    const message=appSupportText(input.p_message, review?0:12, review?1000:1600)
    const category=review?null:appSupportCategories.find(x=>x===input.p_category)??null
    const subject=review?null:appSupportText(input.p_subject,3,90,false)
    const rating=review && typeof input.p_rating==="number" && Number.isInteger(input.p_rating)
      && input.p_rating>=1&&input.p_rating<=5?input.p_rating:null
    if(message===null||(review?rating===null:!category||!subject))return appSupportReply({error:"Check your rating or message and try again."},400)
    const {data,error}=await db.rpc("unibix_app_support_submit",{
      p_owner:identity.userId,p_kind:review?"review":"ticket",p_category:category,p_rating:rating,p_subject:subject,p_message:message,
    })
    if(error||!isRow(data)) return unavailable()
    if(data.result==="limited")return appSupportReply({error:"Submission limit reached. Try again later."},429)
    if((data.result!=="recorded"&&data.result!=="existing")||!appSupportId(data.id))return unavailable()
    return appSupportReply({id:data.id},data.result==="recorded"?201:200)
  } catch { return unavailable() }
}
