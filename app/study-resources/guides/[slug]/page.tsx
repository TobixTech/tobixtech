import { notFound } from "next/navigation"
import Reader from "./reader"
import guides from "./guides.json"

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  if (!guides.some(guide => guide.code.toLowerCase().replace(" ", "-") === slug)) notFound()
  return <Reader key={slug} slug={slug} />
}
