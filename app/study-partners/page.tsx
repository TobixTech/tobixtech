import { notFound } from "next/navigation"
import { launchEnabled } from "@/lib/unibix/launch-controls"
import { PartnerPage } from "./partner-page"
export const dynamic="force-dynamic"
export const metadata={title:"Study Partners | TobixFUOYE",robots:{index:false,follow:false}}
export default async function Page(){
 if(!await launchEnabled("studyPartners").catch(()=>false))notFound()
 return <PartnerPage/>
}
