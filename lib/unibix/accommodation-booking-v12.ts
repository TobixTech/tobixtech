import "server-only"
import {readAccommodationIntake} from "./launch-controls"
import type {createServiceClient} from "@/lib/supabase/service"
import {uidPattern,type MobileIdentity} from "./identity"

type DB=ReturnType<typeof createServiceClient>
type Owner={id:string;auth_user_id:string|null;name:string|null}
type Action="accommodation-booking-quote"|"accommodation-booking-request"|"accommodation-booking-requests"
const uuid=(v:unknown):v is string=>typeof v==="string"&&uidPattern.test(v)
const amount=(v:unknown):v is number=>typeof v==="number"&&Number.isSafeInteger(v)&&v>0&&v<=2_147_483_647
const title=(v:unknown)=>typeof v==="string"?(v.trim().slice(0,160).trim()||null):null
const out=(v:unknown,status=200)=>Response.json(v,{status,headers:{
  "Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff",
}})
export const isAccommodationBookingAction=(v:string):v is Action=>
  v==="accommodation-booking-quote"||v==="accommodation-booking-request"||v==="accommodation-booking-requests"

export async function accommodationBookingApi(db:DB,who:MobileIdentity,owner:Owner,action:Action,v:Record<string,unknown>){
  if(!uuid(who.userId)||owner.auth_user_id!==who.userId)return out({error:"sign-in-required"},403)
  if(action==="accommodation-booking-requests"){
    const [acceptingRequests,r]=await Promise.all([
      readAccommodationIntake(db).catch(()=>false),
      db.from("unibix_owned_booking_requests").select("id,owner_uid,listing_id,listing_name,accepted_rent,state,requested_at,agreement_id")
        .eq("owner_uid",who.userId).order("requested_at",{ascending:false}).limit(50),
    ])
    if(r.error)throw r.error
    return out({acceptingRequests,items:(r.data??[]).filter(x=>x.owner_uid===who.userId)
      .map(x=>({id:x.id,listingId:x.listing_id,title:x.listing_name,rent:x.accepted_rent,status:x.state,
        requestedAt:x.requested_at,bookingId:x.state==="issued"?x.agreement_id:null}))})
  }
  if(!await readAccommodationIntake(db))return out({error:"booking-intake-not-enabled"},503)
  if(!uuid(v.listingId))return out({error:"invalid-listing"},400)
  const l=await db.from("accommodations").select("id,name,max_price,is_available,rooms_available,occupancy_mode")
    .eq("id",v.listingId).eq("is_available",true).maybeSingle()
  if(l.error)throw l.error
  const x=l.data
  if(!x||x.id!==v.listingId||x.is_available!==true||!amount(x.max_price)
    ||!((x.rooms_available??0)>0)||!["both","solo"].includes(x.occupancy_mode??"both"))
    return out({error:"solo-listing-unavailable"},409)
  const listingTitle=title(x.name)
  if(!listingTitle)return out({error:"invalid-listing"},409)
  if(action==="accommodation-booking-quote")
    return out({listingId:x.id,title:listingTitle,annualRent:x.max_price,currency:"NGN",occupancy:"solo"})

  if(v.confirm!==true||v.acceptedTitle!==listingTitle||v.acceptedRent!==x.max_price)
    return out({error:"refresh-listing-and-review-price"},409)
  const name=typeof owner.name==="string"?owner.name.trim().slice(0,80):""
  if(name.length<2 || /[\p{Cc}\p{Cf}]/u.test(name))return out({error:"valid-profile-name-required"},409)
  const r=await db.rpc("unibix_request_owned_booking",{
    p_owner:who.userId,p_listing:x.id,p_accepted_rent:x.max_price,p_accepted_name:listingTitle,p_student_name:name,
  })
  if(r.error)throw r.error
  const row=r.data as {state?:string;id?:string}|null
  if(!row||!uuid(row.id)||!["pending","issued","declined"].includes(row.state??""))
    return out({error:"request-unavailable-or-changed"},409)
  return out({id:row.id,status:row.state})
}
