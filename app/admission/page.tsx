import { createClient } from "@/lib/supabase/server"
import type { Metadata } from "next"
import AdmissionClient from "./client"

export const metadata: Metadata = {
  title: "FUOYE Cut-off Marks 2025/2026 | All Departments & Faculties | TobixTech",
  description:
    "Official FUOYE JAMB cut-off marks and Post-UTME scores for all faculties and departments 2025/2026. Software Engineering, Engineering, Law, Sciences and more. Updated by Ikeh Dominion, FUOYE Software Engineering student.",
  keywords: [
    "FUOYE cut-off marks 2025",
    "FUOYE JAMB cut-off 2026",
    "FUOYE admission requirements",
    "Federal University Oye-Ekiti cut-off",
    "FUOYE Software Engineering cut-off",
    "FUOYE post UTME score",
    "FUOYE departments",
    "FUOYE faculties",
  ],
  openGraph: {
    title: "FUOYE Cut-off Marks 2025/2026 | All Departments | TobixTech",
    description: "Find JAMB cut-off marks for every department at Federal University Oye-Ekiti.",
    url: "https://tobixtech.name.ng/admission",
  },
  robots: { index: true, follow: true },
}

export default async function AdmissionPage() {
  const supabase = await createClient()
  const [{ data: faculties }, { data: departments }] = await Promise.all([
    supabase.from("faculties").select("*").order("name"),
    supabase.from("departments").select("*").order("name"),
  ])
  return <AdmissionClient faculties={faculties ?? []} departments={departments ?? []} />
}
