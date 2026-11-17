import type { Metadata } from "next"
import { loadCbtCatalog } from "@/lib/cbt/catalog"
import StudyCatalog from "./study-catalog"

export const metadata:Metadata={
  title:"Study & CBT Practice | TobixFuoye",
  description:"Browse courses by school, department and level. Find published CBT question sets, practise and review your answers.",
  alternates:{canonical:"https://tobixfuoye.com.ng/exam-practice"},
}
export const dynamic="force-dynamic"
export default async function Page(){
  const catalog=await loadCbtCatalog()
  return <StudyCatalog catalog={catalog}/>
}
