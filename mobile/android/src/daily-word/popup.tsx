import { useSQLiteContext } from "expo-sqlite"
import { useEffect, useRef, useState } from "react"
import { AppState, Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native"
import { colors } from "../theme"
import { Button, Icon } from "../ui"
import { readValue, writeValue } from "../local"
import { loadDailyWord } from "./load"
import { lagosDay, parsePreference, preferenceKey, shouldShowDailyWord, type DailyEntry } from "./model"
import { DailyWordReading } from "./reading"

export function DailyWordPopup({ active }: { active: boolean }) {
  const db = useSQLiteContext()
  const [entry, setEntry] = useState<DailyEntry | null>(null)
  const [optOut, setOptOut] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const seen = useRef<string | null>(null)
  const presented = useRef<string | null>(null)
  const closing = useRef(false)
  useEffect(() => {
    if (!active) return
    const controller = new AbortController()
    let checking = false
    async function check() {
      if (checking || controller.signal.aborted || AppState.currentState === "background" || seen.current === lagosDay()) return
      checking = true
      try {
        const preferences = parsePreference(await readValue(db, preferenceKey))
        if (!preferences.popup || preferences.seenDay === lagosDay()) {
          if (!controller.signal.aborted) setEntry(null)
          return
        }
        if (presented.current === lagosDay()) return
        const data = await loadDailyWord(controller.signal)
        if (data && !controller.signal.aborted && shouldShowDailyWord(preferences, data)) {
          presented.current = data.day
          setOptOut(false)
          setError("")
          setEntry(data)
        }
      } catch {
        // A failed read must not override a saved opt-out or interrupt Home.
      } finally { checking = false }
    }
    void check()
    const subscription = AppState.addEventListener("change", state => { if (state === "active") void check() })
    const clock = setInterval(() => void check(), 60_000)
    return () => { controller.abort(); subscription.remove(); clearInterval(clock) }
  }, [active, db])

  async function dismiss() {
    if (!entry || closing.current) return
    closing.current = true
    setBusy(true)
    setError("")
    try {
      await writeValue(db, preferenceKey, JSON.stringify({ popup: !optOut, seenDay: entry.day }))
      seen.current = entry.day
      setEntry(null)
    } catch {
      if (optOut) setError("Couldn’t save your popup preference. Try again or uncheck the option to dismiss for now.")
      else {
        seen.current = entry.day
        setEntry(null)
      }
    } finally {
      closing.current = false
      setBusy(false)
    }
  }

  if (!active || !entry?.word) return null
  return <Modal visible transparent animationType="fade" onRequestClose={() => void dismiss()}>
    <View style={s.overlay}>
      <View accessibilityViewIsModal style={s.sheet}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
          <View style={s.heading}><Icon name="weather-sunny" size={20} color={colors.cyan}/>
            <Text accessibilityRole="header" style={s.headingText}>Word of the Day</Text>
          </View>
          <DailyWordReading word={entry.word}/>
          <Pressable onPress={() => setOptOut(value => !value)} disabled={busy}
            accessibilityRole="checkbox" accessibilityState={{ checked: optOut, disabled: busy }} style={s.check}>
            <Icon name={optOut ? "checkbox-marked" : "checkbox-blank-outline"} size={23} color={colors.cyan}/>
            <Text style={s.checkText}>Don’t show this again</Text>
          </Pressable>
          {!!error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
          <View style={s.actions}>
            <Button label="Dismiss" disabled={busy} onPress={() => void dismiss()} style={s.action}/>
            <Button label="Thank you" solid disabled={busy} onPress={() => void dismiss()} style={s.action}/>
          </View>
        </ScrollView>
      </View>
    </View>
  </Modal>
}

const s = StyleSheet.create({
  overlay:{flex:1,justifyContent:"center",padding:20,backgroundColor:"rgba(4,9,13,.74)"},
  sheet:{maxHeight:"88%",width:"100%",maxWidth:460,alignSelf:"center",backgroundColor:colors.panel,borderRadius:26,borderWidth:1,borderColor:colors.line},
  content:{padding:20,gap:17},
  heading:{flexDirection:"row",alignItems:"center",gap:8},
  headingText:{fontSize:15,fontWeight:"800",color:colors.ink},
  check:{flexDirection:"row",gap:8,minHeight:44,alignItems:"center"},
  checkText:{color:colors.ink,fontSize:15,flexShrink:1},
  actions:{flexDirection:"row",flexWrap:"wrap",gap:8},
  action:{flexGrow:1,minWidth:110},
  error:{color:colors.warning},
})
