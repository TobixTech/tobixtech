import {NextRequest,NextResponse} from "next/server"
import {createClient} from "@/lib/supabase/server"
import {createServiceClient} from "@/lib/supabase/service"
import {hasTrustedAdminRole} from "@/lib/admin-role"
import {DEFAULT_MAINTENANCE_TITLE,DEFAULT_MAINTENANCE_MESSAGE,normalizeMaintenancePath} from "@/lib/site-maintenance"

export const dynamic="force-dynamic"
const headers={"Cache-Control":"no-store"}
async function authorized(){
 const client=await createClient()
 const {data:{user},error}=await client.auth.getUser()
 return !error&&hasTrustedAdminRole(user)
}
export async function GET(){
 if(!(await authorized()))return NextResponse.json({error:"Forbidden"},{status:403})
 const db=createServiceClient()
 const {data,error}=await db.from("site_maintenance_rules")
  .select("path,enabled,include_children,title,message,updated_at").order("path")
 if(error)return NextResponse.json({error:"Could not load maintenance settings"},{status:503})
 return NextResponse.json({rules:data??[]},{headers})
}
export async function PUT(request:NextRequest){
 if(!(await authorized()))return NextResponse.json({error:"Forbidden"},{status:403})
 let input:Record<string,unknown>
 try{input=await request.json()}catch{return NextResponse.json({error:"Invalid JSON"},{status:400})}
 const path=typeof input.path==="string"?normalizeMaintenancePath(input.path):null
 const title=typeof input.title==="string"?input.title.trim():""
 const message=typeof input.message==="string"?input.message.trim():""
 if(!path||typeof input.enabled!=="boolean"||typeof input.include_children!=="boolean" ||
   title.length<5||title.length>120||message.length<10||message.length>600)
  return NextResponse.json({error:"Enter a valid page path, title, description and enabled setting"},{status:400})
 const db=createServiceClient()
 const {data,error}=await db.from("site_maintenance_rules")
  .upsert({path,enabled:input.enabled,include_children:path==="*"?false:input.include_children,
   title,message,updated_at:new Date().toISOString()},{onConflict:"path"})
  .select("path,enabled,include_children,title,message,updated_at").single()
 if(error||!data)return NextResponse.json({error:"Unable to save page availability"},{status:500})
 return NextResponse.json({rule:data},{headers})
}
export async function DELETE(request:NextRequest){
 if(!(await authorized()))return NextResponse.json({error:"Forbidden"},{status:403})
 const path=normalizeMaintenancePath(request.nextUrl.searchParams.get("path")??"")
 if(!path||path==="*")return NextResponse.json({error:"The global maintenance rule cannot be removed"},{status:400})
 const db=createServiceClient()
 const {error}=await db.from("site_maintenance_rules").delete().eq("path",path)
 if(error)return NextResponse.json({error:"Unable to remove page rule"},{status:500})
 return NextResponse.json({success:true},{headers})
}
