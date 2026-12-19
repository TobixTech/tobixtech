import { Platform } from "react-native"
import { AndroidHaptics, performAndroidHapticsAsync, selectionAsync } from "expo-haptics"

export function studyTap(){
  if(Platform.OS==="android")void performAndroidHapticsAsync(AndroidHaptics.Segment_Frequent_Tick).catch(()=>{})
  else if(Platform.OS==="ios")void selectionAsync().catch(()=>{})
}
