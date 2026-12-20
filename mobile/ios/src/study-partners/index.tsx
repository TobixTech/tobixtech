import type {StudyAlert} from "./alerts"
import {useCallback} from "react"
import {ScrollView,KeyboardAvoidingView,Platform} from "react-native"
import type {SchoolGateway} from "../official/gateway"
import {Board,type RequestBoard} from "./board"
import {Action} from "./controls"
export function StudyPartners({gateway,back,open,initialAlert}:{initialAlert?:StudyAlert;gateway:SchoolGateway;back:()=>void;open:(course:string,learn:boolean)=>void}){
 const subscribe=useCallback((channel:string,wake:()=>void)=>gateway.watchStudy(channel,wake),[gateway])
 const request=useCallback<RequestBoard>((body,signal)=>gateway.partners(body,signal),[gateway])
 return <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==="ios"?"padding":undefined}>
  <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{width:"100%",alignSelf:"center",maxWidth:680,padding:18,paddingBottom:128,gap:16}}>
   <Action label="Back to Campus" onPress={back}/>
   <Board initialAlert={initialAlert} subscribe={subscribe} request={request} open={open}/>
  </ScrollView>
 </KeyboardAvoidingView>
}
