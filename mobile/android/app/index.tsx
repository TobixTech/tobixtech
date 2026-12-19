import {shareIngress} from "../src/share/ingress"
import {useShareEntry} from "../src/share/use-share-entry"
import {useMemo,useState} from "react"
import {useLocalSearchParams} from "expo-router"
import {CampusGate} from "../src/campus/picker"
import {validCbtEvent} from "../src/cbt/push-destination"
import {isReplyId} from "../src/tobix-ai/reply-job-model"
import {OfficialHub} from "../src/official/hub"

export default function Home(){
  const [epoch,setEpoch]=useState(0)
  const {focus,pushAt,cbtEvent,replyId}=useLocalSearchParams<{focus?:string;pushAt?:string;cbtEvent?:string;replyId?:string}>()
  const openCbtFromPush=useMemo(()=>focus==="cbt"&&typeof pushAt==="string"&&/^\d{8,16}$/.test(pushAt)?{at:pushAt,event:validCbtEvent(cbtEvent)?cbtEvent:undefined}:undefined,[focus,pushAt,cbtEvent])
  const openShare=useShareEntry()
  return <CampusGate key={epoch} sharedCbt={openShare?.target.view==="cbt"}><OfficialHub onReset={()=>{shareIngress.clear();setEpoch(n=>n+1)}} openCbtFromPush={openCbtFromPush} openShare={openShare} openAiReply={focus==="tobix-ai"&&isReplyId(replyId)?replyId:undefined}/></CampusGate>
}
