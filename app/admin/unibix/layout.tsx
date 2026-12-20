import type { Metadata } from "next"
import { requireUniBixAdmin } from "./admin-access"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "UniBix Admin", robots: { index: false, follow: false } }

export default async function UniBixAdminLayout({ children }: { children: React.ReactNode }) {
  await requireUniBixAdmin()
  return children
}
