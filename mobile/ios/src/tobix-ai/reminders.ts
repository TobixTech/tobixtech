import { NativeModules, Platform } from "react-native"
import * as Notifications from "expo-notifications"
import { readingReminderDateIsValid } from "./reminders-model"
export { formatReadingReminder, parseReadingReminder } from "./reminders-model"
export type { ReadingReminderIntent } from "./reminders-model"

export type ReadingReminderResult =
  | { kind: "scheduled"; id: string }
  | { kind: "permission-denied" }
  | { kind: "unavailable" }
  | { kind: "expired" }

const channelId = "unibix-study-reminders"
const reminderKind = "unibix-study-reminder"
const android = Platform.OS === "android"
export const studyRemindersSupported = android || Platform.OS === "ios"

export type ScheduledStudyReminder = { id: string; at: Date }
export type ScheduledStudyReminders = { kind: "ready"; items: ScheduledStudyReminder[] } | { kind: "unavailable" }

function scheduledStudyReminder(request: Notifications.NotificationRequest): ScheduledStudyReminder | null {
  const trigger = request.trigger
  const data = request.content.data
  if (data?.kind !== reminderKind || !trigger || !request.identifier) return null
  const timestamp = android
    ? ("type" in trigger && trigger.type === "date" && "channelId" in trigger && trigger.channelId === channelId
      && "value" in trigger ? trigger.value : null)
    : data.at
  if (typeof timestamp !== "number") return null
  const at = new Date(timestamp)
  return Number.isFinite(at.getTime()) ? { id: request.identifier, at } : null
}

const nativeSchedules: {
  scheduleStudyReminder?:(at:number)=>Promise<unknown>
  listStudySchedules?:()=>Promise<unknown>
  cancelStudySchedule?:(id:string)=>Promise<boolean>
}|undefined = NativeModules?.UnibixStudySchedules

function studyRows(value:unknown): ScheduledStudyReminder[] {
  if (!Array.isArray(value)) throw new Error("Invalid Android schedule list")
  return value.flatMap(row=>{
    if(!row||typeof row.id!=="string"||!row.id||row.id.length>128||
        typeof row.at!=="number"||!Number.isFinite(row.at))return []
    const at=new Date(row.at)
    return Number.isFinite(at.getTime())?[{id:row.id,at}]:[]
  })
}

function readNotificationQueue() {
  let timer:ReturnType<typeof setTimeout> | undefined
  const deadline=new Promise<never>((_,reject)=>{
    timer=setTimeout(()=>reject(new Error("Reminder list timed out")),3000)
  })
  return Promise.race([Notifications.getAllScheduledNotificationsAsync(),deadline])
    .finally(()=>{ if(timer)clearTimeout(timer) })
}

/** A device-only view of the generic study reminders still pending. */
export async function listReadingReminders(): Promise<ScheduledStudyReminders> {
  if (!studyRemindersSupported) return { kind: "unavailable" }
  try {
    const items = nativeSchedules?.listStudySchedules
      ? studyRows(await nativeSchedules.listStudySchedules())
      : (await readNotificationQueue()).flatMap(request=>{
          const item=scheduledStudyReminder(request)
          return item?[item]:[]
        })
    return { kind: "ready", items: items.sort((a, b) => a.at.getTime() - b.at.getTime() || a.id.localeCompare(b.id)) }
  } catch {
    return { kind: "unavailable" }
  }
}

/** Never cancel anything outside UniBix's local study-reminder channel. */
export async function cancelReadingReminder(id: string): Promise<"canceled" | "not-found" | "unavailable"> {
  if (!studyRemindersSupported) return "unavailable"
  if (nativeSchedules?.cancelStudySchedule) {
    try {return await nativeSchedules.cancelStudySchedule(id)?"canceled":"not-found"}
    catch{return "unavailable"}
  }
  const scheduled = await listReadingReminders()
  if (scheduled.kind === "unavailable") return "unavailable"
  if (!scheduled.items.some(item => item.id === id)) return "not-found"
  try {
    await Notifications.cancelScheduledNotificationAsync(id)
    return "canceled"
  } catch {
    return "unavailable"
  }
}

/** Call only after the student confirms the displayed local date/time. */
export async function scheduleReadingReminder(at: Date): Promise<ReadingReminderResult> {
  if (!studyRemindersSupported) return { kind: "unavailable" }
  if (!readingReminderDateIsValid(at)) return { kind: "expired" }
  if (nativeSchedules?.scheduleStudyReminder) {
    try {
      const schedule = async (): Promise<ReadingReminderResult> => {
        const result = await nativeSchedules.scheduleStudyReminder!(at.getTime())
        if (!result || typeof result !== "object" || !("kind" in result)) return {kind:"unavailable"}
        if (result.kind === "scheduled" && "id" in result && typeof result.id === "string" && result.id.length > 0 && result.id.length < 129) return {kind:"scheduled",id:result.id}
        return result.kind === "permission-denied" || result.kind === "expired" ? {kind:result.kind} : {kind:"unavailable"}
      }
      const result = await schedule()
      if(result.kind !== "permission-denied") return result
      const permission = await Notifications.getPermissionsAsync()
      if (!permission.granted && permission.canAskAgain && (await Notifications.requestPermissionsAsync()).granted) return schedule()
      return result
    } catch { return {kind:"unavailable"} }
  }
  // Separate channel: no Campus push opt-in, device registration, or shared channel mutation.
  try {
    if (android) await Notifications.setNotificationChannelAsync(channelId, {
      name: "Study reminders",
      importance: Notifications.AndroidImportance.DEFAULT,
    })
    let permission = await Notifications.getPermissionsAsync()
    if (!permission.granted && permission.canAskAgain) permission = await Notifications.requestPermissionsAsync()
    const channel = android ? await Notifications.getNotificationChannelAsync(channelId) : null
    if (!permission.granted || channel?.importance === Notifications.AndroidImportance.NONE) return { kind: "permission-denied" }
    if (!readingReminderDateIsValid(at)) return { kind: "expired" }
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: "UniBix study reminder",
        body: "It’s time for your planned study session.",
        data: { kind: reminderKind, at: at.getTime() },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        ...(android ? { channelId } : {}),
        date: at,
        delivery: "bestEffort",
      },
    })
    return typeof id === "string" && id.length ? { kind: "scheduled", id } : { kind: "unavailable" }
  } catch {
    return { kind: "unavailable" }
  }
}

/** A replacement is explicit; leave the old schedule alone if the new one cannot be set. */
export async function replaceReadingReminder(id:string, at:Date):Promise<ReadingReminderResult | {kind:"rollback-uncertain"}> {
  const pending=await listReadingReminders()
  if(pending.kind!=="ready" || !pending.items.some(item=>item.id===id)) return {kind:"unavailable"}
  const replacement=await scheduleReadingReminder(at)
  if(replacement.kind!=="scheduled") return replacement
  const cancel=await cancelReadingReminder(id)
  if(cancel==="canceled" || cancel==="not-found") return replacement
  try {
    if(nativeSchedules?.cancelStudySchedule) {
      if(!await nativeSchedules.cancelStudySchedule(replacement.id))return {kind:"rollback-uncertain"}
    } else await Notifications.cancelScheduledNotificationAsync(replacement.id)
    return {kind:"unavailable"}
  } catch {
    return {kind:"rollback-uncertain"}
  }
}
