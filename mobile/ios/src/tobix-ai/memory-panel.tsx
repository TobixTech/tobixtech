import {useState} from "react"
import {Alert,Pressable,ScrollView,StyleSheet,Switch,Text,TextInput,View} from "react-native"
import {colors} from "../theme"
import {Icon} from "../ui"
import {cleanMemoryNote,memoryNoteLimit,memoryTextLimit,type AiMemory,type MemoryProfile} from "./memory-model"

type Props={memory:AiMemory|null;profile:MemoryProfile;seed:string;busy:boolean;error:string;
  onSave:(state:AiMemory)=>Promise<boolean>;onRetry:()=>void}
export function AiMemoryPanel({memory,profile,seed,busy,error,onSave,onRetry}:Props){
  const [draft,setDraft]=useState(seed)
  const [editing,setEditing]=useState<string|null>(null)
  const [message,setMessage]=useState("")
  const clean=cleanMemoryNote(draft)
  async function saveNote(){
    if(!memory||busy)return
    if(!clean){setMessage("Use a short study or campus note. Don’t include passwords, codes or contact details.");return}
    if(!editing&&memory.notes.length>=memoryNoteLimit){setMessage("Your memory list is full. Delete a note to add another.");return}
    if(memory.notes.some(x=>x.id!==editing&&x.text.toLowerCase()===clean.toLowerCase())){setMessage("This note is already saved.");return}
    const row={id:editing??`${Date.now()}-${Math.random().toString(36).slice(2)}`,text:clean}
    const notes=editing?memory.notes.map(x=>x.id===editing?row:x):[row,...memory.notes]
    if(await onSave({...memory,notes})){setDraft("");setEditing(null);setMessage("Memory saved.")}
  }
  function forget(id?:string){
    if(!memory||busy)return
    Alert.alert(id?"Forget this memory?":"Clear saved notes?",id?"TobixAI won’t use this saved note again.":"This removes your saved notes, not your chat history.",[
      {text:"Cancel",style:"cancel"},
      {text:"Forget",style:"destructive",onPress:()=>{
        void onSave({...memory,notes:id?memory.notes.filter(row=>row.id!==id):[]}).then(ok=>{
          if(ok){setMessage(id?"Memory removed.":"Saved notes cleared.");if(!id||editing===id){setEditing(null);setDraft("")}}
        })
      }},
    ])
  }
  return <ScrollView style={s.screen} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
    <View style={s.lead}><Icon name="book-open-outline" size={25} color={colors.cyan}/><Text style={s.title}>TobixAI memory</Text></View>
    <Text style={s.body}>Choose what TobixAI can remember across chats on this phone. Relevant context is sent to the AI provider when you ask a question.</Text>
    {error?<Text accessibilityRole="alert" style={s.notice}>{error}</Text>:null}
    {!memory?<Pressable accessibilityRole="button" disabled={busy} style={s.button} onPress={onRetry}>
      <Text style={s.action}>{busy?"Loading memory…":"Retry memory"}</Text></Pressable>:<>
      <View style={s.group}>
        <MemorySwitch title="Use memory" detail="Off by default. Turning it off stops using these notes." value={memory.enabled} disabled={busy}
          change={enabled=>void onSave({...memory,enabled})}/>
        <MemorySwitch title="Use campus profile" detail={`FUOYE and your first name (${profile.displayName.trim().split(/\s+/u)[0]||"not set"}). No email or phone number.`}
          value={memory.profile} disabled={busy||!memory.enabled} change={profile=>void onSave({...memory,profile})}/>
        <MemorySwitch title="Use relevant past chat topics" detail="Uses broad topics like CBT or housing, not the full messages. Only from this account."
          value={memory.pastTopics} disabled={busy||!memory.enabled} change={pastTopics=>void onSave({...memory,pastTopics})}/>
      </View>
      <View style={s.group}>
        <Text style={s.heading}>{editing?"Edit saved note":"Save a note"}</Text>
        <TextInput value={draft} onChangeText={text=>{setDraft(text);setMessage("")}} maxLength={memoryTextLimit}
          placeholder="e.g. I like short CBT explanations" placeholderTextColor={colors.muted}
          accessibilityLabel="Saved memory note" editable={!busy} multiline style={s.input}/>
        {message?<Text accessibilityLiveRegion="polite" style={s.notice}>{message}</Text>:null}
        <Pressable accessibilityRole="button" accessibilityState={{disabled:busy||!draft.trim()}} disabled={busy||!draft.trim()}
          onPress={()=>void saveNote()} style={[s.button,s.primary,busy&&s.dim]}>
          <Text style={s.primaryText}>{editing?"Save changes":"Save memory"}</Text>
        </Pressable>
        {editing&&<Pressable accessibilityRole="button" style={s.button} onPress={()=>{setEditing(null);setDraft("");setMessage("")}}>
          <Text style={s.action}>Cancel edit</Text></Pressable>}
      </View>
      <Text style={s.heading}>Saved notes · {memory.notes.length}</Text>
      {!memory.notes.length&&<Text style={s.body}>No notes yet. You can also say “Remember that…” in chat to review and save a note.</Text>}
      {memory.notes.map(row=><View key={row.id} style={s.group}>
        <Text selectable style={s.note}>{row.text}</Text>
        <View style={s.actions}>
          <Pressable accessibilityRole="button" accessibilityLabel="Edit saved note" disabled={busy}
            style={s.button} onPress={()=>{setEditing(row.id);setDraft(row.text);setMessage("Edit the note above.")}}><Text style={s.action}>Edit</Text></Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Forget saved note" disabled={busy}
            style={s.button} onPress={()=>forget(row.id)}><Text style={s.action}>Forget</Text></Pressable>
        </View>
      </View>)}
      {!!memory.notes.length&&<Pressable accessibilityRole="button" disabled={busy} style={s.button} onPress={()=>forget()}>
        <Text style={s.action}>Clear saved notes</Text></Pressable>}
    </>}
  </ScrollView>
}
function MemorySwitch({title,detail,value,disabled,change}:{title:string;detail:string;value:boolean;disabled:boolean;change:(value:boolean)=>void}){
  return <View style={s.row}><View style={s.copy}><Text style={s.heading}>{title}</Text><Text style={s.body}>{detail}</Text></View>
    <Switch accessibilityLabel={title} value={value} disabled={disabled} onValueChange={change} trackColor={{true:"#22778a"}} thumbColor={value?colors.cyan:"#D2DFE4"}/></View>
}
const s=StyleSheet.create({
  screen:{flex:1},content:{padding:15,gap:13,paddingBottom:24},
  lead:{flexDirection:"row",alignItems:"center",gap:10},title:{color:colors.ink,fontSize:26,fontWeight:"900"},
  body:{color:colors.muted,fontSize:14,lineHeight:20},heading:{color:colors.ink,fontSize:16,fontWeight:"800"},
  group:{backgroundColor:colors.panel,borderRadius:19,padding:13,gap:11,borderWidth:1,borderColor:"#353B43"},
  row:{flexDirection:"row",alignItems:"center",gap:8,minHeight:62},copy:{flex:1,gap:3},
  input:{minHeight:56,maxHeight:110,color:colors.ink,borderColor:colors.line,borderWidth:1,backgroundColor:colors.bg,padding:10,borderRadius:14,fontSize:15},
  note:{color:colors.ink,fontSize:15,lineHeight:22},
  button:{borderWidth:1,borderColor:colors.line,borderRadius:20,minHeight:44,paddingHorizontal:13,justifyContent:"center",alignItems:"center"},
  primary:{backgroundColor:colors.cyan,borderColor:colors.cyan},primaryText:{color:colors.darkInk,fontWeight:"800"},action:{color:colors.cyan,fontWeight:"800"},
  actions:{flexDirection:"row",gap:8,flexWrap:"wrap"},notice:{color:colors.warning,fontSize:13,lineHeight:19},dim:{opacity:.6},
})
