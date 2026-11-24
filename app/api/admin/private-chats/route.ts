import {NextResponse} from "next/server"
import {createClient} from "@/lib/supabase/server"
import {createServiceClient} from "@/lib/supabase/service"
import {hasTrustedAdminRole} from "@/lib/admin-role"

export const dynamic="force-dynamic"
export async function GET(){
 const auth=await createClient()
 const {data:{user},error}=await auth.auth.getUser()
 if(error||!hasTrustedAdminRole(user))return NextResponse.json({error:"Forbidden"},{status:403})
 const db=createServiceClient()
 const {data,error:queryError}=await db.from("chat_histories")
   .select("*").order("updated_at",{ascending:false}).limit(500)
 if(queryError)return NextResponse.json({error:"Cannot load conversations"},{status:503})
 return NextResponse.json({chats:data||[]},{headers:{"Cache-Control":"private,no-store"}})
}
