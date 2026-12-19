import {useRef,useState} from "react"
import {Modal,ScrollView,StyleSheet,Text,TextInput,View} from "react-native"
import {SafeAreaView} from "react-native-safe-area-context"
import {useStudyActivity} from "../study-progress/activity"
import {Bookmark} from "../study-progress/bookmarks"
import {useReduceMotion} from "../campus/screen-motion"
import {parseSupportReply} from "../app-support/model"
import {Button} from "../ui"
import {colors,surface,type} from "../theme"
import type {ActiveAttempt,ExamResult} from "./contract"

export function Revision({attempt,result,title}:{attempt:ActiveAttempt;result:ExamResult;title:string}){
 const support=useStudyActivity()?.support
 const reduce=useReduceMotion()
 const [mode,setMode]=useState<"retry"|"saved"|null>(null)
 const [index,setIndex]=useState(0),[choice,setChoice]=useState(""),[right,setRight]=useState(0)
 const [message,setMessage]=useState(""),[status,setStatus]=useState(""),[busy,setBusy]=useState(false)
 const [sent,setSent]=useState<string[]>([])
 const flight=useRef(false)
 const missed=result.review.filter(row=>row.selected!==null&&row.selected!==row.correct)
 const rows=mode==="retry"?missed:result.review
 const row=rows[index]
 const question=attempt.questions.find(q=>q.id===row?.questionId)
 function change(i:number){setIndex(i);setChoice("");setMessage("");setStatus("")}
 function open(next:typeof mode){if(flight.current)return;change(0);setRight(0);setMode(next)}
 async function send(){
   if(!support||!question||flight.current||message.trim().length<12)return
   flight.current=true;setBusy(true)
   try{
     const reply=await support("app-support-ticket",{p_category:"cbt",p_subject:"CBT question review",
       p_message:["Exam "+attempt.examId,"Question "+question.id,"Attempt "+attempt.id,message.trim()].join("\n")})
     if(!parseSupportReply(reply))throw Error()
     setSent(old=>[...old,question.id]);setStatus("Sent to UniBix. Check My support for replies.")
   }catch{setStatus("Couldn’t confirm delivery. Check My support before retrying.")}
   finally{flight.current=false;setBusy(false)}
 }
 return <>
   {missed.length>0&&<Button solid icon="reload" label={"Retry incorrect answers ("+missed.length+")"} onPress={()=>open("retry")}/>}
   <Button label="Bookmark or report a question" icon="bookmark-outline" onPress={()=>open("saved")}/>
   <Modal visible={!!mode} animationType={reduce?"none":"slide"} onRequestClose={()=>open(null)}>
    <SafeAreaView style={{flex:1,backgroundColor:colors.bg}}>
     <ScrollView key={index} keyboardShouldPersistTaps="handled" contentContainerStyle={s.page}>
       <Button disabled={busy} label="Back to results" onPress={()=>open(null)}/>
       <Text style={s.title}>{mode==="retry"?"Extra practice":"Review questions"}</Text>
       {mode==="retry"&&<Text style={s.help}>Practice only. Your official result stays the same.</Text>}
       {question&&row?<View style={s.box}>
         <Text style={s.help}>{index+1} of {rows.length}</Text>
         <Text style={s.body}>{question.text}</Text>
         {mode==="retry"?<>
           {question.options.map(o=><Button key={o.id} disabled={!!choice} solid={choice===o.id} label={o.text} onPress={()=>{setChoice(o.id);if(o.id===row.correct)setRight(n=>n+1)}}/>)}
           {!!choice&&<>
             <Text style={s.body}>{choice===row.correct?"Correct":"Correct answer: "+question.options.find(o=>o.id===row.correct)?.text}</Text>
             <Text style={s.help}>{row.explanation}</Text>
             <Button solid label={index+1===rows.length?"See practice score":"Next question"} onPress={()=>change(index+1)}/>
           </>}
         </>:<>
           <Text style={s.help}>{question.options.map(o=>o.text).join("\n")}</Text>
           <Bookmark key={question.id} id={"q:"+attempt.examId+":"+question.id} label={title} body={[question.text,...question.options.map(o=>"• "+o.text)].join("\n")}/>
           {support&&!sent.includes(question.id)&&<>
             <TextInput multiline style={s.input} editable={!busy} accessibilityLabel="Report a problem" value={message} onChangeText={setMessage} maxLength={900} placeholderTextColor={colors.muted} placeholder="What’s wrong with this question?"/>
             <Button label={busy?"Sending…":"Report to UniBix"} disabled={busy||message.trim().length<12} onPress={()=>void send()}/>
           </>}
           {!!status&&<Text accessibilityLiveRegion="polite" style={s.body}>{status}</Text>}
           <Button label="Previous" disabled={busy||!index} onPress={()=>change(index-1)}/>
           <Button label="Next" disabled={busy||index+1>=rows.length} onPress={()=>change(index+1)}/>
         </>}
       </View>:<Text style={s.title}>{right} / {rows.length} correct</Text>}
     </ScrollView>
    </SafeAreaView>
   </Modal>
 </>
}
const s=StyleSheet.create({
 page:{padding:18,gap:12,maxWidth:640,width:"100%",alignSelf:"center"},box:{...surface.card,padding:14,gap:12},
 body:{color:colors.ink,...type.body},help:{color:colors.muted,...type.small},title:{color:colors.ink,...type.section},
 input:{...surface.input,minHeight:86,padding:12,color:colors.ink}
})
