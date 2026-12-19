import { useStudyActivity } from "../study-progress/activity"
import { useSQLiteContext } from "expo-sqlite"
import { useEffect, useMemo, useRef, useState, type ComponentRef } from "react"
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native"
import { ScreenHeading } from "../campus/dashboard"
import { colors } from "../theme"
import { Button, Icon } from "../ui"
import { UnibixLoader } from "../unibix-loader"
import { MAX_PACKS, cleanPracticeSearch, normalizePracticeAccount, parsePracticeCataloguePage, parsePracticePack, practiceFeedback, practiceScore,
  type OfflineCbtRequest, type PracticeCard, type PracticeCataloguePage, type PracticeChange, type SavedPractice } from "./model"
import { openOfflineCbtStorage } from "./store"
export type { OfflineCbtRequest } from "./model"

type Props = { accountKey: string; request?: OfflineCbtRequest; offlineOnly?: boolean; initialPackId?:string; onBack?: () => void }
type ScreenMode = "downloads" | "catalogue" | "attempt" | "score" | "review"
type SavedId = { id: string; version: number }

export function OfflineCbtScreen(props: Props) {
  const identity = normalizePracticeAccount(props.accountKey)
  if (!identity) return <View style={s.errorPanel}>
    <Text style={s.copy}>Sign in to your campus account before using offline practice.</Text>
    {!!props.onBack && <Button label="Go back" onPress={props.onBack}/>}
  </View>
  return <OfflineCbtWorkspace key={identity} {...props} accountKey={identity}/>
}

import {readValue,writeValue} from "../local"
type PracticeLog={date:number;name:string;correct:number;total:number}
function OfflineCbtWorkspace({ accountKey, request, offlineOnly = false, initialPackId, onBack }: Props) {
  const db = useSQLiteContext()
  const activity=useStudyActivity()
  const logKey="practice-log:"+accountKey
  const [history,update]=useState<PracticeLog[]>([])
  useEffect(()=>{void readValue(db,logKey).then(raw=>{if(raw)update(JSON.parse(raw))}).catch(()=>{})},[db,logKey])
  const store = useMemo(() => openOfflineCbtStorage(db, accountKey), [accountKey, db])
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null)
  const alive = useRef(false)
  const flight = useRef<AbortController | null>(null)
  const writing = useRef(false)
  const [mode, setMode] = useState<ScreenMode>("downloads")
  const [ready, setReady] = useState(false)
  const [saved, setSaved] = useState<SavedPractice[]>([])
  const [catalogue, setCatalogue] = useState<PracticeCataloguePage | null>(null)
  const [search, setSearch] = useState("")
  const [appliedSearch, setAppliedSearch] = useState("")
  const [cursors, setCursors] = useState<Array<string | undefined>>([undefined])
  const lastCatalogueRequest = useRef<{ search: string; trail: Array<string | undefined> }>({ search: "", trail: [undefined] })
  const [catalogueFailed, setCatalogueFailed] = useState(false)
  const [active, setActive] = useState<SavedId | null>(null)
  const [review, setReview] = useState(0)
  const [network, setNetwork] = useState<"list" | string | null>(null)
  const [localBusy, setLocalBusy] = useState(false)
  const [status, setStatus] = useState("")
  const online = !offlineOnly && request ? request : undefined

  useEffect(() => {
    alive.current = true
    void store.read().then(items => { if (alive.current) setSaved(items) }, () => {
      if (alive.current) setStatus("Can’t open the downloads saved on this phone.")
    }).finally(() => { if (alive.current) setReady(true) })
    return () => { alive.current = false; flight.current?.abort() }
  }, [store])

  const initialHandled=useRef(false)
  useEffect(()=>{
    if(!ready||!initialPackId||initialHandled.current)return
    initialHandled.current=true
    const entry=saved.find(row=>row.pack.id===initialPackId&&!row.progress.finished)
    if(entry){setActive({id:entry.pack.id,version:entry.pack.version});setMode("attempt")}
  },[initialPackId,ready,saved])

  const [versions,check]=useState<Record<string,number>>({})
  const packIds=saved.map(p=>p.pack.id).join(",")
  useEffect(()=>{
    if(!online||!packIds||mode!=="downloads")return
    const c=new AbortController()
    void online("offline-cbt-versions",{ids:packIds.split(",")},c.signal).then(result=>{
      if(c.signal.aborted||!Array.isArray(result))return
      check(Object.fromEntries(result.filter(x=>typeof x?.id==="string"&&Number.isInteger(x.version)).map(x=>[x.id,x.version])))
    }).catch(()=>{})
    return()=>c.abort()
  },[online,packIds,mode])
  const current = saved.find(entry => entry.pack.id === active?.id && entry.pack.version === active?.version)
  const question = current?.pack.questions[current?.progress.cursor ?? 0]
  const jumping = () => scroller.current?.scrollTo({ y: 0, animated: false })
  const setScreen = (next: ScreenMode) => { setMode(next); setStatus(""); jumping() }

  function back() {
    if (mode === "review") { setScreen("score"); return }
    if (mode !== "downloads") {
      flight.current?.abort(); setScreen("downloads"); setActive(null); return
    }
    onBack?.()
  }

  async function refreshCatalogue(query = "", trail: Array<string | undefined> = [undefined]) {
    if (!online || flight.current) return
    const controller = new AbortController()
    const after = trail[trail.length - 1]
    lastCatalogueRequest.current = { search: query, trail }
    flight.current = controller; setScreen("catalogue"); setNetwork("list"); setCatalogueFailed(false)
    try {
      const raw = await online("offline-cbt-list", { p_max:100,p_page: 1, p_search: query, ...(after ? { p_after: after } : {}) }, controller.signal)
      const page = parsePracticeCataloguePage(raw, after, query)
      if (!page || (!!page.nextCursor && trail.includes(page.nextCursor))) throw new Error("Invalid practice catalogue")
      if (alive.current && !controller.signal.aborted) {
        setCatalogue(page); setAppliedSearch(query); setCursors(trail)
      }
    } catch {
      if (alive.current && !controller.signal.aborted) {
        setCatalogueFailed(true)
        setStatus("Couldn’t connect to the practice library. Your downloads still work offline.")
      }
    } finally {
      if (flight.current === controller) { flight.current = null; if (alive.current) setNetwork(null) }
    }
  }

  async function download(card: PracticeCard) {
    if (!online || flight.current) return
    const controller = new AbortController()
    flight.current = controller; setNetwork(card.id); setStatus("")
    try {
      const raw = await online("offline-cbt-download", { p_max:100,p_id: card.id, p_version: card.version }, controller.signal)
      const pack = parsePracticePack(raw)
      if (!pack || pack.id !== card.id || pack.version !== card.version || pack.questionCount !== card.questionCount) {
        throw new Error("Practice pack changed")
      }
      if (controller.signal.aborted || !alive.current) return
      const updated = await store.acceptDownload(pack)
      if (controller.signal.aborted || !alive.current) return
      setSaved(updated)
      if (alive.current && !controller.signal.aborted) setStatus("Downloaded. You can now practise without internet.")
    } catch (error) {
      if (!alive.current || controller.signal.aborted) return
      const detail = error instanceof Error ? error.message : ""
      setStatus(detail === "Finish or restart the saved practice before updating it" || detail === "Offline practice storage is full" ? detail + "." :
        detail === "Practice pack changed" || detail === "Conflicting practice pack version" ?
          "This pack changed. Refresh the library before downloading." : "Couldn’t save this pack. Check your connection and try again.")
    } finally {
      if (flight.current === controller) { flight.current = null; if (alive.current) setNetwork(null) }
    }
  }

  async function saveChange(change: PracticeChange, after?: () => void) {
    if (writing.current || !current) return
    writing.current = true; setLocalBusy(true)
    try {
      const records = await store.update(current.pack.id, current.pack.version, change)
      if(change.type==="finish"&&Object.keys(current.progress.answers).length){
        void activity?.record("offline:"+current.pack.id+":"+current.pack.version)
        const {correct,total}=practiceScore(current)
        const next=[{date:Date.now(),name:current.pack.code,correct,total},...history].slice(0,50)
        update(next)
        void writeValue(db,logKey,JSON.stringify(next)).catch(()=>{if(alive.current)setStatus("Practice saved. Couldn’t update history.")})
      }
      if (alive.current) { setSaved(records); setStatus(""); after?.() }
    } catch {
      if (alive.current) setStatus("Couldn’t save your practice on this phone. Please try again.")
    } finally {
      writing.current = false; if (alive.current) setLocalBusy(false)
    }
  }

  function open(entry: SavedPractice) {
    setActive({ id: entry.pack.id, version: entry.pack.version }); setReview(0)
    setScreen(entry.progress.finished ? "score" : "attempt")
  }

  function remove(entry: SavedPractice) {
    Alert.alert("Remove practice pack?", "This removes its questions and practice progress from this phone.", [
      { text: "Cancel", style: "cancel" },
      { text: "Remove", style: "destructive", onPress: () => {
        if (writing.current) return
        writing.current = true; setLocalBusy(true)
        void store.remove(entry.pack.id).then(records => {
          if (alive.current) { setSaved(records); setStatus("Removed from downloads.") }
        }, () => { if (alive.current) setStatus("Couldn’t remove this download.") }).finally(() => {
          writing.current = false; if (alive.current) setLocalBusy(false)
        })
      } },
    ])
  }

  const score = current ? practiceScore(current) : null
  const feedback = current && question ? practiceFeedback(current, question.id) : null
  const reviewQuestion = current?.pack.questions[review]
  const scored = current?.progress.finished === true
  const title = current?.pack.title ?? (mode === "catalogue" ? "Practice library" : "Offline CBT")
  const label = mode === "review" ? "Back to score" : mode === "downloads" ? "Go back" : "Back to downloads"
  return <ScrollView ref={scroller} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
    {(mode !== "downloads" || onBack) && <Button label={label} icon="arrow-left" onPress={back} style={s.back}/>}
    <ScreenHeading overline="TOBIXFUOYE · CBT" title={title} icon="clipboard-text-outline"/>
    <View style={s.badge}><Icon name="wifi-off" size={18} color={colors.cyan}/><Text style={s.badgeText}>OFFLINE PRACTICE · NOT AN OFFICIAL SCORE</Text></View>
    {!ready && <UnibixLoader compact label="Opening CBT downloads…"/>}
    {ready && mode === "downloads" && <>
      <Text style={s.copy}>Download a practice pack while online, then answer questions and review your work without internet.</Text>
      <Text style={s.help}>{saved.length} of {MAX_PACKS} packs saved on this phone</Text>
      {saved.length === 0 && <Text style={s.copy}>No practice packs downloaded yet.</Text>}
      {saved.map(entry => <View key={entry.pack.id} style={s.card}>
        <Text style={s.cardTitle}>{entry.pack.title}</Text>
        <Text style={s.help}>{entry.pack.code} · {entry.pack.questionCount} questions</Text>
        {versions[entry.pack.id]>entry.pack.version&&<Button label="New version available · Review update" onPress={()=>{setSearch(entry.pack.code);void refreshCatalogue(entry.pack.code)}}/>}
        <Button label={entry.progress.finished ? "See practice score" : Object.keys(entry.progress.answers).length ? "Resume practice" : "Start practice"}
          onPress={() => open(entry)} icon="play-outline" disabled={localBusy}/>
        <Button label="Remove download" onPress={() => remove(entry)} icon="delete-outline" disabled={localBusy}/>
      </View>)}
      {!!history.length&&<View style={s.card}><Text style={s.cardTitle}>Recent offline practice</Text>
        {history.slice(0,8).map(h=><Text key={h.date} style={s.help}>{h.name} · {h.correct}/{h.total} · {new Date(h.date).toLocaleDateString()}</Text>)}</View>}
      {online && <Button label="Find packs online" icon="cloud-download-outline" onPress={() => { setSearch(""); void refreshCatalogue() }} solid/>}
    </>}
    {mode === "catalogue" && <>
      <Text style={s.copy}>These separate packs are for untimed practice. Official timed exams remain online.</Text>
      <TextInput accessibilityLabel="Search offline practice packs" placeholder="Course code or title"
        placeholderTextColor={colors.muted} value={search} onChangeText={value => setSearch(cleanPracticeSearch(value))}
        maxLength={60} autoCorrect={false} returnKeyType="search" editable={!network} style={s.search}
        onSubmitEditing={() => void refreshCatalogue(search.trim())}/>
      <Button label="Search practice packs" icon="magnify" disabled={!!network} onPress={() => void refreshCatalogue(search.trim())}/>
      {network === "list" && <UnibixLoader compact label="Finding practice packs…"/>}
      {catalogue?.legacy && <Text style={s.help}>Search is limited to the packs currently shown by the library.</Text>}
      {catalogue && catalogue.rows.length === 0 && !network && <Text style={s.copy}>{appliedSearch ? "No published packs match this search. Some CBT courses only have online practice so far." : "No downloadable packs on this page."}</Text>}
      {network !== "list" && catalogue?.rows.map(card => {
        const downloaded = saved.find(entry => entry.pack.id === card.id)
        return <View key={card.id} style={s.card}>
          <Text style={s.cardTitle}>{card.title}</Text>
          <Text style={s.help}>{card.code} · {card.questionCount} questions</Text>
          {!!card.summary && <Text style={s.copy}>{card.summary}</Text>}
          {downloaded && downloaded.pack.version >= card.version
            ? <Button label="Open downloaded pack" icon="clipboard-outline" onPress={() => open(downloaded)}/>
            : <Button label={network === card.id ? "Downloading…" : downloaded ? "Update download" : "Download for offline practice"}
                icon="download-outline" disabled={!!network} onPress={() => {
                  if (downloaded?.progress.finished) Alert.alert("Update practice pack?", "The new version replaces your saved practice score for this pack.", [
                    { text: "Cancel", style: "cancel" }, { text: "Update", onPress: () => void download(card) },
                  ])
                  else void download(card)
                }} solid/>}
        </View>
      })}
      {network !== "list" && catalogue && !catalogue.legacy && (cursors.length > 1 || !!catalogue.nextCursor) && <>
        <Text style={s.help}>Page {cursors.length}</Text>
        <View style={s.buttons}>
          <Button label="Previous page" style={s.button} disabled={!!network || cursors.length === 1}
            onPress={() => void refreshCatalogue(appliedSearch, cursors.slice(0,-1))}/>
          <Button label="Next page" style={s.button} disabled={!!network || !catalogue.nextCursor}
            onPress={() => { if (catalogue.nextCursor) void refreshCatalogue(appliedSearch, [...cursors,catalogue.nextCursor]) }}/>
        </View>
      </>}
      {!network && <Button label={catalogueFailed ? "Retry loading packs" : "Refresh this page"} icon="refresh"
        onPress={() => { const last = lastCatalogueRequest.current; void refreshCatalogue(last.search,last.trail) }}/>}
    </>}
    {mode === "attempt" && current && question && !scored && score && <View style={s.card}>
      <Text style={s.help}>Question {current.progress.cursor + 1} of {current.pack.questionCount} · {score.answered} answered</Text>
      <Text style={s.question}>{question.prompt}</Text>
      {!feedback && <Text style={s.help}>Tap an answer to check it. Your first choice counts.</Text>}
      {question.choices.map((choice, i) => {
        const selected = current.progress.answers[question.id] === i
        const correct = feedback?.correct === i
        const disabled = localBusy || feedback !== null
        return <Pressable key={i} disabled={disabled} accessibilityRole="radio" accessibilityState={{ checked: selected, disabled }}
          onPress={() => void saveChange({ type: "select", questionId: question.id, choice: i })}
          style={[s.option, (selected || correct) && s.selected]}>
          <Text style={s.letter}>{"ABCD"[i]}</Text>
          <View style={s.reviewOption}><Text style={s.optionText}>{choice}</Text>
            {correct && <Text style={s.help}>{selected ? "Correct · your answer" : "Correct answer"}</Text>}
            {selected && !correct && <Text style={s.help}>Your answer</Text>}
          </View>
        </Pressable>
      })}
      {feedback && <View style={s.feedback}>
        <Text accessibilityLiveRegion="polite" style={s.cardTitle}>
          {feedback.selected === feedback.correct ? "Correct" : "Not quite"}
        </Text>
        <Text style={s.copy}>{feedback.explanation}</Text>
      </View>}
      <View style={s.buttons}>
        <Button label="Previous" disabled={localBusy || current.progress.cursor === 0} style={s.button}
          onPress={() => void saveChange({ type: "move", cursor: current.progress.cursor - 1 }, jumping)}/>
        <Button label="Next" disabled={localBusy || current.progress.cursor >= current.pack.questionCount - 1} style={s.button}
          onPress={() => void saveChange({ type: "move", cursor: current.progress.cursor + 1 }, jumping)}/>
      </View>
      <Button label="Finish practice" disabled={localBusy || score.answered === 0} solid onPress={() => {
        const finish = () => void saveChange({ type: "finish" }, () => setScreen("score"))
        if (score.answered === score.total) finish()
        else Alert.alert("Finish practice?", `${score.total - score.answered} unanswered questions will count as incorrect.`,
          [{ text: "Keep practising", style: "cancel" }, { text: "Finish", onPress: finish }])
      }}/>
      {score.answered > 0 && <Button label="Reset answers" disabled={localBusy} onPress={() => Alert.alert(
        "Reset this practice?", "The answers you saved for this pack will be cleared.", [
          { text: "Cancel", style: "cancel" },
          { text: "Reset answers", style: "destructive", onPress: () => void saveChange({ type: "restart" }, jumping) },
        ])}/>}
    </View>}
    {mode === "score" && current && scored && score && <View style={s.card}>
      <Text accessibilityRole="header" style={s.score}>{score.percent}%</Text>
      <Text style={s.cardTitle}>{score.correct} of {score.total} correct</Text>
      <Text style={s.copy}>Answered {score.answered} questions. This score stays on this phone and won’t count toward official CBT results.</Text>
      <Button label="Review answers" icon="text-box-search-outline" solid onPress={() => { setReview(0); setScreen("review") }}/>
      <Button label="Practise again" icon="refresh" disabled={localBusy}
        onPress={() => Alert.alert("Practise again?", "This replaces your current saved practice score.", [
          { text: "Cancel", style: "cancel" },
          { text: "Start again", onPress: () => void saveChange({ type: "restart" }, () => setScreen("attempt")) },
        ])}/>
    </View>}
    {mode === "review" && current && scored && reviewQuestion && <View style={s.card}>
      <Text style={s.help}>Question {review + 1} of {current.pack.questionCount}</Text>
      <Text style={s.question}>{reviewQuestion.prompt}</Text>
      {reviewQuestion.choices.map((choice, i) => {
        const isAnswer = i === reviewQuestion.answer
        const wasChosen = current.progress.answers[reviewQuestion.id] === i
        return <View key={i} style={[s.option, isAnswer && s.selected]}>
          <Text style={s.letter}>{"ABCD"[i]}</Text>
          <View style={s.reviewOption}><Text style={s.optionText}>{choice}</Text>
            {(isAnswer || wasChosen) && <Text style={s.help}>{isAnswer && wasChosen ? "Correct · your answer" : isAnswer ? "Correct answer" : "Your answer"}</Text>}
          </View>
        </View>
      })}
      <Text style={s.copy}>{reviewQuestion.explanation}</Text>
      <View style={s.buttons}>
        <Button label="Previous" style={s.button} disabled={review === 0} onPress={() => { setReview(n => n - 1); jumping() }}/>
        <Button label="Next" style={s.button} disabled={review === current.pack.questionCount - 1} onPress={() => { setReview(n => n + 1); jumping() }}/>
      </View>
    </View>}
    {!!status && <Text accessibilityLiveRegion="polite" style={s.copy}>{status}</Text>}
  </ScrollView>
}

const s = StyleSheet.create({
  content: { padding: 20, paddingBottom: 24, gap: 13, width: "100%", maxWidth: 620, alignSelf: "center" },
  search: { borderRadius: 16, borderWidth: 1, borderColor: colors.line, color: colors.ink,
    backgroundColor: colors.panel, minHeight: 48, paddingHorizontal: 14 },
  errorPanel: { gap: 12, padding: 20 },
  card: { borderRadius: 21, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.panel, padding: 15, gap: 11 },
  cardTitle: { color: colors.ink, fontSize: 18, fontWeight: "800" },
  badge: { flexDirection: "row", alignItems: "center", gap: 8, padding: 9, borderRadius: 11, backgroundColor: colors.cyanDim, alignSelf: "flex-start" },
  badgeText: { color: colors.cyan, fontSize: 10, fontWeight: "900", letterSpacing: .7, flexShrink: 1 },
  help: { color: colors.muted, fontSize: 13, lineHeight: 17 },
  copy: { color: colors.ink, fontSize: 15, lineHeight: 22 },
  question: { color: colors.ink, fontSize: 20, fontWeight: "800", lineHeight: 28 },
  option: { gap: 11, flexDirection: "row", alignItems: "center", minHeight: 48, borderRadius: 14, borderWidth: 1,
    borderColor: colors.line, backgroundColor: colors.bg, padding: 12 },
  selected: { borderColor: colors.cyan, backgroundColor: colors.cyanDim },
  letter: { color: colors.cyan, fontSize: 13, fontWeight: "900" },
  optionText: { color: colors.ink, fontSize: 15, lineHeight: 21, flexShrink: 1 },
  reviewOption: { flex: 1, gap: 4 },
  feedback: { gap: 6, padding: 13, borderRadius: 14, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.bg },
  buttons: { flexDirection: "row", gap: 9 },
  button: { flex: 1 },
  back: { alignSelf: "flex-start", minHeight: 44 },
  score: { color: colors.cyan, fontSize: 42, fontWeight: "900" },
})
