import {useEffect,useState} from "react"
import {Text,Switch,View} from "react-native"
import {useSQLiteContext} from "expo-sqlite"
import {colors,type} from "../theme"
import {readValue,writeValue} from "../local"
import {permitStudyAlerts} from "./background"
export function AlertSwitch({account,kind}:{account:string;kind:"partners"|"cbt"}){
 const db=useSQLiteContext(),key="updates:"+kind+":"+account
 const [on,set]=useState(false),[busy,lock]=useState(true),[error,fail]=useState("")
 const label=kind==="cbt"?"New CBT practice":"Partner invitations & sessions"
 useEffect(()=>{void readValue(db,key).then(v=>set(v==="on")).catch(()=>fail("Couldn’t load preferences.")).finally(()=>lock(false))},[db,key])
 async function toggle(value:boolean){
  lock(true);fail("")
  try{
   if(value&&!await permitStudyAlerts()){fail("Allow notifications in your device settings.");return}
   await writeValue(db,key,value?"on":"off")
   set(value)
  }catch{fail("Couldn’t update notifications. Try again.")}
  finally{lock(false)}
 }
 return <View>
   <View style={{flexDirection:"row",alignItems:"center",gap:12}}>
    <Text style={{flex:1,...type.body,color:colors.ink}}>{label}</Text>
    <Switch accessibilityLabel={label} value={on} disabled={busy} onValueChange={v=>void toggle(v)} trackColor={{true:colors.cyan}}/>
   </View>
   {!!error&&<Text style={{color:colors.warning}}>{error}</Text>}
 </View>
}
