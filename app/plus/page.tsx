import {notFound} from "next/navigation"
import {visible} from "@/lib/revenue/core"
import {Pass} from "./pass"
export const dynamic="force-dynamic"
export const metadata={title:"UniBix Plus",robots:{index:false,follow:false}}
export default function Page(){
 if(!visible())notFound()
 return <main className="min-h-screen bg-[#061723] text-slate-100"><div className="mx-auto max-w-3xl space-y-5 px-4 py-9">
   <a className="inline-block py-3 font-semibold text-cyan-200" href="/uni#me">← My UniBix</a><Pass/>
 </div></main>
}
