import { createClient } from "@/lib/supabase/server"
import type { Metadata } from "next"
import AccommodationClient from "./client"

export const metadata: Metadata = {
  title: "Student Accommodation Near FUOYE | Find Rooms in Oye-Ekiti | TobixTech",
  description:
    "Find verified student accommodation near Federal University Oye-Ekiti (FUOYE). Browse listings, check prices, and negotiate with TobixAI for the best deal. Updated regularly by Ikeh Dominion, FUOYE Software Engineering student.",
  keywords: [
    "FUOYE accommodation",
    "student hostel Oye-Ekiti",
    "rooms near FUOYE",
    "FUOYE hostel 2025 2026",
    "cheap accommodation Oye-Ekiti",
    "FUOYE student housing",
    "off-campus accommodation Oye-Ekiti",
  ],
  openGraph: {
    title: "Student Accommodation Near FUOYE | TobixTech",
    description: "Find verified rooms near FUOYE and negotiate prices with TobixAI powered by Tobix Tech.",
    url: "https://tobixtech.name.ng/accommodation",
  },
  robots: { index: true, follow: true },
}

export default async function AccommodationPage() {
  const supabase = await createClient()
  const { data: accommodations } = await supabase
    .from("accommodations")
    .select("*")
    .eq("is_available", true)
    .order("created_at", { ascending: false })

  return <AccommodationClient accommodations={accommodations ?? []} />
}
