import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"

async function requireAdmin() {
  const session = await createClient()
  const { data: { user }, error } = await session.auth.getUser()
  return !error && (user?.app_metadata?.role === "admin" || user?.app_metadata?.is_admin === true)
}

const statuses = new Set(["new","in_review","resolved","rejected","spam"])
const noStore = { "Cache-Control": "no-store" }

export async function GET(request: Request) {
  if (!(await requireAdmin())) return NextResponse.json({error:"Forbidden"}, {status:403})
  const status = new URL(request.url).searchParams.get("status")
  if (status && !statuses.has(status)) return NextResponse.json({error:"Invalid status"}, {status:400})
  const db = createServiceClient()
  let query = db.from("student_feedback").select("id,category,area,display_name,email,subject,message,rating,status,approved_for_public,admin_note,created_at,updated_at")
    .order("created_at",{ascending:false}).limit(200)
  if(status) query=query.eq("status",status)
  const {data,error}=await query
  if(error) return NextResponse.json({error:"Unable to load feedback"},{status:500})
  return NextResponse.json({items:data??[]},{headers:noStore})
}

export async function PATCH(request: Request) {
  if (!(await requireAdmin())) return NextResponse.json({error:"Forbidden"}, {status:403})
  let body:Record<string,unknown>
  try { body=await request.json() } catch {return NextResponse.json({error:"Invalid JSON"},{status:400})}
  const id=typeof body.id==="string"?body.id:""
  if(!/^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(id)) return NextResponse.json({error:"Invalid ID"},{status:400})
  const patch:Record<string,unknown>={updated_at:new Date().toISOString()}
  if("status" in body) {
    if(typeof body.status!=="string" || !statuses.has(body.status)) return NextResponse.json({error:"Invalid status"},{status:400})
    patch.status=body.status
  }
  if("admin_note" in body) {
    if(body.admin_note!==null && typeof body.admin_note!=="string")return NextResponse.json({error:"Invalid note"},{status:400})
    patch.admin_note=typeof body.admin_note==="string"?body.admin_note.trim().slice(0,2000):null
  }
  if("approved_for_public" in body) {
    if(typeof body.approved_for_public!=="boolean")return NextResponse.json({error:"Invalid approval"},{status:400})
    patch.approved_for_public=body.approved_for_public
  }
  const db=createServiceClient()
  // Enforce that only non-rejected reviews can be published.
  if(patch.approved_for_public===true){
    const {data:item}=await db.from("student_feedback").select("category,status").eq("id",id).maybeSingle()
    if(!item || item.category!=="review" || ["rejected","spam"].includes(item.status) || ["rejected","spam"].includes(String(patch.status)))
      return NextResponse.json({error:"Only non-rejected reviews may be published"},{status:400})
  }
  if(patch.status==="rejected" || patch.status==="spam")patch.approved_for_public=false
  const {data,error}=await db.from("student_feedback").update(patch).eq("id",id)
    .select("id,status,approved_for_public,admin_note").maybeSingle()
  if(error)return NextResponse.json({error:"Unable to update feedback"},{status:500})
  if(!data)return NextResponse.json({error:"Feedback not found"},{status:404})
  return NextResponse.json({item:data},{headers:noStore})
}
