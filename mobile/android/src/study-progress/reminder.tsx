import {useEffect,useState} from "react"
import {Platform,Text} from "react-native"
import * as Notifications from "expo-notifications"
import {Button} from "../ui"
import {colors} from "../theme"

const id="unibix-streak-evening"
export function StreakReminder(){
 const [enabled,setEnabled]=useState(false),[busy,setBusy]=useState(true),[error,warn]=useState("")
 useEffect(()=>{
   void Notifications.getAllScheduledNotificationsAsync().then(items=>setEnabled(items.some(n=>n.identifier===id)))
     .catch(()=>warn("Couldn’t check your reminders.")).finally(()=>setBusy(false))
 },[])
 async function toggle(){
   setBusy(true);warn("")
   try{
     if(enabled)await Notifications.cancelScheduledNotificationAsync(id)
     else{
       if(Platform.OS==="android")await Notifications.setNotificationChannelAsync(id,{name:"Study streak",importance:Notifications.AndroidImportance.DEFAULT})
       let p=await Notifications.getPermissionsAsync()
       if(!p.granted&&p.canAskAgain)p=await Notifications.requestPermissionsAsync()
       if(!p.granted){warn("Allow notifications in your device settings first.");return}
       await Notifications.scheduleNotificationAsync({identifier:id,content:{title:"Study time",body:"Keep your streak going with a chapter or a CBT."},
         trigger:{type:Notifications.SchedulableTriggerInputTypes.DAILY,hour:19,minute:0,channelId:id}})
     }
     setEnabled(!enabled)
   }catch{warn("Couldn’t change your reminder. Try again.")}
   finally{setBusy(false)}
 }
 return <>
   <Button icon={enabled?"bell-off-outline":"bell-outline"} disabled={busy} label={enabled?"Turn off 7 pm device reminder":"Remind me daily at 7 pm on this device"} onPress={()=>void toggle()}/>
   {!!error&&<Text style={{color:colors.warning}}>{error}</Text>}
 </>
}
