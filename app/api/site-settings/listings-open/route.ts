import { createClient } from "@/lib/supabase/server"

export async function GET() {
  try {
    const supabase = await createClient()
    const { data } = await supabase
      .from("site_settings")
      .select("value")
      .eq("key", "listings_open")
      .single()
    // Default to open if the key doesn't exist yet
    const open = data?.value !== "false"
    return Response.json({ open })
  } catch {
    return Response.json({ open: true })
  }
}
