import * as Notifications from "expo-notifications"
import { Platform } from "react-native"
import { reminderRoute, reminderSchedule } from "./model"

const channel = "unibix-word-of-the-day"
const ids = reminderSchedule.map(({ name }) => channel + "-" + name)
export const dailyRemindersSupported = Platform.OS === "android"

export async function wordReminderStatus() {
  if (!dailyRemindersSupported) return { enabled: false, scheduled: false }
  const [all, permissions, settings] = await Promise.all([
    Notifications.getAllScheduledNotificationsAsync(),
    Notifications.getPermissionsAsync(),
    Notifications.getNotificationChannelAsync(channel),
  ])
  const scheduled = ids.filter(id => all.some(item => item.identifier === id)).length
  return {
    enabled: scheduled === ids.length && permissions.granted && settings?.importance !== Notifications.AndroidImportance.NONE,
    scheduled: scheduled > 0,
  }
}

export async function setWordReminders(enabled: boolean) {
  if (!dailyRemindersSupported) return
  const cancel = async () => { await Promise.all(ids.map(id => Notifications.cancelScheduledNotificationAsync(id))) }
  if (!enabled) {
    await cancel()
    return
  }
  await Notifications.setNotificationChannelAsync(channel, {
    name: "Word of the Day", importance: Notifications.AndroidImportance.DEFAULT,
  })
  let permission = await Notifications.getPermissionsAsync()
  if (!permission.granted && permission.canAskAgain) permission = await Notifications.requestPermissionsAsync()
  const settings = await Notifications.getNotificationChannelAsync(channel)
  if (!permission.granted || settings?.importance === Notifications.AndroidImportance.NONE)
    throw new Error("Allow Word of the Day notifications in Android settings first.")

  await cancel()
  try {
    for (const [index, { weekday, hour, minute }] of reminderSchedule.entries()) {
      await Notifications.scheduleNotificationAsync({
        identifier: ids[index],
        content: { title: "Word of the Day", body: "Take a moment for today’s reading in UniBix.", data: { route: reminderRoute } },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, channelId: channel, weekday, hour, minute },
      })
    }
  } catch {
    await cancel().catch(() => {})
    throw new Error("Couldn’t schedule both reminders. Try again.")
  }
}
