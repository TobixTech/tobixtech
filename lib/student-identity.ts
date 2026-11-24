import "server-only"
import {createClient} from "@/lib/supabase/server"
import {createServiceClient} from "@/lib/supabase/service"

// Browser fingerprints and posted emails are never credentials.
export async function verifiedStudentProfile(db:ReturnType<typeof createServiceClient>){
  const auth=await createClient()
  const {data:{user},error:authError}=await auth.auth.getUser()
  if(authError||!user?.email||!user.email_confirmed_at)return {profile:null,error:null}
  const {data:profile,error}=await db.from("user_profiles").select("id,email,name")
    .eq("email",user.email.toLowerCase()).eq("auth_user_id",user.id)
    .order("last_seen_at",{ascending:false}).limit(1).maybeSingle()
  return {profile,error}
}
