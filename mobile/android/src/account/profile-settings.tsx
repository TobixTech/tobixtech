import { useEffect, useRef, useState } from "react"
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native"
import { colors, surface, type } from "../theme"
import { normalizedDisplayName, type CampusProfile } from "./profile-model"

export type ProfileActions={
  saveDisplayName(displayName:string):Promise<CampusProfile>
  signOutAndClearCampus():Promise<void>
}

// Render with a verified active account and an authenticated adapter only.
export function ProfileSettings({profile,actions}:{profile:CampusProfile;actions:ProfileActions}){
  const [name,setName]=useState(profile.displayName)
  const [current,setCurrent]=useState(profile)
  const [status,setStatus]=useState("")
  const [busy,setBusy]=useState(false)
  const running=useRef(false)
  useEffect(()=>{setCurrent(profile);setName(profile.displayName);setStatus("")},[profile.campus,profile.email,profile.displayName])
  const clean=normalizedDisplayName(name)
  async function run(operation:()=>Promise<void>,error:string){
    if(running.current)return
    running.current=true;setBusy(true);setStatus("")
    try{await operation()}catch{setStatus(error)}finally{running.current=false;setBusy(false)}
  }
  function save(){
    if(!clean||clean===current.displayName)return
    void run(async()=>{
      const updated=await actions.saveDisplayName(clean)
      if(updated.campus!==current.campus||updated.email!==current.email||normalizedDisplayName(updated.displayName)!==clean)throw new Error("Unconfirmed save")
      setCurrent(updated);setName(updated.displayName);setStatus("Profile updated")
    },"Couldn’t confirm the change. Please try again.")
  }
  return <View style={s.wrap}>

    <View style={s.card}>
    <Text accessibilityRole="header" style={s.title}>Account name</Text>
    <Text style={s.muted}>{current.email}</Text>
    <Text style={s.muted}>Display name</Text>
    <TextInput accessibilityLabel="Display name" autoComplete="name" maxLength={64} editable={!busy} value={name} onChangeText={setName} style={s.input}/>
    <Pressable accessibilityRole="button" disabled={busy||!clean||clean===current.displayName} onPress={save}
      style={[s.button,s.primary,(busy||!clean||clean===current.displayName)&&s.disabled]}><Text style={s.primaryText}>Save profile</Text></Pressable>
    {!!status&&<Text accessibilityLiveRegion="polite" style={s.muted}>{status}</Text>}
    </View>
  </View>
}
const s=StyleSheet.create({
  wrap:{gap:10},identity:{flexDirection:"row",alignItems:"center",gap:11,padding:16,...surface.highlight},avatar:{width:43,height:43,borderRadius:16,alignItems:"center",justifyContent:"center",backgroundColor:colors.cyanDim},avatarText:{color:colors.cyan,fontWeight:"900",fontSize:15},
  card:{...surface.card,gap:11,padding:17},
  title:{color:colors.ink,...type.section},muted:{color:colors.muted,lineHeight:21},
  input:{...surface.input,color:colors.ink,paddingHorizontal:14,minHeight:49,...type.body},
  button:{minHeight:46,borderRadius:999,borderWidth:1,borderColor:colors.line,alignItems:"center",justifyContent:"center"},
  primary:{backgroundColor:colors.cyan,borderColor:colors.cyan},primaryText:{color:colors.darkInk,fontWeight:"900"},
  disabled:{opacity:.5},
})
