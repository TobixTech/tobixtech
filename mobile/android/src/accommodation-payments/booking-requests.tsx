import {ManagedVisit} from "../account/pass"
import {useEffect,useRef,useState} from "react"
import {Alert,StyleSheet,Text,View} from "react-native"
import {AuthRequestError,type SchoolGateway} from "../official/gateway"
import {colors} from "../theme"
import {Button} from "../ui"

export type BookingRequestListing={id:string;title:string}
type Quote={listingId:string;title:string;annualRent:number;currency:"NGN";occupancy:"solo"}
type RequestItem={id:string;listingId:string;title:string;rent:number;status:"pending"|"issued"|"declined";bookingId:string|null}
const format=new Intl.NumberFormat("en-NG",{style:"currency",currency:"NGN",maximumFractionDigits:0,minimumFractionDigits:0})
const object=(x:unknown):x is Record<string,unknown>=>Boolean(x&&typeof x==="object"&&!Array.isArray(x))
const uuid=(x:unknown):x is string=>typeof x==="string"&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(x)
const title=(x:unknown):x is string=>typeof x==="string"&&!!x.trim()&&x.length<=160
const amount=(x:unknown):x is number=>typeof x==="number"&&Number.isSafeInteger(x)&&x>0&&x<=2_147_483_647
function quote(x:unknown,id:string):Quote|null{
  if(!object(x)||x.listingId!==id||!title(x.title)||!amount(x.annualRent)||x.currency!=="NGN"||x.occupancy!=="solo")return null
  return {listingId:id,title:x.title,annualRent:x.annualRent,currency:x.currency,occupancy:x.occupancy}
}
function request(x:unknown):RequestItem|null{
  if(!object(x)||!uuid(x.id)||!uuid(x.listingId)||!title(x.title)||!amount(x.rent)
    ||(x.status!=="pending"&&x.status!=="issued"&&x.status!=="declined")
    ||(x.status==="issued"?!uuid(x.bookingId):x.bookingId!==null))return null
  return {id:x.id,listingId:x.listingId,title:x.title,rent:x.rent,status:x.status,bookingId:x.bookingId as string|null}
}
const statusLabel={pending:"Awaiting staff approval · no payment taken",issued:"Approved for payment review",declined:"Request declined · no payment taken"} as const

export function BookingRequestsPanel(props:{gateway:SchoolGateway;listing?:BookingRequestListing;onOpenBooking:(id:string)=>void}){
  return props.listing?<ManagedVisit onOpenBooking={props.onOpenBooking} key={props.listing.id} client={props.gateway} listing={props.listing.id}><ExistingBookings {...props}/></ManagedVisit>:<ExistingBookings {...props}/>
}
function ExistingBookings({gateway,listing,onOpenBooking}:{gateway:SchoolGateway;listing?:BookingRequestListing;onOpenBooking:(id:string)=>void}){
  const [rows,setRows]=useState<RequestItem[]>([])
  const [offer,setOffer]=useState<Quote|null>(null)
  const [known,setKnown]=useState(false)
  const [intakeOpen,setIntakeOpen]=useState(false)
  const [uncertain,setUncertain]=useState(false)
  const [statusError,setStatusError]=useState("")
  const [loading,setLoading]=useState(true)
  const [notice,setNotice]=useState("")
  const [busy,setBusy]=useState(false)
  const [reload,setReload]=useState(0)
  const work=useRef<AbortController|null>(null)
  const current=useRef(false)
  const isBusy=useRef(false)
  const lastListing=useRef(listing?.id)
  lastListing.current=listing?.id
  useEffect(()=>{current.current=true;return()=>{current.current=false;work.current?.abort()}},[])
  useEffect(()=>{
    setOffer(null);setNotice("");setUncertain(false)
    work.current?.abort()
  },[listing?.id])
  useEffect(()=>{
    const c=new AbortController();setLoading(true);setStatusError("")
    void gateway.request("accommodation-booking-requests",{},c.signal).then(raw=>{
      if(c.signal.aborted)return
      if(!object(raw)||!Array.isArray(raw.items)||raw.items.length>50)throw new Error("Invalid booking status")
      const entries=raw.items.map(request)
      if(entries.some(x=>!x))throw new Error("Invalid booking request")
      setRows(entries as RequestItem[]);setKnown(true)
      setIntakeOpen(raw.acceptingRequests===true);setUncertain(false)
      if(raw.acceptingRequests!==true)setOffer(null)
    }).catch(error=>{
      if(c.signal.aborted)return
      setKnown(false);setIntakeOpen(false)
      const status=error instanceof AuthRequestError?error.status:null
      setStatusError(status===401||status===403?"Use your verified FUOYE account to check booking requests."
        :status===503?"Booking requests are temporarily unavailable. Try again later."
        :"Couldn’t load booking requests. Refresh to try again.")
    }).finally(()=>{if(!c.signal.aborted)setLoading(false)})
    return()=>c.abort()
  },[gateway,reload])

  const operate=async(kind:"quote"|"request")=>{
    const id=listing?.id
    if(!uuid(id)||isBusy.current||!intakeOpen||uncertain)return
    if(kind==="request"&&(!offer||offer.listingId!==id))return
    const c=new AbortController()
    work.current=c;isBusy.current=true;setBusy(true);setNotice("")
    try{
      if(kind==="quote"){
        const result=quote(await gateway.request("accommodation-booking-quote",{listingId:id},c.signal),id)
        if(!result)throw Error("Invalid listing")
        if(current.current&&!c.signal.aborted&&lastListing.current===id)setOffer(result)
      }else if(offer){
        const result=await gateway.request("accommodation-booking-request",{listingId:id,acceptedTitle:offer.title,acceptedRent:offer.annualRent,confirm:true},c.signal)
        if(!object(result)||!uuid(result.id)||!["pending","declined","issued"].includes(String(result.status)))throw Error("Invalid request")
        if(current.current&&!c.signal.aborted&&lastListing.current===id){
          setNotice(result.status==="pending"?"Request received. Staff will review it. No payment taken.":result.status==="issued"?"There’s already an approved request for this listing.":"This request was already declined.")
          setOffer(null);setReload(x=>x+1)
        }
      }
    }catch(error){
      if(current.current&&!c.signal.aborted&&lastListing.current===id){
        setOffer(null)
        const status=error instanceof AuthRequestError?error.status:null
        if(kind==="request"&&status!==409&&status!==400){
          setUncertain(true);setReload(value=>value+1)
          setNotice("Checking whether your request was received. Review its status before sending another.")
        }else{
          setNotice(status===409?"Availability or rent changed. Review the current listing before trying again."
            :status===503?"Booking requests are temporarily paused."
            :"Couldn’t load this room’s request details. Try again.")
        }
      }
    }finally{
      if(work.current===c){work.current=null;isBusy.current=false;if(current.current)setBusy(false)}
    }
  }
  if(!listing&&loading&&!rows.length)return null
  const shown=listing?rows.filter(x=>x.listingId===listing.id):rows
  const latest=shown.find(x=>x.status==="pending"||x.status==="issued")
  return <View style={s.card}>
    <Text accessibilityRole="header" style={s.title}>{listing?"Rent this room":"Track your booking requests"}</Text>
    {listing?<View style={s.steps}>
      <Text style={s.step}>{latest?"✓":"1"} · Review rent</Text>
      <Text style={s.step}>{latest?"✓":"2"} · Request booking</Text>
      <Text style={s.step}>3 · Track status</Text>
    </View>:null}
    {listing?<Text style={s.note}>Request a solo room at the advertised rent. A request is not a confirmed booking, and nothing is charged now.</Text>:null}
    {listing&&known&&intakeOpen&&!uncertain&&!loading&&!offer&&!latest?<Button label={busy?"Checking listing…":"Review solo booking request"} disabled={busy} onPress={()=>void operate("quote")}/>:null}
    {listing&&known&&!intakeOpen&&!latest&&<Text style={s.note}>New requests are paused. You can still check decisions on earlier requests.</Text>}
    {loading||statusError?<Text accessibilityLiveRegion="polite" style={s.note}>{loading?"Checking booking requests…":statusError}</Text>:null}
    {!listing&&known&&!loading&&!shown.length?<Text style={s.note}>No booking requests yet. Choose an available listing to review its rent.</Text>:null}
    {offer?<View style={s.details}>
      <Text style={s.title}>{offer.title}</Text>
      <Text style={s.note}>{format.format(offer.annualRent)} annual rent before fees. Staff must confirm identity and availability before issuing a booking.</Text>
      <Button label={busy?"Submitting…":"Request this room · no payment"} solid disabled={busy} onPress={()=>Alert.alert("Send booking request?",format.format(offer.annualRent)+" yearly rent before fees. You won’t pay now.",
        [{text:"Keep reviewing",style:"cancel"},{text:"Send request",onPress:()=>void operate("request")}])}/>
      <Button label="Cancel review" disabled={busy} onPress={()=>setOffer(null)}/>
    </View>:null}
    {!!notice&&<Text accessibilityLiveRegion="polite" style={s.note}>{notice}</Text>}
    {known&&shown.map(x=><View key={x.id} style={s.details}>
      <Text style={s.title}>{x.title}</Text>
      <Text style={s.note}>{statusLabel[x.status]} · {format.format(x.rent)} annual rent before fees</Text>
      <Text selectable style={s.note}>Request ID: {x.id}</Text>
      {x.status==="pending"&&<Text style={s.note}>You can review the total and pay only after approval.</Text>}
      {x.bookingId?<Button label="Review payment" onPress={()=>onOpenBooking(x.bookingId!)}/>:null}
    </View>)}
    {!loading?<Button label="Refresh request status" disabled={busy} onPress={()=>setReload(x=>x+1)}/>:null}
  </View>
}
const s=StyleSheet.create({
  card:{backgroundColor:colors.panel,borderColor:colors.line,borderWidth:1,borderRadius:18,padding:14,gap:11},
  steps:{flexDirection:"row",flexWrap:"wrap",gap:7},step:{fontSize:12,fontWeight:"800",color:colors.cyan,backgroundColor:colors.cyanDim,paddingHorizontal:10,paddingVertical:6,borderRadius:16},
  details:{gap:8,borderTopWidth:1,borderColor:colors.line,paddingTop:10},
  title:{color:colors.ink,fontWeight:"800",fontSize:16},
  note:{color:colors.muted,fontSize:14,lineHeight:20},
})
