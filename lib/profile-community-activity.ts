import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"

type CommunityAction = "post_like" | "post_unlike" | "comment_like" | "comment_unlike" | "comment_posted"

/** Record the verified actor only. Never infer identity from guest or request fields. */
export async function recordProfileCommunityActivity(action: CommunityAction) {
  try {
    const auth = await createClient()
    const { data: { user }, error } = await auth.auth.getUser()
    if (error || !user) return
    const { error: insertError } = await createServiceClient()
      .from("profile_community_activity").insert({ auth_user_id: user.id, action })
    if (insertError) console.warn("[profile-community-activity] record not saved", insertError.code)
  } catch {
    // An activity logging problem must not change whether the main action succeeded.
    console.warn("[profile-community-activity] record not saved")
  }
}
