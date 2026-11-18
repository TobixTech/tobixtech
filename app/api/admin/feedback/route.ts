import { NextResponse } from "next/server"
import { createServiceClient } from "@/lib/supabase/service"
import { requireCbtAdmin } from "@/lib/cbt/admin"

export const dynamic = "force-dynamic"
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const statuses = new Set(["new","in_progress","resolved","closed"])
const kinds = new Set(["review","bug","suggestion","feature","contribution","contact"])
function forbidden() {
  return NextResponse.json({ error: "Administrator access required. Verify your server-managed admin role." }, { status: 403 })
}

export async function GET() {
  if (!(await requireCbtAdmin())) return forbidden()
  const db = createServiceClient()
  const { data, error } = await db.from("site_feedback")
    .select("id,kind,status,display_name,email,subject,message,rating,page_path,approved,admin_note,created_at,updated_at,resolved_at")
    .order("created_at",{ascending:false}).limit(200)
  if (error) {
    console.error("[admin/feedback] inbox query failed",error)
    return NextResponse.json({error:"The feedback inbox isn't ready. Confirm the site_feedback migration has been applied."},{status:503})
  }
  return NextResponse.json({items:data??[],sample:"Latest 200 requests"},{
    headers:{"Cache-Control":"private, no-store"},
  })
}

export async function PATCH(request:Request) {
  const admin=await requireCbtAdmin()
  if(!admin)return forbidden()
  let body:Record<string,unknown>
  try {
    const raw=await request.text()
    if(Buffer.byteLength(raw,"utf8")>4096)return NextResponse.json({error:"Request too large"},{status:413})
    body=JSON.parse(raw)
    if(!body || Array.isArray(body) || typeof body!=="object")throw Error("Invalid")
  } catch {return NextResponse.json({error:"Invalid request"},{status:400})}
  const id=typeof body.id==="string"?body.id:""
  if(!uuid.test(id))return NextResponse.json({error:"Invalid record ID"},{status:400})
  const patch:Record<string,unknown>={}
  if(body.status!==undefined) {
    if(typeof body.status!=="string" || !statuses.has(body.status))return NextResponse.json({error:"Invalid status"},{status:400})
    patch.status=body.status
    patch.resolved_at=body.status==="resolved"?new Date().toISOString():null
  }
  if(body.admin_note!==undefined) {
    if(typeof body.admin_note!=="string"||body.admin_note.length>3000)return NextResponse.json({error:"Note must be 3000 characters or fewer"},{status:400})
    patch.admin_note=body.admin_note.trim()||null
  }
  const db=createServiceClient()
  if(body.approved!==undefined){
    if(typeof body.approved!=="boolean")return NextResponse.json({error:"Invalid review approval"},{status:400})
    const {data:entry,error}=await db.from("site_feedback").select("kind").eq("id",id).maybeSingle()
    if(error)return NextResponse.json({error:"Unable to load entry"},{status:503})
    if(!entry)return NextResponse.json({error:"Record not found"},{status:404})
    if(entry.kind!=="review")return NextResponse.json({error:"Only public reviews can be approved"},{status:422})
    patch.approved=body.approved
  }
  if(!Object.keys(patch).length)return NextResponse.json({error:"No changes supplied"},{status:400})
  patch.updated_at=new Date().toISOString()
  const {data,error}=await db.from("site_feedback").update(patch).eq("id",id)
    .select("id,kind,status,display_name,email,subject,message,rating,page_path,approved,admin_note,created_at,updated_at,resolved_at")
    .maybeSingle()
  if(error || !data) {
    console.error("[admin/feedback] update failed",error)
    return NextResponse.json({error:"Could not update request"},{status:error?503:404})
  }
  return NextResponse.json({item:data,updated_by:admin.id},{headers:{"Cache-Control":"private, no-store"}})
}
