import { type NextRequest, NextResponse } from "next/server"
import { createServiceClient } from "@/lib/supabase/service"
import { createClient } from "@/lib/supabase/server"
import { hasTrustedAdminRole } from "@/lib/admin-role"
import { sendPostNotification } from "@/lib/email"

/**
 * POST /api/admin/talk/email-post
 * 
 * Sends a post notification email to all users with emails.
 * 
 * Body:
 * - postId: string - The talk_posts.id to send notification about
 * - recipients: "all_profiles" | "all_bookers" | "all" (default: "all_profiles")
 *   - "all_profiles" = All user_profiles with email
 *   - "all_bookers" = All agreement_codes with occupant_email  
 *   - "all" = Both combined and deduplicated
 */

export async function POST(req: NextRequest) {
  const auth=await createClient()
  const {data:{user},error:authError}=await auth.auth.getUser()
  if(authError||!hasTrustedAdminRole(user))return NextResponse.json({error:"Forbidden"},{status:403})

  const body = await req.json().catch(() => ({}))
  const { postId, recipients = "all_profiles" } = body as {
    postId?: string
    recipients?: "all_profiles" | "all_bookers" | "all"
  }

  if (!postId) {
    return NextResponse.json({ error: "postId required" }, { status: 400 })
  }

  const db = createServiceClient()

  // Get the post details
  const { data: post, error: postErr } = await db
    .from("talk_posts")
    .select("id, title, slug, body, category, cover_image_url, is_published")
    .eq("id", postId)
    .single()

  if (postErr || !post) {
    return NextResponse.json({ error: "Post not found" }, { status: 404 })
  }

  if (!post.is_published) {
    return NextResponse.json({ error: "Post is not published" }, { status: 400 })
  }

  // Build recipient list
  let recipientList: { email: string; name: string }[] = []

  if (recipients === "all_profiles" || recipients === "all") {
    const { data: profiles } = await db
      .from("user_profiles")
      .select("email, name")
      .not("email", "is", null)

    recipientList.push(
      ...(profiles ?? [])
        .filter((p) => p.email)
        .map((p) => ({
          email: p.email!,
          name: p.name ?? "Student",
        }))
    )
  }

  if (recipients === "all_bookers" || recipients === "all") {
    const { data: codes } = await db
      .from("agreement_codes")
      .select("occupant_email, occupant_name")
      .not("occupant_email", "is", null)

    recipientList.push(
      ...(codes ?? [])
        .filter((c) => c.occupant_email)
        .map((c) => ({
          email: c.occupant_email!,
          name: c.occupant_name ?? "Student",
        }))
    )
  }

  // Deduplicate by email
  const seen = new Set<string>()
  recipientList = recipientList.filter((r) => {
    const lower = r.email.toLowerCase()
    if (seen.has(lower)) return false
    seen.add(lower)
    return true
  })

  const valid=recipientList.filter(r=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email))
  const {data:subscriptionRows,error:subscriptionError}=await db.from("email_preferences").select("email").eq("opted_in",true).eq("consent_source","student_opt_in").in("email",valid.map(x=>x.email.toLowerCase()))
  if(subscriptionError)return NextResponse.json({error:"Cannot verify subscriber preferences"},{status:503})
  const subscriptions=new Set((subscriptionRows||[]).map(x=>x.email.toLowerCase()))
  recipientList=valid.filter(x=>subscriptions.has(x.email.toLowerCase())).slice(0,200)
  if (recipientList.length === 0) {
    return NextResponse.json({ 
      ok: false, 
      error: "No recipients with email addresses found" 
    }, { status: 400 })
  }

  // Extract excerpt from body (first 200 chars, strip markdown)
  const excerpt = post.body
    .replace(/[#*_`~\[\]()]/g, "")
    .replace(/\n+/g, " ")
    .trim()
    .slice(0, 200) + (post.body.length > 200 ? "..." : "")

  const postUrl = `${process.env.NEXT_PUBLIC_SITE_URL || "https://tobixfuoye.com.ng"}/talk/${post.slug}`

  // Send emails (in batches to avoid rate limits)
  // Resend: 5 requests/second limit, so max 2-3 per batch with 400ms delay
  const results = { sent: 0, failed: 0, errors: [] as string[] }
  const BATCH_SIZE = 2
  const BATCH_DELAY = 400 // 400ms between batches (ensures <5 req/sec)

  for (let i = 0; i < recipientList.length; i += BATCH_SIZE) {
    const batch = recipientList.slice(i, i + BATCH_SIZE)
    
    await Promise.all(
      batch.map(async (recipient) => {
        try {
          const result = await sendPostNotification(recipient.email, {
            recipientName: recipient.name,
            postTitle: post.title,
            postExcerpt: excerpt,
            postCategory: post.category,
            postUrl,
            coverImageUrl: post.cover_image_url,
          })

          if (result.ok) {
            results.sent++
          } else {
            results.failed++
            results.errors.push(`${recipient.email}: ${result.error}`)
          }
        } catch (err) {
          results.failed++
          results.errors.push(`${recipient.email}: ${err instanceof Error ? err.message : "Unknown error"}`)
        }
      })
    )

    // Delay between batches (except for last batch)
    if (i + BATCH_SIZE < recipientList.length) {
      await new Promise((resolve) => setTimeout(resolve, BATCH_DELAY))
    }
  }

  return NextResponse.json({
    ok: true,
    post: {
      id: post.id,
      title: post.title,
      slug: post.slug,
    },
    recipients: recipientList.length,
    sent: results.sent,
    failed: results.failed,
    errors: results.errors.slice(0, 10), // Only return first 10 errors
  })
}
