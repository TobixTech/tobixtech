import {confirmedReward} from "@/lib/revenue/rewards"
import {ready} from "@/lib/revenue/core"
import {createServiceClient} from "@/lib/supabase/service"
export const dynamic="force-dynamic"
export async function GET(req:Request){
 if(!ready())return new Response(null,{status:404})
 try{
   const grant=await confirmedReward(req.url)
   if(!grant)return new Response(null,{status:403})
   const {error}=await createServiceClient().rpc("plus_reward",{p_owner:grant.owner,p_event:grant.id,p_kind:grant.kind})
   return new Response(null,{status:error?503:200,headers:{"Cache-Control":"no-store"}})
 }catch{return new Response(null,{status:503})}
}
