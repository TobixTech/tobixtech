import {NextResponse} from "next/server"
import {createClient} from "@/lib/supabase/server"
import {createServiceClient} from "@/lib/supabase/service"
import {hasTrustedAdminRole} from "@/lib/admin-role"
import {storageConfigured,storageConfigIssues} from "@/lib/media/s3"

export const dynamic="force-dynamic"
export async function GET(){
 const auth=await createClient()
 const {data:{user},error}=await auth.auth.getUser()
 if(error||!hasTrustedAdminRole(user))return NextResponse.json({error:"Forbidden"},{status:403})
 try{
  const db=createServiceClient()
  const {data,error:dbError,count}=await db.from("media_assets")
   .select("id,file_name,purpose,visibility,bytes,status,r2_ready,b2_ready,created_at",{count:"exact"})
   .order("created_at",{ascending:false}).limit(200)
  if(dbError)throw dbError
  return NextResponse.json({configured:{r2:storageConfigured("r2"),b2:storageConfigured("b2")},
   configurationIssues:{r2:storageConfigIssues("r2"),b2:storageConfigIssues("b2")},total:count??0,assets:data??[]},{headers:{"Cache-Control":"no-store"}})
 }catch{return NextResponse.json({error:"Storage inventory unavailable. Check database migration."},{status:503})}
}
