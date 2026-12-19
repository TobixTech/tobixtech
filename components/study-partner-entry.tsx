import Link from "next/link"
import {Users} from "lucide-react"
import {launchEnabled} from "@/lib/unibix/launch-controls"
export async function StudyPartnerEntry(){
 if(!await launchEnabled("studyPartners").catch(()=>false))return null
 return <Link className="mx-auto flex max-w-5xl items-center gap-3 rounded-2xl border border-cyan-600/30 bg-cyan-500/10 p-4 hover:bg-cyan-500/15" href="/study-partners">
  <Users className="shrink-0"/><div><strong>Study Partners</strong><div className="text-sm">Find a course mate or plan your next study session.</div></div>
 </Link>
}
