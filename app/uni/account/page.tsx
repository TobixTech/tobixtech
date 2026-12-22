import {createClient} from "@/lib/supabase/server"
import {createServiceClient} from "@/lib/supabase/service"
import {StudentLogin} from "./student-login"
export const dynamic="force-dynamic"
export const metadata={title:"UniBix account",robots:{index:false,follow:false}}
export default async function Account(){
  const auth=await createClient()
  const {data:{user},error}=await auth.auth.getUser()
  const verifiedEmail=!error&&user?.email_confirmed_at&&user.email&&!user.is_anonymous?user.email:undefined
  const profile=verifiedEmail&&user
    ?(await createServiceClient().from("user_profiles").select("name,email,whatsapp")
      .eq("auth_user_id",user.id).eq("email",verifiedEmail.toLowerCase()).maybeSingle()).data:null
  return <StudentLogin profile={profile} verifiedEmail={verifiedEmail}/>
}
