import "server-only"
import {createServiceClient} from "@/lib/supabase/service"

/**
 * Ensure every verified student has an email-preference record without
 * changing any previous consent decision.
 * The unique email key and ignoreDuplicates preserve opted-in settings.
 */
export async function ensureEmailPreference(email:string){
 const normalized=email.trim().toLowerCase()
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized))return false
 const db=createServiceClient()
 const {error}=await db.from("email_preferences").upsert({
  email:normalized,opted_in:false,cbt_updates:false,
  community_updates:false,accommodation_updates:false
 },{onConflict:"email",ignoreDuplicates:true})
 if(error){
  console.error("[email-preferences] Could not initialize preferences",error.code)
  return false
 }
 return true
}
