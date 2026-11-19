import { uploadStoredFile } from "@/lib/media/service"
import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { hasTrustedAdminRole } from "@/lib/admin-role"

export const runtime = "nodejs"
const TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"])
const LIMIT = 4 * 1024 * 1024

/** Only a verified administrator can upload paid or house-ad creatives.
 * Separate from public student accommodation uploads.
 */
export async function POST(request: Request) {
  const auth = await createClient()
  const { data: { user }, error } = await auth.auth.getUser()
  if (error || !hasTrustedAdminRole(user)) return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  const contentLength = Number(request.headers.get("content-length") || 0)
  if (contentLength > LIMIT + 100_000) return NextResponse.json({ error: "Maximum image size is 4 MB." }, { status: 413 })

  try {
    const form = await request.formData()
    const file = form.get("files")
    if (!(file instanceof File) || !TYPES.has(file.type))
      return NextResponse.json({ error: "Select a JPEG, PNG, WebP or GIF image." }, { status: 415 })
    if (!file.size || file.size > LIMIT)
      return NextResponse.json({ error: "Image must be between 1 byte and 4 MB." }, { status: 413 })
    const uploaded=await uploadStoredFile(file,"advert")
    if(!uploaded)return NextResponse.json({error:"Media storage is not configured or unavailable"},{status:503})
    return NextResponse.json({uploads:[{url:uploaded.url}]},{status:201,headers:{"Cache-Control":"no-store"}})
  } catch (reason) {
    console.error("[ads/upload] Failed to store creative", reason instanceof Error ? reason.name : "unknown")
    return NextResponse.json({ error: "Unable to upload ad image. Please try again." }, { status: 500 })
  }
}
