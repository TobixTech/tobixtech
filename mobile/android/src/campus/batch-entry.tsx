
import {useCallback,useState} from "react"
import { Modal,View,Text } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import { Button } from "../ui"
import { colors } from "../theme"
import type { SchoolGateway } from "../official/gateway"
import { AnonymousTalkScreen,type AnonymousTalkRequest } from "./anonymous-talk"
import { MarketplaceScreen,type MarketplaceRequest } from "../marketplace/screen"

export function CampusBatchEntry({gateway,feature}:{gateway:SchoolGateway;feature:"anonymous-talk"|"marketplace"}){
 const [open,setOpen]=useState(false)
 const talk=useCallback<AnonymousTalkRequest>((action,args,signal)=>gateway.anonymousTalk(action,args,signal),[gateway])
 const market=useCallback<MarketplaceRequest>((input,signal)=>gateway.marketplace(input,signal),[gateway])
 const newDraftId=useCallback(async()=>{
   const r=await market({action:"draft-id"}) as {id?:string}
   if(!r?.id||!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(r.id))throw new Error("Could not prepare a new listing.")
   return r.id
 },[market])
 return <>
   <View style={{backgroundColor:colors.bg,borderRadius:20,borderWidth:1,borderColor:colors.muted,padding:16,gap:10}}>
     <Text style={{fontWeight:"700",fontSize:18,color:colors.cyan}}>{feature==="anonymous-talk"?"Anonymous Talk":"Marketplace"}</Text>
     <Text style={{fontSize:15,lineHeight:22,color:colors.muted}}>{feature==="anonymous-talk"?"Read posts or ask a question without showing your name to other students. Leave out identifying details.":"Browse student listings or start a draft. Staff review your listing before it appears."}</Text>
     <Button label={feature==="anonymous-talk"?"Open anonymous posts":"Browse or sell an item"} onPress={()=>setOpen(true)}/>
   </View>
   <Modal visible={open} onRequestClose={()=>setOpen(false)} animationType="slide">
     <SafeAreaView style={{flex:1,backgroundColor:colors.bg}}>
       {open&&(feature==="anonymous-talk"?<AnonymousTalkScreen request={talk} onBack={()=>setOpen(false)}/>:<MarketplaceScreen request={market} onBack={()=>setOpen(false)} newDraftId={newDraftId}/>)}
     </SafeAreaView>
   </Modal>
 </>
}

