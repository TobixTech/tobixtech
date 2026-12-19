export type AccommodationPaymentAction = "accommodation-payment-list" | "accommodation-payment-review" | "accommodation-payment-checkout"
type Obj = Record<string,unknown>
const object = (x: unknown): x is Obj => Boolean(x && typeof x === "object" && !Array.isArray(x))
const uuid = (x: unknown): x is string => typeof x === "string" && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(x)
const positive = (x: unknown): x is number => typeof x === "number" && Number.isSafeInteger(x) && x > 0 && x <= 2_147_483_647
const nonnegative = (x: unknown): x is number => x === 0 || positive(x)
export type Booking = {id:string;title:string;code:string|null}
type Quote = {currency:"NGN";rent:number;platformFee:number;processingFee:number;vat:number;total:number}
export type BookingReview = Booking & (
  {status:"paid";paidAmount:number}
  | {status:"refunded"|"verifying"|"unavailable"|"needs-review"}
  | {status:"unpaid"|"payment-pending";quote:Quote;checkoutEnabled:boolean}
)
function toBooking(x:unknown):Booking|null{
  if(!object(x)||!uuid(x.id)||typeof x.title!=="string"||!x.title.trim()||x.title.length>160
     ||(x.code!==null&&(typeof x.code!=="string"||!/^[A-Z0-9-]{4,40}$/.test(x.code))))return null
  return {id:x.id,title:x.title,code:x.code as string|null}
}
export function toBookings(x:unknown):Booking[]|null{
  if(!object(x)||!Array.isArray(x.items)||x.items.length>50)return null
  const bookings=x.items.map(toBooking)
  if(bookings.some(item=>!item))return null
  const valid=bookings as Booking[]
  return new Set(valid.map(item=>item.id)).size===valid.length?valid:null
}
export function toReview(x:unknown,id:string):BookingReview|null{
  const booking=toBooking(x)
  if(!booking||booking.id!==id||!object(x))return null
  if(x.status==="paid"&&positive(x.paidAmount))return {...booking,status:x.status,paidAmount:x.paidAmount}
  if(x.status==="refunded"||x.status==="unavailable"||x.status==="verifying"||x.status==="needs-review")return {...booking,status:x.status}
  if((x.status!=="unpaid"&&x.status!=="payment-pending")||typeof x.checkoutEnabled!=="boolean")return null
  const q=x.quote
  if(!object(q)||q.currency!=="NGN"||!positive(q.rent)||!positive(q.total)||!nonnegative(q.platformFee)
     ||!nonnegative(q.processingFee)||!nonnegative(q.vat)||q.total!==q.rent+q.platformFee+q.processingFee+q.vat)return null
  return {...booking,status:x.status,quote:{currency:q.currency,rent:q.rent,total:q.total,
    platformFee:q.platformFee,processingFee:q.processingFee,vat:q.vat},checkoutEnabled:x.checkoutEnabled}
}
export function checkoutLink(x:unknown,expected:number):string|null{
  if(!object(x)||!positive(expected)||x.total!==expected||typeof x.url!=="string"||x.url.length>1024)return null
  try{
    const u=new URL(x.url)
    if(u.protocol!=="https:"||u.username||u.password||u.hash||u.search)return null
    if(u.origin==="https://checkout.korapay.com"&&/^\/[A-Za-z0-9_-]{8,220}\/pay\/?$/.test(u.pathname))return u.href
    if(u.origin==="https://tobixfuoye.com.ng"&&u.pathname.startsWith("/payment/bank/")&&uuid(u.pathname.slice(14)))return u.href
  }catch{}
  return null
}
