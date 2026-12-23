import Link from "next/link"
import {Users} from "lucide-react"
import {launchEnabled} from "@/lib/unibix/launch-controls"
export async function StudyPartnerEntry({compact=false}:{compact?:boolean}={}){
 if(!await launchEnabled("studyPartners").catch(()=>false))return null
 if(compact)return <Link href="/study-partners" prefetch={false} className="inline-flex min-h-11 max-w-full items-center gap-2 rounded-xl border border-cyan-600/25 bg-cyan-500/5 px-3 text-xs font-semibold text-cyan-800 hover:bg-cyan-500/10 focus-visible:outline-2 focus-visible:outline-cyan-500 dark:text-cyan-200"><Users aria-hidden="true" size={16} className="shrink-0"/>Study Partners</Link>
 return <Link className="mx-auto flex max-w-5xl items-center gap-3 rounded-2xl border border-cyan-600/30 bg-cyan-500/10 p-4 hover:bg-cyan-500/15" href="/study-partners">
  <Users className="shrink-0"/><div><strong>Study Partners</strong><div className="text-sm">Find a course mate or plan your next study session.</div></div>
 </Link>
}
