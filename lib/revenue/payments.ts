import "server-only"
import {createServiceClient} from "@/lib/supabase/service"
export const validRef=(ref:string)=>/^UBP-[a-f0-9-]{36}$/.test(ref)
async function paystack(path:string,body?:object) {
 const key=process.env.PAYSTACK_SECRET_KEY
 if(!key)throw Error("Payment provider unavailable")
 const response=await fetch("https://api.paystack.co/transaction/"+path,{
   method:body?"POST":"GET",cache:"no-store",redirect:"error",signal:AbortSignal.timeout(10000),
   headers:{Authorization:"Bearer "+key,"Content-Type":"application/json"},
   body:body?JSON.stringify(body):undefined
 })
 if(!response.ok)throw Error("Provider unavailable")
 const result=await response.json()
 if(!result.status||!result.data)throw Error("Invalid provider response")
 return result.data
}
export function checkoutURL(value:string){
 const u=new URL(value)
 if(u.origin!=="https://checkout.paystack.com"||u.username||u.password)throw Error("Invalid checkout")
 return u.href
}
export function callbackOrigin(){
 const url=new URL(process.env.UNIBIX_CHECKOUT_ORIGIN||"https://tobixfuoye.com.ng")
 if(url.protocol!=="https:"||url.username||url.password||url.pathname!=="/"||url.search||url.hash)throw Error("Invalid checkout origin")
 return url.origin
}
export async function checkout(userId:string,email:string,expected:number,months:number){
 const db=createServiceClient()
 const {data:order,error}=await db.rpc("plus_checkout",{p_user:userId})
 if(error||!order||order.amount!==expected||order.months!==months)throw Error("Quote changed")
 if(order.url)return {url:checkoutURL(order.url),ref:order.ref}
 const result=await paystack("initialize",{email,reference:order.ref,amount:order.amount*100,currency:"NGN",
  callback_url:callbackOrigin()+"/plus?payment="+encodeURIComponent(order.ref)})
 if(result.reference!==order.ref)throw Error("Invalid transaction")
 const url=checkoutURL(result.authorization_url)
 const update=await db.from("plus_ledger").update({url}).eq("ref",order.ref).eq("status","pending")
 if(update.error)throw Error("Retry later")
 return {url,ref:order.ref}
}
export async function verify(ref:string,owner?:string){
 if(!validRef(ref))return false
 const db=createServiceClient()
 let q=db.from("plus_ledger").select("status,amount").eq("ref",ref)
 if(owner)q=q.eq("owner_id",owner)
 const {data:order,error}=await q.maybeSingle()
 if(error||!order)return false
 if(order.status!=="pending")return order.status==="paid"
 const tx=await paystack("verify/"+encodeURIComponent(ref))
 if(tx.status!=="success"||tx.currency!=="NGN"||tx.reference!==ref||tx.amount!==order.amount*100||
   !Number.isSafeInteger(tx.id)||!Number.isSafeInteger(tx.fees)||tx.fees<0)return false
 const result=await db.rpc("plus_settle",{p_ref:ref,p_amount:tx.amount,p_tx:String(tx.id),p_fee:tx.fees})
 return !result.error&&result.data===true
}

// Called only after Paystack webhook signature verification.
export async function reverse(ref:string,event:{currency:string;amount:number;status:string;transaction:{id:number}}){
 if(!validRef(ref)||event.status!=="processed"||event.currency!=="NGN"||!Number.isSafeInteger(event.transaction.id)||!Number.isSafeInteger(event.amount))return false
 const {data,error}=await createServiceClient().rpc("plus_reverse",{p_ref:ref,p_tx:String(event.transaction.id),p_amount:event.amount})
 return !error&&data===true
}
