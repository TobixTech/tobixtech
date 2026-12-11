import { readLaunchState } from "@/lib/unibix/launch-controls"

export const dynamic = "force-dynamic"
export async function GET() {
  const headers = { "Cache-Control": "no-store" }
  try {
    const state = await readLaunchState()
    return Response.json({ features: state }, { headers })
  } catch {
    return Response.json({ error: "Feature availability could not be checked." }, { status: 503, headers })
  }
}
