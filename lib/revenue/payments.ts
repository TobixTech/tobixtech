import "server-only"
import {createServiceClient} from "@/lib/supabase/service"
import {initializeKorapayCharge,queryKorapayCharge,KorapayChargeMissing} from "@/lib/korapay"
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
 if(order.status!=="pending"&&order.status!=="cancelled")return order.status==="paid"
 const tx=await queryKorapayCharge(ref)
 return settleVerifiedCharge(db,ref,order.amount,tx)
}
type PaymentDb=ReturnType<typeof createServiceClient>
type Charge=Awaited<ReturnType<typeof queryKorapayCharge>>
async function settleVerifiedCharge(db:PaymentDb,ref:string,amount:number,tx:Charge){
 const paid=kobo(tx.amountPaid)
 const fee=kobo(tx.fee)
 if(tx.status!=="success"||tx.currency!=="NGN"||tx.reference!==ref||
    paid!==amount*100||kobo(tx.amount)!==paid||fee===null||fee>paid)return false
 const result=await db.rpc("plus_settle",{p_ref:ref,p_amount:paid,p_tx:ref,p_fee:fee})
 return !result.error&&result.data===true
}

/** Check at most four stale Plus checkout records; never cancel at the provider.
 * Unknown, underpaid, processing and mismatched results remain pending and retry later.
 * Exact successful charges are settled even when the sales switch is off.
 */
export async function expireAbandonedCheckouts(){
 const db=createServiceClient()
 const {data:rows,error}=await db.rpc("plus_claim_checkout_expiry",{p_limit:4})
 if(error||!Array.isArray(rows))throw Error("Expiry queue unavailable")
 let cancelled=0,paid=0,deferred=0
 for(const row of rows.slice(0,4)){
   if(typeof row.ref!=="string"||!validRef(row.ref)||!Number.isSafeInteger(row.amount)||
     row.amount<=0||typeof row.has_checkout!=="boolean"||
     typeof row.lease!=="string"||!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(row.lease)){deferred++;continue}
   let missing=false
   try{
     let charge:Charge|undefined
     try{charge=await queryKorapayCharge(row.ref)}
     catch(error){
       if(!(error instanceof KorapayChargeMissing)||row.has_checkout)throw error
       missing=true
     }
     if(charge){
       if(charge.reference!==row.ref||charge.currency!=="NGN"||kobo(charge.amount)!==row.amount*100){
         deferred++;continue
       }
       if(charge.status==="success"){
         if(await settleVerifiedCharge(db,row.ref,row.amount,charge))paid++;else deferred++
         continue
       }
       if(!["pending","failed","expired"].includes(String(charge.status))||kobo(charge.amountPaid)!==0){
         deferred++;continue
       }
     }else if(!missing){deferred++;continue}
     const result=await db.rpc("plus_cancel_unpaid_checkout",{p_ref:row.ref,p_lease:row.lease,p_amount:row.amount,p_missing:missing})
     if(!result.error&&result.data===true)cancelled++;else deferred++
   }catch{deferred++}
 }
 return {checked:Math.min(rows.length,4),cancelled,paid,deferred}
}
