import {useCallback,useEffect,useRef,useState} from "react"
import {ScrollView,StyleSheet,Text,View} from "react-native"
import * as WebBrowser from "expo-web-browser"
import type {SchoolGateway} from "../official/gateway"
import {colors} from "../theme"
import {Button} from "../ui"
import {UnibixLoader} from "../unibix-loader"
import {checkoutLink,toBookings,toReview,type Booking,type BookingReview} from "./model"
import {BookingRequestsPanel,type BookingRequestListing} from "./booking-requests"
import { HousingPaymentReceipt } from "./receipt"
import { readReceipt, type PrivateReceipt } from "./receipt-model"

const format = new Intl.NumberFormat("en-NG",{style:"currency",currency:"NGN",maximumFractionDigits:0,minimumFractionDigits:0})
const labels = {
  unpaid:"Ready for review", "payment-pending":"Pending payment", paid:"Payment confirmed",
  refunded:"Refunded", verifying:"Awaiting verification", unavailable:"Booking not payable",
  "needs-review":"Amount needs review",
} as const
const detail = {
  refunded:"This booking has been marked refunded. No new payment can be started.",
  verifying:"The booking and payment records have not yet been reconciled. Refresh before making another payment.",
  unavailable:"This booking is closed or has not passed its verification checks. There is nothing to pay here.",
  "needs-review":"This booking has a pricing discrepancy. Don’t use an earlier payment link; contact TobixFuoye support for a confirmed total.",
} as const

export function AccommodationPaymentsScreen({gateway,onBack,listing}:{gateway:SchoolGateway;onBack:()=>void;listing?:BookingRequestListing}){
  const [rows,setRows]=useState<Booking[]|null>(null)
  const [selected,setSelected]=useState<string|null>(null)
  const [review,setReview]=useState<BookingReview|null>(null)
  const [receipt,setReceipt]=useState<PrivateReceipt|null>(null)
  const [receiptNote,setReceiptNote]=useState("")
  const [failure,setFailure]=useState("")
  const [notice,setNotice]=useState("")
  const [loading,setLoading]=useState(true)
  const [paying,setPaying]=useState(false)
  const [reload,setReload]=useState(0)
  const active=useRef<AbortController|null>(null)
  const payingNow=useRef(false)
  const mounted=useRef(true)
  const currentSelection=useRef(selected)
  currentSelection.current=selected
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;active.current?.abort()}},[])

  useEffect(()=>{
    const controller=new AbortController()
    setLoading(true);setFailure("");setReview(null);setReceipt(null);setReceiptNote("")
    void (async()=>{
      try{
        if(selected){
          const data=toReview(await gateway.request("accommodation-payment-review",{bookingId:selected},controller.signal),selected)
          if(!data)throw Error("Bad booking review")
          if(controller.signal.aborted)return
          setReview(data)
          if(data.status==="paid"||data.status==="payment-pending"){
            setReceiptNote("Loading your payment record…")
            void gateway.request("accommodation-payment-receipt",{bookingId:selected},controller.signal).then(raw=>{
              if(controller.signal.aborted)return
              const record=readReceipt(raw,selected,data.code)
              if(!record)throw Error("Invalid payment record")
              setReceipt(record);setReceiptNote("")
            }).catch(()=>{
              if(!controller.signal.aborted)setReceiptNote("Couldn’t load your payment record. Refresh status to try again.")
            })
          }
        }else{
          const data=toBookings(await gateway.request("accommodation-payment-list",{},controller.signal))
          if(!data)throw Error("Bad booking list")
          if(!controller.signal.aborted)setRows(data)
        }
      }catch{
        if(!controller.signal.aborted)setFailure(selected?"Couldn’t verify this booking. Refresh before paying.":"Couldn’t load your bookings.")
      }finally{
        if(!controller.signal.aborted)setLoading(false)
      }
    })()
    return()=>controller.abort()
  },[gateway,selected,reload])

  const back=useCallback(()=>{
    if(payingNow.current)return
    if(currentSelection.current){setSelected(null);setNotice("");return}
    onBack()
  },[onBack])
  const checkout=async()=>{
    if(!review||!("quote" in review)||!review.checkoutEnabled||payingNow.current)return
    payingNow.current=true;setPaying(true);setNotice("")
    const controller=new AbortController()
    active.current=controller
    try{
      const value=await gateway.request("accommodation-payment-checkout",
        {bookingId:review.id,expectedTotal:review.quote.total,confirm:true},controller.signal)
      const url=checkoutLink(value,review.quote.total)
      if(!url)throw Error("Unable to verify checkout destination")
      if(!mounted.current||controller.signal.aborted||currentSelection.current!==review.id)return
      await WebBrowser.openBrowserAsync(url)
      if(mounted.current&&!controller.signal.aborted){
        setNotice("Checkout closed. UniBix will confirm payment only after TobixFuoye verifies it.")
        setReload(i=>i+1)
      }
    }catch{
      if(mounted.current&&!controller.signal.aborted){
        setNotice("Couldn’t open checkout. Refresh the booking before you try again. If you already paid, wait for confirmation.")
        setReload(i=>i+1)
      }
    }finally{
      payingNow.current=false
      if(active.current===controller)active.current=null
      if(mounted.current)setPaying(false)
    }
  }

  return <ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
    <Button label={selected?(listing?"Back to request":"Back to bookings"):listing?"Back to listing":"Back to accommodation"} icon="arrow-left" onPress={back} disabled={paying}/>
    <Text accessibilityRole="header" style={s.heading}>{review?.title??(listing?listing.title:"My bookings & payments")}</Text>
    <Text style={s.note}>{selected?"Confirm the booking details and total before opening checkout.":listing?"Review the yearly rent, request a booking, and track the decision here.":"Review and track bookings assigned to your verified FUOYE account."}</Text>
    {!!notice&&<Text style={s.notice} accessibilityLiveRegion="polite">{notice}</Text>}
    {!selected&&<BookingRequestsPanel gateway={gateway} listing={listing} onOpenBooking={id=>{setSelected(id);setNotice("")}}/>}
    {loading&&(!listing||selected)?<UnibixLoader compact variant="form" label="Checking accommodation payments…"/>:null}
    {!loading&&failure&&(!listing||selected)?<View style={s.card}><Text style={s.notice}>{failure}</Text>
      <Button label="Refresh" icon="reload" onPress={()=>setReload(i=>i+1)}/></View>:null}
    {!loading&&!failure&&!selected&&!listing&&rows?.length===0?<View style={s.card}>
      <Text style={s.title}>No bookings linked to this account</Text>
      <Text style={s.note}>If you already have a booking code, ask TobixFuoye support to verify and link it. A code alone won’t link a booking.</Text>
      <Button label="Refresh bookings" icon="reload" onPress={()=>setReload(i=>i+1)}/>
    </View>:null}
    {!loading&&!failure&&!selected&&!listing&&rows?.map(row=><Button key={row.id} label={row.code?row.title+" · "+row.code:row.title}
      icon="home-outline" onPress={()=>{setSelected(row.id);setNotice("")}}/>)}
    {!loading&&!failure&&review&&review.id===selected?<>
      {receipt?.bookingId===review.id&&<HousingPaymentReceipt gateway={gateway} receipt={receipt} title={review.title}/>}
      <View style={s.card}>
      {!receipt&&<>
        {!!review.code&&<Text style={s.note}>Booking {review.code}</Text>}
        <Text style={s.title}>{labels[review.status]}</Text>
        {"paidAmount" in review?<Text style={s.total}>{format.format(review.paidAmount)}</Text>:null}
      </>}
      {!!receiptNote&&<Text style={s.note} accessibilityLiveRegion="polite">{receiptNote}</Text>}
      {review.status in detail?<Text style={s.note}>{detail[review.status as keyof typeof detail]}</Text>:null}
      {"quote" in review?<>
        {!receipt&&([["Rent or room share",review.quote.rent],["Platform fee",review.quote.platformFee],
          ["Processing fee",review.quote.processingFee],["VAT",review.quote.vat]] as const).map(([name,value])=>
          <View key={name} style={s.line}><Text style={s.note}>{name}</Text><Text style={s.title}>{format.format(value)}</Text></View>)}
        {!receipt&&<View style={s.line}><Text style={s.title}>Total (NGN)</Text><Text style={s.total}>{format.format(review.quote.total)}</Text></View>}
        {receipt?.paid||receipt?.status==="Payment refunded"?null:review.checkoutEnabled?<><Text style={s.note}>Checkout opens securely outside UniBix. UniBix never handles your card or bank credentials.</Text>
          <Button label={paying?"Checking checkout…":review.status==="payment-pending"?"Resume checkout":"Pay · "+format.format(review.quote.total)} icon="lock-outline"
            solid disabled={paying} onPress={()=>void checkout()}/></>
          :<Text style={s.note}>Online checkout isn’t enabled in this version.</Text>}
      </>:null}
      <Button label="Refresh status" icon="reload" disabled={paying} onPress={()=>setReload(i=>i+1)}/>
    </View></>:null}
  </ScrollView>
}
const s=StyleSheet.create({
  page:{padding:18,gap:14,paddingBottom:48},
  heading:{color:colors.ink,fontSize:27,fontWeight:"900"},
  note:{color:colors.muted,fontSize:14,lineHeight:20,flexShrink:1},
  notice:{color:colors.warning,fontSize:14,lineHeight:20},
  title:{color:colors.ink,fontSize:16,fontWeight:"800",flexShrink:1},
  total:{color:colors.cyan,fontWeight:"900",fontSize:22},
  card:{backgroundColor:colors.panel,borderColor:colors.line,borderWidth:1,borderRadius:19,padding:15,gap:13},
  line:{justifyContent:"space-between",alignItems:"center",flexDirection:"row",gap:10},
})
