import { useCallback,useEffect,useRef,useState } from "react"
import { Alert,Modal,ScrollView,StyleSheet,Text,TextInput,View } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import { FeatureHeader,FeatureStatus } from "../campus/feature-ui"
import { AuthRequestError,type SchoolGateway } from "../official/gateway"
import { Button } from "../ui"
import { colors,surface } from "../theme"
import { useAppUpdates } from "../updates/runtime"
import { claimFieldError,claimFields,type DropKind } from "./claim"

type Award={id:string;title:string;description:string;kind:DropKind;sponsor:string|null;status:"assigned"|"claimed"|"fulfilled";assignedAt?:string;claimedAt?:string|null;fulfilledAt?:string|null;claimAvailable?:boolean}
const statusLabel={assigned:"Ready to claim",claimed:"Claim received",fulfilled:"Fulfilled"} as const
const dateLabel=(value?:string|null)=>value&&Number.isFinite(Date.parse(value))?
  new Date(value).toLocaleDateString("en-NG",{dateStyle:"medium",timeZone:"Africa/Lagos"}):null
const kindLabel={cash:"Cash",airtime:"Airtime",data:"Mobile data",delivery:"Delivery",sponsored:"Sponsored gift"} as const

export function NativeDrops({gateway,openRequested,onOpenHandled}:{gateway:SchoolGateway;openRequested?:boolean;onOpenHandled?:()=>void}) {
  const [open,setOpen]=useState(false),[pending,setPending]=useState<"inbox"|"claim"|null>(null)
  const [paused,setPaused]=useState(false)
  const [loaded,setLoaded]=useState(false),[award,setAward]=useState<Award|null>(null)
  const [awards,setAwards]=useState<Award[]>([]),[nextPage,setNextPage]=useState<number|null>(null)
  const selection=useRef<string|null>(null)
  const [details,setDetails]=useState<Record<string,string>>({}),[error,setError]=useState("")
  const [needsRefresh,setNeedsRefresh]=useState(false)
  const flight=useRef(false)
  const protect=useAppUpdates()?.setProtected
  const fields=award&&Object.hasOwn(claimFields,award.kind)?claimFields[award.kind]:null

  const load=useCallback(async(offset=0)=>{
    if(flight.current)return
    flight.current=true;setPending("inbox");setError("")
    try{
      const result=await gateway.nativeDrops("history",{offset}) as {availability?:string;award?:Award|null;awards?:Award[];nextOffset?:number|null}
      if(!result||typeof result!=="object")throw new Error("Invalid inbox")
      const pausedNow=result.availability==="paused"
      const entries=Array.isArray(result.awards)?result.awards:result.award?[result.award]:[]
      if(!pausedNow&&!Array.isArray(result.awards)&&!("award" in result))throw new Error("Invalid inbox")
      if(entries.some(item=>!item?.id||typeof item.title!=="string"||!Object.hasOwn(statusLabel,item.status)))throw new Error("Invalid Drop")
      setDetails({})
      setPaused(pausedNow)
      setAwards(previous=>offset?Array.from(new Map([...previous,...entries].map(item=>[item.id,item])).values()):entries)
      setNextPage(Number.isInteger(result.nextOffset)&&result.nextOffset===offset+20?result.nextOffset:null)
      if(selection.current&&offset===0){
        const next=entries.find(item=>item.id===selection.current)
        if(next)setAward(next)
        else if(!pausedNow){
          const refreshed=await gateway.nativeDrops("item",{awardId:selection.current}) as {award?:Award|null}
          const updated=refreshed?.award
          if(updated)setAward(previous=>previous?.id===updated.id?{...previous,...updated}:updated)
          else {selection.current=null;setAward(null)}
        }else {selection.current=null;setAward(null)}
      }
      setLoaded(true);setNeedsRefresh(false)
    }catch(e){
      setError(e instanceof AuthRequestError&&e.status===401
        ?"We couldn’t verify your session for Drops. Refresh to try again."
        :"Couldn’t load your Drops. Try refreshing the inbox.")
    }finally{flight.current=false;setPending(null)}
  },[gateway])

  const openInbox=useCallback(()=>{setOpen(true);void load()},[load])
  useEffect(()=>{
    if(openRequested){openInbox();onOpenHandled?.()}
  },[openRequested,openInbox,onOpenHandled])

  async function claim(){
    if(flight.current||!award||award.status!=="assigned"||award.claimAvailable===false||!fields||needsRefresh||
      fields.some(([field])=>claimFieldError(field,details[field]??"")))return

    flight.current=true;setPending("claim");setError("")
    protect?.("fuoye-drops-claim",true)
    try{
      const payload=Object.fromEntries(fields.map(([field])=>[field,details[field].trim()]))
      const result=await gateway.nativeDrops("claim",{...payload,award_id:award.id}) as {award?:{id:string;status:string}}
      if(result?.award?.id!==award.id||result.award.status!=="claimed")throw new Error("Unconfirmed claim")
      const receipt={...award,status:"claimed" as const,claimAvailable:false}
      setAward(receipt);setAwards(items=>items.map(item=>item.id===receipt.id?receipt:item));setDetails({})
    }catch(e){
      if(e instanceof AuthRequestError&&e.status===400){
        setError("Your details could not be verified. Check the form and try again.")
      }else{
        setNeedsRefresh(true)
        setError("We couldn’t confirm your claim. Refresh your inbox to see whether it went through.")
      }
    }finally{flight.current=false;setPending(null);protect?.("fuoye-drops-claim",false)}
  }

  function close(){
    if(flight.current)return
    setOpen(false);selection.current=null;setDetails({});setError("");setAward(null);setAwards([]);setNextPage(null);setLoaded(false);setPaused(false);setNeedsRefresh(false)
  }

  return <View style={s.card}>
    <FeatureHeader icon="gift-outline" title="TobixFuoye Drops" description="Claim gifts assigned to your FUOYE account."/>
    <Button label="Open my Drops" icon="arrow-right" onPress={openInbox}/>
    <Modal visible={open} onRequestClose={close} animationType="slide">
      <SafeAreaView style={s.safe}><ScrollView contentContainerStyle={s.body} keyboardShouldPersistTaps="handled">
        <Button label="Back to profile" icon="arrow-left" onPress={close} disabled={Boolean(pending)}/>
        <FeatureHeader icon="gift-outline" title="My Drops"/>
        {pending&&<Text accessibilityLiveRegion="polite" style={s.copy}>{pending==="claim"?"Submitting your claim…":"Checking your inbox…"}</Text>}
        {!!error&&<Text accessibilityRole="alert" style={s.error}>{error}</Text>}
        {loaded&&!award&&!awards.length&&!pending&&!error&&<FeatureStatus title={paused?"Drops are paused":"No Drop waiting"}
          description={paused?"Check back here when Drops reopen.":"An award will appear here when it’s assigned to this account."}/>}
        {!award&&!paused&&awards.map(item=><FeatureStatus key={item.id} title={item.title}
          description={statusLabel[item.status]+(dateLabel(item.fulfilledAt??item.claimedAt??item.assignedAt)?" · "+dateLabel(item.fulfilledAt??item.claimedAt??item.assignedAt):"")}>
          <Button label={item.status==="assigned"&&item.claimAvailable!==false?"Review gift":"View status"} disabled={Boolean(pending)} onPress={()=>{
            selection.current=item.id;setAward(item);setDetails({});setError("")
          }}/>
        </FeatureStatus>)}
        {!award&&!paused&&nextPage!==null&&<Button label="Load earlier Drops" disabled={Boolean(pending)} onPress={()=>void load(nextPage)}/>}
        {award&&<Button label="Back to inbox" disabled={Boolean(pending)} onPress={()=>{selection.current=null;setAward(null);setDetails({});setError("")}}/>}
        {award&&<FeatureStatus title={award.title} description={award.description}>
          <Text style={s.status}>{statusLabel[award.status]}{fields?" · "+kindLabel[award.kind]:""}</Text>
          {award.sponsor&&<Text style={s.copy}>From {award.sponsor}</Text>}
          {dateLabel(award.assignedAt)&&<Text style={s.copy}>Assigned {dateLabel(award.assignedAt)}</Text>}
          {award.status==="claimed"&&<Text style={s.copy}>Your claim was received. Check here for fulfillment updates.</Text>}
          {award.status==="fulfilled"&&dateLabel(award.fulfilledAt)&&<Text style={s.copy}>Fulfilled {dateLabel(award.fulfilledAt)}</Text>}
          {award.status==="assigned"&&award.claimAvailable===false&&<Text style={s.copy}>Claims for this gift are paused.</Text>}
          {award.status==="assigned"&&!fields&&<Text style={s.copy}>This gift type requires a newer version of UniBix.</Text>}
          {!paused&&award.status==="assigned"&&award.claimAvailable!==false&&fields&&!needsRefresh&&<>
            {fields.length>0&&<Text style={s.copy}>Enter the details needed to fulfill your gift. Never share a PIN, OTP or password.</Text>}
            {fields.map(([name,label,maxLength])=><View key={name} style={s.field}>
              <Text style={s.copy}>{label}</Text>
              <TextInput accessibilityLabel={label} value={details[name]??""} editable={!pending}
                onChangeText={value=>setDetails(current=>({...current,[name]:value}))} maxLength={maxLength}
                keyboardType={name==="account_number"?"number-pad":name==="phone"?"phone-pad":"default"}
                autoCorrect={false} style={s.input}/>
              {!!details[name]&&<Text style={s.error}>{claimFieldError(name,details[name])}</Text>}
            </View>)}
            <Button solid label="Review and claim" disabled={Boolean(pending)||fields.some(([name])=>Boolean(claimFieldError(name,details[name]??"")))}
              onPress={()=>Alert.alert("Claim "+award.title+"?",fields.length?"Check your details before submitting. A submitted claim can’t be edited here.":"This gift doesn’t require any additional details.",
                [{text:"Go back",style:"cancel"},{text:"Submit claim",onPress:()=>void claim()}])}/>
          </>}
        </FeatureStatus>}
        <Button label="Refresh inbox" icon="refresh" disabled={Boolean(pending)} onPress={()=>void load()}/>
      </ScrollView></SafeAreaView>
    </Modal>
  </View>
}
const s=StyleSheet.create({
  safe:{flex:1,backgroundColor:colors.bg},body:{padding:18,gap:14},card:{gap:9},
  field:{gap:5},copy:{fontSize:14,color:colors.muted,lineHeight:21},
  status:{fontSize:14,fontWeight:"800",color:colors.cyan},
  error:{fontSize:14,color:colors.warning},
  input:{...surface.input,minHeight:48,padding:10,color:colors.ink},
})
