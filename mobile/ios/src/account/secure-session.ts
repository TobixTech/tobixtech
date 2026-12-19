import * as SecureStore from "expo-secure-store"
import { Platform } from "react-native"
import type { SessionVault } from "../official/gateway"

export function schoolSessionVault():SessionVault|null {
  if(Platform.OS!=="android"&&Platform.OS!=="ios")return null
  const key="unibix.official.fuoye.session.v1"
  const options={keychainAccessible:SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY}
  return {read:()=>SecureStore.getItemAsync(key,options),write:v=>SecureStore.setItemAsync(key,v,options),clear:()=>SecureStore.deleteItemAsync(key,options)}
}
