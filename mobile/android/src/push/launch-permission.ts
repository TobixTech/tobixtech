export const launchPermissionKey = "push:android:launch-permission:v1"

type Permission = { granted: boolean; canAskAgain: boolean; status: string }
type LaunchPermissionIO = {
  read: () => Promise<string | null>
  write: (state: "asked" | "accepted") => Promise<void>
  prepareChannel: () => Promise<unknown>
  getPermission: () => Promise<Permission>
  requestPermission: () => Promise<Permission>
  isActive: () => boolean
}

/** Enter only after a person taps Enable or Not now in the app-owned introduction. */
export async function chooseLaunchNotifications(io:LaunchPermissionIO, enable:boolean):Promise<boolean> {
  if(await io.read())return false
  // Record the explicit choice even when Android denies or the system dialog is closed.
  await io.write("asked")
  if(!enable || !io.isActive())return false
  let permission=await io.getPermission()
  if(!io.isActive() || (!permission.granted&&!permission.canAskAgain))return false
  await io.prepareChannel()
  if(!io.isActive())return false
  if(!permission.granted)permission=await io.requestPermission()
  if(!permission.granted)return false
  await io.write("accepted")
  return true
}
