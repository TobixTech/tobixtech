import type { Metadata } from "next"
import { requireUniBixAdmin } from "./admin-access"
import { AdminWorkspace } from "./admin-workspace"
import { visibleSections } from "./sections"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "UniBix Admin", robots: { index: false, follow: false } }

export default async function UniBixAdminLayout({ children }: { children: React.ReactNode }) {
  await requireUniBixAdmin()
  return <AdminWorkspace groups={visibleSections()}>{children}</AdminWorkspace>
}
