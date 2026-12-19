import { useFocusEffect } from "expo-router"
import { useSQLiteContext } from "expo-sqlite"
import { useCallback, useRef, useState } from "react"
import { AppState, ScrollView, StyleSheet, Switch, Text, View } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import { loadDailyWord } from "../src/daily-word/load"
import { parsePreference, preferenceKey, type DailyEntry, type DailyPreference } from "../src/daily-word/model"
import { DailyWordReading } from "../src/daily-word/reading"
import { dailyRemindersSupported, setWordReminders, wordReminderStatus } from "../src/daily-word/reminders"
import { readValue, writeValue } from "../src/local"
import { colors, surface } from "../src/theme"
import { Brand, Button } from "../src/ui"

export default function WordOfTheDay() {
  const db = useSQLiteContext()
  const [entry, setEntry] = useState<DailyEntry | null>(null)
  const [prefs, setPrefs] = useState<DailyPreference | null>(null)
  const [reminders, setReminders] = useState<Awaited<ReturnType<typeof wordReminderStatus>> | null>(null)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState("")
  const flight = useRef(false)

  useFocusEffect(useCallback(() => {
    const controller = new AbortController()
    async function refresh() {
      const [dailyEntry, preference, reminder] = await Promise.allSettled([
        loadDailyWord(controller.signal), readValue(db, preferenceKey), wordReminderStatus(),
      ])
      if (controller.signal.aborted) return
      if (dailyEntry.status === "fulfilled") setEntry(dailyEntry.value)
      if (preference.status === "fulfilled") setPrefs(parsePreference(preference.value))
      if (reminder.status === "fulfilled") setReminders(reminder.value)
    }
    void refresh()
    const subscription = AppState.addEventListener("change", state => { if (state === "active" && !flight.current) void refresh() })
    return () => { controller.abort(); subscription.remove() }
  }, [db]))

  async function togglePopup(popup: boolean) {
    if (!prefs || flight.current) return
    flight.current = true
    setBusy(true); setStatus("")
    try {
      const next = { ...prefs, popup }
      await writeValue(db, preferenceKey, JSON.stringify(next))
      setPrefs(next)
    } catch { setStatus("Couldn’t save the popup setting. Try again.") }
    finally { flight.current = false; setBusy(false) }
  }

  async function toggleReminders() {
    if (flight.current) return
    flight.current = true
    setBusy(true); setStatus("")
    try {
      const next = !reminders?.scheduled
      await setWordReminders(next)
      setReminders(await wordReminderStatus())
      setStatus(next ? "Tuesday and Friday reminders scheduled." : "Reminders turned off.")
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Couldn’t update reminders.")
      setReminders(await wordReminderStatus().catch(() => null))
    } finally { flight.current = false; setBusy(false) }
  }

  return <SafeAreaView style={s.safe}>
    <View style={s.header}><Brand back title="Word of the Day"/></View>
    <ScrollView contentContainerStyle={s.page}>
      <View style={s.card}>
        {entry?.word ? <DailyWordReading word={entry.word}/>
          : <Text accessibilityLiveRegion="polite" style={s.copy}>{entry ? "There’s no reading for today." : "Loading today’s reading…"}</Text>}
      </View>
      <View style={s.card}>
        <View style={s.row}>
          <Text style={s.label}>Daily popup on Home</Text>
          <Switch accessibilityLabel="Daily popup on Home" value={prefs?.popup ?? false} disabled={busy || !prefs}
            onValueChange={value => void togglePopup(value)} trackColor={{ true: colors.cyanDim, false: colors.line }} thumbColor={colors.cyan}/>
        </View>
        <Text style={s.copy}>You can always open today’s reading from Settings.</Text>
      </View>
      {dailyRemindersSupported && <View style={s.card}>
        <Text accessibilityRole="header" style={s.label}>Word of the Day reminders</Text>
        <Text style={s.copy}>Tuesdays and Fridays at 8 a.m. on this phone.</Text>
        {!!reminders?.scheduled && !reminders.enabled && <Text style={s.copy}>Your phone has paused or blocked these reminders.</Text>}
        <Button label={reminders?.scheduled ? "Turn off reminders" : "Enable reminders"} disabled={busy} onPress={() => void toggleReminders()}/>
      </View>}
      {!!status && <Text accessibilityLiveRegion="polite" style={s.copy}>{status}</Text>}
    </ScrollView>
  </SafeAreaView>
}

const s = StyleSheet.create({
  safe:{flex:1,backgroundColor:colors.bg},
  header:{paddingHorizontal:18,paddingVertical:10},
  page:{width:"100%",maxWidth:600,alignSelf:"center",padding:18,paddingBottom:32,gap:13},
  card:{...surface.card,padding:16,gap:9},
  row:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",gap:10},
  label:{fontSize:16,color:colors.ink,fontWeight:"800",flexShrink:1},
  copy:{color:colors.muted,fontSize:14,lineHeight:21},
})
