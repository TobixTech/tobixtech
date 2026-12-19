// The CI build injects only a short public Git revision. Never expose Worker secrets.
export const dynamic = "force-dynamic"
export function GET() {
  return Response.json(
    { revision: process.env.NEXT_PUBLIC_SITE_REVISION || "local" },
    { headers: { "Cache-Control": "no-store, max-age=0" } },
  )
}
