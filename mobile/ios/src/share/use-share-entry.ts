import {useEffect,useSyncExternalStore} from "react"
import {Linking,Platform} from "react-native"
import {shareIngress} from "./ingress"
let readInitial=false
export function useShareEntry(){
 const event=useSyncExternalStore(shareIngress.subscribe,shareIngress.get,shareIngress.get)
 useEffect(()=>{
  if(Platform.OS==="web")return
  const sub=Linking.addEventListener("url",({url})=>{shareIngress.accept(url)})
  if(!readInitial){
    readInitial=true
    void Linking.getInitialURL().then(url=>{if(url&&!shareIngress.get())shareIngress.accept(url)},()=>{})
  }
  return()=>sub.remove()
 },[])
 return event
}
