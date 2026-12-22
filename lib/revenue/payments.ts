import "server-only"
import {createServiceClient} from "@/lib/supabase/service"
import {initializeKorapayCharge,queryKorapayCharge} from "@/lib/korapay"
export const validRef=(ref:string)=>/^UBP-KORA-[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(ref)
function kobo(value:unknown){
 if(typeof value!=="number"&&typeof value!=="string")return null
 const parts=/^(\d{1,9})(?:\.(\d{1,2})0*)?$/.exec(String(value))
 if(!parts)return null
 return Number(parts[1])*100+Number((parts[2]||"").padEnd(2,"0"))
}
export function checkoutURL(value:string){
 const u=new URL(value)
 if(u.origin!=="https://checkout.korapay.com"||u.username||u.password||u.search||u.hash||!/^\/[A-Za-z0-9_-]{8,220}\/pay\/?$/.test(u.pathname))throw Error("Invalid checkout")
 return u.href
}
export function callbackOrigin(){
 const url=new URL(process.env.UNIBIX_CHECKOUT_ORIGIN||"https://tobixfuoye.com.ng")
 if(url.protocol!=="https:"||url.username||url.password||url.pathname!=="/"||url.search||url.hash)throw Error("Invalid checkout origin")
 return url.origin
}
export async function checkout(userId:string,email:string,expected:number,months:number,fromApp=false){
 const db=createServiceClient()
 const {data:order,error}=await db.rpc("plus_checkout",{p_user:userId})
 if(error||!order||!validRef(order.ref)||order.amount!==expected||order.months!==months)throw Error("Quote changed")
 if(order.url)return {url:checkoutURL(order.url),ref:order.ref}
 const origin=callbackOrigin()
 const result=await initializeKorapayCharge({email,reference:order.ref,amount:order.amount,
   notificationUrl:origin+"/api/korapay/webhook",
   redirectUrl:(fromApp?"https://app.unibix.com.ng":origin)+"/plus?payment="+encodeURIComponent(order.ref)})
 if(result.reference!==order.ref||result.currency!=="NGN"||
   (result.amount!==undefined&&result.amount!==order.amount))throw Error("Invalid transaction")
 const url=checkoutURL(result.checkout_url)
 const update=await db.from("plus_ledger").update({url}).eq("ref",order.ref).eq("status","pending")
 if(update.error)throw Error("Retry later")
 return {url,ref:order.ref}
}
export async function verify(ref:string,owner?:string,reported?:number){
 if(!validRef(ref))return false
 const db=createServiceClient()
 let q=db.from("plus_ledger").select("status,amount").eq("ref",ref)
 if(owner)q=q.eq("owner_id",owner)
 const {data:order,error}=await q.maybeSingle()
 if(error||!order||(reported!==undefined&&reported!==order.amount))return false
 if(order.status!=="pending")return order.status==="paid"
 const tx=await queryKorapayCharge(ref)
 const paid=kobo(tx.amountPaid)
 const fee=kobo(tx.fee)
 if(tx.status!=="success"||tx.currency!=="NGN"||tx.reference!==ref||
    paid!==order.amount*100||kobo(tx.amount)!==paid||fee===null||fee>paid)return false
 const result=await db.rpc("plus_settle",{p_ref:ref,p_amount:paid,p_tx:ref,p_fee:fee})
 return !result.error&&result.data===true
}
