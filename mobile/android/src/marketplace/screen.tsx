import {useEffect,useRef,useState,type ComponentRef} from "react"
import {ActivityIndicator,Alert,Pressable,ScrollView,StyleSheet,Text,TextInput,View} from "react-native"

import {AuthRequestError} from "../official/gateway"
import {FeatureHeader,FeatureStatus} from "../campus/feature-ui"
import {parseListingPrice} from "./price"

type Payload={action:string;[key:string]:unknown}
export type MarketplaceRequest=(input:Payload,signal?:AbortSignal)=>Promise<unknown>
type Item={id:string;title:string;description:string;category:string;campus:string;condition:string;price_naira:number;move_out_sale?:boolean;owned?:boolean;state?:string;revision?:number;moderation_note?:string|null}
type Inquiry={id:string;listing_id:string;initial_message:string;seller_reply:string|null;unibix_marketplace_listings:{title:string;state:string}}
type Mode="browse"|"mine"|"buyer"|"seller"
type Form={title:string;description:string;category:string;campus:string;condition:string;price:string;moveOutSale:boolean}
const blank:Form={title:"",description:"",category:"textbooks",campus:"oye",condition:"good",price:"",moveOutSale:false}
const sections={browse:"Browse",mine:"My listings",buyer:"My inquiries",seller:"Seller inbox"}
const listingStates:Record<string,string>={draft:"Draft",pending:"In staff review",published:"Live",rejected:"Changes needed",sold:"Sold",withdrawn:"Withdrawn",hidden:"Hidden by staff"}
const categories={textbooks:"Textbooks","room-essentials":"Room essentials",electronics:"Electronics",other:"Other"}
const campuses={oye:"Oye",ikole:"Ikole"}
const conditions={"like-new":"Like new",good:"Good",fair:"Fair"}
const reasons={scam:"Possible scam",prohibited:"Prohibited item","contact-info":"Contact information",misleading:"Misleading",other:"Other"}
function message(error:unknown){
 if(error instanceof AuthRequestError){
   if(error.status===401||error.status===403)return "Sign in with your verified FUOYE account to use Marketplace."
   if(error.status===404||error.status===503)return "Marketplace is unavailable right now. Please try again later."
   if(error.status===409)return "This listing or inquiry has changed. Refresh before trying again."
   if(error.status===429)return "You’ve reached the request limit. Try again later."
   if(error.status===400)return "Check the required fields and remove any contact or payment details."
 }
 return "Marketplace request failed. Try again."
}
const label=(items:Record<string,string>,key:string)=>items[key]??key

export function MarketplaceScreen({request,onBack,newDraftId}:{request:MarketplaceRequest;onBack:()=>void;newDraftId:()=>string|Promise<string>}){
 const [mode,setMode]=useState<Mode>("browse"),[page,setPage]=useState(0),[more,setMore]=useState(false),[revision,setRevision]=useState(0)
 const [items,setItems]=useState<Item[]>([]),[inbox,setInbox]=useState<Inquiry[]>([]),[selected,setSelected]=useState<string|null>(null)
 const [searchInput,setSearchInput]=useState(""),[search,setSearch]=useState("")
 const [filter,setFilter]=useState(""),[campus,setCampus]=useState("")
 const [moveOut,setMoveOut]=useState(false),[hasMoveOut,setHasMoveOut]=useState(false)
 const [form,setForm]=useState(blank),[edit,setEdit]=useState<Item|null>(null),[editing,setEditing]=useState(false)
 const [text,setText]=useState(""),[reason,setReason]=useState("scam")
 const [notice,setNotice]=useState(""),[error,setError]=useState(""),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false)
 const scroll=useRef<ComponentRef<typeof ScrollView>>(null)
 const flight=useRef(false),draftId=useRef<string|null>(null),mounted=useRef(false)
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false}},[])
 useEffect(()=>{
   const stop=new AbortController()
   const action=mode==="buyer"||mode==="seller"?"inbox":mode
   setLoading(true);setError("")
   void Promise.resolve().then(()=>request({
     action,page,...(action==="inbox"?{as:mode}:{}),
     ...(action==="browse"?{...(filter?{category:filter}:{}),...(campus?{campus}:{}),...(moveOut?{moveOut:true}:{}),...(search?{search}:{})}:{})
   },stop.signal)).then(raw=>{
     if(stop.signal.aborted)return
     const data=raw as {items:Item[]|Inquiry[];hasMore:boolean;moveOutAvailable?:boolean}
     if(!Array.isArray(data?.items))throw new Error("Could not read marketplace data.")
     if(action==="browse"){
       if(moveOut&&data.moveOutAvailable!==true)throw new Error("Move-out sales are temporarily unavailable.")
       setHasMoveOut(data.moveOutAvailable===true)
     }
     setMore(data.hasMore===true);setItems(action==="inbox"?[]:data.items as Item[]);setInbox(action==="inbox"?data.items as Inquiry[]:[])
   }).catch(e=>{if(!stop.signal.aborted){setItems([]);setInbox([]);setMore(false);setError(message(e))}})
     .finally(()=>{if(!stop.signal.aborted)setLoading(false)})
   return()=>stop.abort()
 },[request,mode,page,filter,campus,moveOut,search,revision])
 const resetInput=()=>{setSelected(null);setText("");setReason("scam")}
 const updateForm=<K extends keyof Form>(key:K,value:Form[K])=>setForm(base=>({...base,[key]:value}))
 const switchMode=(value:Mode)=>{if(value===mode&&page===0)return;setMode(value);setPage(0);setItems([]);setInbox([]);setNotice("");setError("");resetInput()}
 async function write(build:()=>Payload|Promise<Payload>,done:string,success?:()=>void){
   if(flight.current)return
   flight.current=true;setBusy(true);setError("");setNotice("")
   try{
     await request(await build())
     if(mounted.current){success?.();setNotice(done);setRevision(n=>n+1)}
   }catch(e){if(mounted.current)setError(message(e))}
   finally{flight.current=false;if(mounted.current)setBusy(false)}
 }
 const priceNaira=parseListingPrice(form.price)
 const validationError=form.title.trim().length<5?"Enter a title with at least 5 characters."
   :form.description.trim().length<10?"Describe the item in at least 10 characters."
   :priceNaira===null?"Enter a whole-naira price from ₦1 to ₦1,000,000.":""
 const save=(submitForReview:boolean)=>{
   if(validationError||priceNaira===null)return
   void write(async()=>{
     const id=edit?.id??draftId.current??(draftId.current=await newDraftId())
     const {moveOutSale,...fields}=form
     return {...fields,...(hasMoveOut||edit?.move_out_sale?{moveOutSale}:{}),action:edit?"edit":"create",id,revision:edit?.revision,priceNaira,submitForReview}
   },submitForReview?"Sent to staff. Check My listings for its review status.":"Draft saved. Submit it for review when ready.",()=>{
     setForm(blank);setEdit(null);setEditing(false);draftId.current=null;setPage(0)
   })
 }
 const listingAction=(action:string,x:Item,done:string)=>void write(()=>({action,id:x.id,revision:x.revision}),done)
 const beginEdit=(x:Item)=>{
   scroll.current?.scrollTo({y:0,animated:true})
   setEdit(x);setEditing(true);setForm({title:x.title,description:x.description,category:x.category,campus:x.campus,condition:x.condition,price:String(x.price_naira),moveOutSale:x.move_out_sale===true})
 }
 const keySelect=(key:string)=>{setSelected(selected===key?null:key);setText("");setReason("scam")}
 const searchListings=()=>{setSearch(searchInput.trim());setPage(0);resetInput()}
 const clearFilters=()=>{setFilter("");setCampus("");setMoveOut(false);setSearch("");setSearchInput("");setPage(0);resetInput()}
 const hasFilters=Boolean(filter||campus||moveOut||search)
 const formChoices=(key:"category"|"campus"|"condition",values:Record<string,string>)=><Choices values={values} selected={form[key]} choose={value=>updateForm(key,value)} disabled={busy}/>
 return <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" style={s.screen} contentContainerStyle={s.body}>
   <Button title="Back" onPress={onBack} disabled={busy}/>
   <FeatureHeader icon="storefront-outline" title="Campus Marketplace" description="Find used essentials in Oye and Ikole, or list an item of your own."/>
   {!(mode==="mine"&&editing)&&<Button title="Sell an item" onPress={()=>{switchMode("mine");setEditing(true);scroll.current?.scrollTo({y:0,animated:true})}} disabled={busy}/>}
   <Choices values={sections} selected={mode} choose={value=>switchMode(value as Mode)} disabled={busy}/>
   {mode==="browse"&&<View style={s.card}>
     <View style={s.row}>
       <TextInput style={[s.input,s.search]} accessibilityLabel="Search listing titles" placeholder="Search items" placeholderTextColor="#8babba"
         value={searchInput} onChangeText={setSearchInput} onSubmitEditing={searchListings} returnKeyType="search" maxLength={60} editable={!busy}/>
       <Button title="Search" onPress={searchListings} disabled={busy}/>
     </View>
     {hasMoveOut&&<Choices values={{all:"All listings",move:"Move-out sales · lowest price first"}} selected={moveOut?"move":"all"} choose={value=>{setMoveOut(value==="move");setPage(0);resetInput()}} disabled={busy}/>} 
     <Choices values={{"":"All categories",...categories}} selected={filter} choose={value=>{setFilter(value);setPage(0);resetInput()}} disabled={busy}/>
     <Choices values={{"":"All campuses",...campuses}} selected={campus} choose={value=>{setCampus(value);setPage(0);resetInput()}} disabled={busy}/>
     {hasFilters&&<Button title="Clear filters" onPress={clearFilters} disabled={busy}/>}
   </View>}
   {mode==="mine"&&editing&&<View style={s.card}>
     <Text style={s.heading} accessibilityRole="header">{edit?"Edit listing draft":"Create a listing"}</Text>
     <Text style={s.copy}>No phone numbers, links, home addresses, or payment details. A staff member must approve the listing.</Text>
     <Text style={s.copy}>Title</Text>
     <TextInput style={s.input} accessibilityLabel="Title" placeholder="Title" placeholderTextColor="#8babba" value={form.title} onChangeText={t=>updateForm("title",t)} maxLength={80} editable={!busy}/>
     <Text style={s.copy}>Description · 10 characters minimum</Text>
     <TextInput style={s.input} accessibilityLabel="Description" placeholder="Description" placeholderTextColor="#8babba" value={form.description} onChangeText={t=>updateForm("description",t)} maxLength={600} multiline editable={!busy}/>
     <Text style={s.copy}>Price in naira</Text>
     <TextInput style={s.input} accessibilityLabel="Price in naira" placeholder="Price in naira" placeholderTextColor="#8babba" value={form.price} onChangeText={t=>updateForm("price",t)} keyboardType="number-pad" maxLength={9} editable={!busy}/>
     {hasMoveOut&&<Choices values={{regular:"Regular listing",move:"I’m selling this as I move out"}} selected={form.moveOutSale?"move":"regular"} choose={value=>updateForm("moveOutSale",value==="move")} disabled={busy}/> }
     <Text style={s.copy}>Category</Text>{formChoices("category",categories)}
     <Text style={s.copy}>Campus</Text>{formChoices("campus",campuses)}
     <Text style={s.copy}>Condition</Text>{formChoices("condition",conditions)}
     {!!validationError&&<Text style={s.copy} accessibilityLiveRegion="polite">{validationError}</Text>}
     <View style={s.row}>
       <Button title={busy?"Saving…":"Submit for review"} primary onPress={()=>save(true)} disabled={busy||!!validationError}/>
       <Button title="Save draft" onPress={()=>save(false)} disabled={busy||!!validationError}/>
       <Button title="Close form" onPress={()=>setEditing(false)} disabled={busy}/>
     </View>
   </View>}
   {loading&&<ActivityIndicator color="#64E5F1" accessibilityLabel="Loading marketplace"/>}
   {!!notice&&<Text style={s.copy} accessibilityLiveRegion="polite">{notice}</Text>}
   {!!error&&<View style={s.card}><Text style={s.error} accessibilityLiveRegion="polite">{error}</Text>
     <Button title="Try again" onPress={()=>setRevision(n=>n+1)} disabled={busy||loading}/>
   </View>}
   {!loading&&!error&&!items.length&&!inbox.length&&<FeatureStatus
     title={mode==="browse"?(hasFilters?"No matching listings":"No approved listings yet"):mode==="mine"?"No listings yet":mode==="buyer"?"No inquiries sent":"No buyer inquiries yet"}
     description={mode==="browse"&&hasFilters?"Try another title or clear the filters.":undefined}/> }
   {!loading&&items.map(x=><View key={x.id} style={s.card}>
     <View style={s.listingHeading}>
       <Text style={[s.heading,s.search]}>{x.title}</Text><Text style={s.price}>₦{x.price_naira.toLocaleString("en-NG")}</Text>
     </View>
     <Text style={s.copy}>{x.move_out_sale?"Move-out sale · ":""}{label(categories,x.category)} · {label(campuses,x.campus)} · {label(conditions,x.condition)}{x.state?" · "+label(listingStates,x.state):""}</Text>
     <Text style={s.copy}>{x.description}</Text>
     {!!x.moderation_note&&<Text style={s.copy}>Review note: {x.moderation_note}</Text>}
     {mode==="mine"&&<View style={s.row}>
       {(x.state==="draft"||x.state==="rejected")&&<Button title="Edit draft" onPress={()=>beginEdit(x)} disabled={busy}/>}
       {x.state==="draft"&&<Button title="Submit for review" onPress={()=>listingAction("submit",x,"Submitted for staff review.")} disabled={busy}/>}
       {x.state==="published"&&<Button title="Mark sold" onPress={()=>Alert.alert("Mark this item sold?","Buyers will stop seeing it in Browse.",[{text:"Cancel",style:"cancel"},{text:"Mark sold",onPress:()=>listingAction("sold",x,"Marked sold.")}])} disabled={busy}/>}
       {["draft","pending","published","rejected"].includes(x.state??"")&&<Button title="Withdraw" onPress={()=>Alert.alert("Withdraw this listing?","It will leave Browse and any pending staff review.",[{text:"Cancel",style:"cancel"},{text:"Withdraw",style:"destructive",onPress:()=>listingAction("withdraw",x,"Listing withdrawn.")}])} disabled={busy}/>}
     </View>}
     {mode==="browse"&&x.owned&&<Button title="Manage your listing" onPress={()=>{switchMode("mine");scroll.current?.scrollTo({y:0,animated:true})}} disabled={busy}/>}
     {mode==="browse"&&!x.owned&&<>
       <Button title={selected===x.id?"Close inquiry or report":"Inquire or report"} onPress={()=>keySelect(x.id)} disabled={busy}/>
       {selected===x.id&&<>
         <Text style={s.copy}>Meet in a public place and inspect the item before paying.</Text>
         <Compose value={text} change={setText} title="Private inquiry" disabled={busy}/>
         <Button title="Send inquiry" onPress={()=>void write(()=>({action:"inquire",id:x.id,message:text}),"Inquiry sent. The seller’s reply will appear here.",()=>{switchMode("buyer");scroll.current?.scrollTo({y:0,animated:true})})} disabled={busy||text.trim().length<5}/>
         <Text style={s.copy}>Report a concern</Text><Choices values={reasons} selected={reason} choose={setReason} disabled={busy}/>
         <Button title="Submit private report" onPress={()=>void write(()=>({action:"report",id:x.id,reason}),"Report submitted privately.",resetInput)} disabled={busy}/>
       </>}
     </>}
   </View>)}
   {!loading&&inbox.map(x=><View key={x.id} style={s.card}>
     <Text style={s.heading}>{x.unibix_marketplace_listings.title}</Text>
     <Text style={s.copy}>Inquiry: {x.initial_message}</Text>
     {x.seller_reply?<Text style={s.copy}>Seller: {x.seller_reply}</Text>:mode==="seller"?<>
       <Button title={selected===x.id?"Cancel reply":"Write a reply"} onPress={()=>keySelect(x.id)} disabled={busy}/>
       {selected===x.id&&<>
         <Compose value={text} change={setText} title="Private reply" disabled={busy}/>
         <Button title="Reply privately" onPress={()=>void write(()=>({action:"reply",id:x.id,message:text}),"Reply sent privately.",resetInput)} disabled={busy||text.trim().length<5}/>
       </>}
     </>:<Text style={s.copy}>Waiting for the seller’s reply.</Text>}
   </View>)}
   <View style={s.row}>
     {page>0&&<Button title="Previous page" onPress={()=>{setPage(n=>n-1);resetInput()}} disabled={busy||loading}/>}
     {more&&<Button title="Next page" onPress={()=>{setPage(n=>n+1);resetInput()}} disabled={busy||loading}/>}
     <Button title="Refresh" onPress={()=>setRevision(n=>n+1)} disabled={busy||loading}/>
   </View>
 </ScrollView>
}

const Compose=({value,change,title,disabled}:{value:string;change:(s:string)=>void;title:string;disabled:boolean})=><TextInput value={value} onChangeText={change} editable={!disabled} maxLength={240} placeholder={title} placeholderTextColor="#8babba" accessibilityLabel={title} style={s.input} multiline/>
const Button=({title,onPress,disabled=false,selected=false,primary=false}:{title:string;onPress:()=>void;disabled?:boolean;selected?:boolean;primary?:boolean})=>
 <Pressable accessibilityRole="button" accessibilityState={{disabled,selected}} disabled={disabled} onPress={onPress} style={[s.button,selected&&s.active,primary&&s.primary,disabled&&s.disabled]}><Text style={[s.buttonText,primary&&s.primaryText]}>{title}</Text></Pressable>
const Choices=({values,selected,choose,disabled}:{values:Record<string,string>;selected:string;choose:(v:string)=>void;disabled?:boolean})=>
 <View style={s.row}>{Object.entries(values).map(([key,title])=><Button key={key} title={title} onPress={()=>choose(key)} selected={selected===key} disabled={disabled}/>)}</View>
const s=StyleSheet.create({
 screen:{flex:1,backgroundColor:"#08141D"},body:{padding:18,gap:13,paddingBottom:36},
 search:{flex:1,minWidth:112},listingHeading:{flexDirection:"row",flexWrap:"wrap",alignItems:"baseline",gap:8},price:{color:"#64E5F1",fontSize:18,fontWeight:"800"},heading:{color:"#F0F8FA",fontSize:18,fontWeight:"800"},
 copy:{color:"#B9CDD4",fontSize:15,lineHeight:21},error:{color:"#FAD887",fontSize:15},
 row:{flexDirection:"row",flexWrap:"wrap",gap:8},
 card:{gap:10,padding:14,borderRadius:18,borderWidth:1,borderColor:"#2B4854",backgroundColor:"#10232E"},
 input:{color:"#F0F8FA",backgroundColor:"#08141D",borderWidth:1,borderColor:"#2B4854",padding:10,borderRadius:12},
 button:{minHeight:44,borderWidth:1,borderColor:"#2B4854",backgroundColor:"#10232E",padding:10,borderRadius:14,alignSelf:"flex-start",justifyContent:"center"},
 primary:{backgroundColor:"#64E5F1",borderColor:"#64E5F1"},primaryText:{color:"#08141D"},buttonText:{color:"#64E5F1",fontWeight:"700"},active:{borderColor:"#64E5F1",backgroundColor:"#163B45"},disabled:{opacity:0.5},
})
