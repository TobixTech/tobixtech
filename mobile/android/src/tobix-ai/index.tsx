import {useFocusEffect} from "expo-router"
import { useCallback, useEffect, useRef, useState, type ComponentRef } from "react"
import { Alert, AppState, Keyboard, KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native"
import { useSQLiteContext } from "expo-sqlite"
import { AiMemoryPanel } from "./memory-panel"
import { memoryCommand,withMemoryPrompt,type AiMemory,type MemoryProfile } from "./memory-model"
import { readAiMemory,writeAiMemory } from "./memory-store"
import { UnibixMark } from "../brand-marks"
import { useChatKeyboard } from "./use-chat-keyboard"
import { colors } from "../theme"
import type {SchoolGateway} from "../official/gateway"
import {creditBalance,creditLabel,type AiCreditBalance} from "./credits"
import {usePlanLimit} from "../account/limit-modal"
import { Icon } from "../ui"
import { RichText } from "../ui-rich-text"
import type { ChatLink } from "../rich-text-model"
import { UnibixLoader } from "../unibix-loader"
import { cancelReadingReminder, formatReadingReminder, listReadingReminders, parseReadingReminder, replaceReadingReminder, scheduleReadingReminder, type ScheduledStudyReminder } from "./reminders"
import type {ReplyDelivery} from "./use-reply-delivery"
import { appendChatReply, historyThreadLimit, makeChat, type ChatThread } from "./history-model"
import { deleteChat, loadChats, saveChat } from "./history-store"
import { aiContext, aiError, aiMessage, aiMessageLimit, aiReply, type AiTurn } from "./model"

export type TobixAiRequest = (action: "tobix-ai-chat", body: Record<string, unknown>, signal?: AbortSignal, preview?:(text:string)=>void) => Promise<unknown>
type Section = "rooms" | "cbt" | "study" | "news"
type Props = { question?:string; accountEmail: string; memoryProfile:MemoryProfile; request: TobixAiRequest; creditSource?:SchoolGateway; delivery?:ReplyDelivery; onChatVisibility?:(value:boolean)=>void; selectedReplyId?:string; onBack: () => void; housingAvailable?: boolean; onOpenSection?: (section: Section) => void; onOpenResource?: (path: string) => boolean }
const suggestedPrompts = [
  {label:"Compare off-campus rooms",question:"What should I check before choosing an off-campus room near FUOYE?"},
  {label:"Make a study plan",question:"Help me make a practical one-week study plan for my courses."},
  {label:"Set a study reminder",question:"Remind me to read tomorrow at 7 pm"},
  {label:"Find campus updates",question:"How do I find and confirm the latest FUOYE campus updates?"},
]
export function TobixAiScreen({ question, accountEmail, memoryProfile, request, creditSource, delivery, onChatVisibility, selectedReplyId, onBack, onOpenSection, onOpenResource, housingAvailable = false }: Props) {
  const db=useSQLiteContext()
  const showLimit=usePlanLimit()
  const [credits,setCredits]=useState<AiCreditBalance|undefined>(undefined)
  const [creditLoading,setCreditLoading]=useState(false)
  const creditGeneration=useRef(0)
  const refreshCredits=useCallback(async()=>{
    if(!creditSource)return undefined
    const generation=++creditGeneration.current
    setCreditLoading(true)
    try{
      const value=creditBalance(await creditSource.request("plus",{op:"access"}))
      if(generation===creditGeneration.current){setCredits(value);return value}
      return undefined
    }catch{
      if(generation===creditGeneration.current)setCredits(undefined)
      return undefined
    }finally{
      if(generation===creditGeneration.current)setCreditLoading(false)
    }
  },[creditSource])
  useEffect(()=>{
    setCredits(undefined)
    void refreshCredits()
    const sub=AppState.addEventListener("change",state=>{if(state==="active")void refreshCredits()})
    return()=>{++creditGeneration.current;sub.remove()}
  },[refreshCredits])
  const previousJob=useRef(delivery?.job?.id)
  useEffect(()=>{
    const id=delivery?.job?.id
    if(previousJob.current&&!id)void refreshCredits()
    previousJob.current=id
  },[delivery?.job?.id,refreshCredits])
  const seenLimit=useRef<string|undefined>(undefined)
  useEffect(()=>{
    const message=delivery?.error
    if(message?.startsWith("Daily AI credits used.")&&seenLimit.current!==message){seenLimit.current=message;showLimit?.({kind:"ai",confirmed:true})}
    else if(!message)seenLimit.current=undefined
  },[delivery?.error,showLimit])
  const checkingCredit=useRef(false)
  const [memory,setMemory]=useState<AiMemory|null>(null)
  const [memorySeed,setMemorySeed]=useState("")
  const [memoryBusy,setMemoryBusy]=useState(true)
  const [memoryError,setMemoryError]=useState("")
  const memoryWrite=useRef(false)
  const [current, setCurrent] = useState<ChatThread | null>(null)
  const [threads, setThreads] = useState<ChatThread[]>([])
  const [storage, setStorage] = useState<"loading" | "ready" | "error">("loading")
  const [panel, setPanel] = useState<"chat" | "history" | "schedules" | "memory">("chat")
  useFocusEffect(useCallback(()=>{
    if(panel!=="chat")return
    onChatVisibility?.(true)
    return()=>onChatVisibility?.(false)
  },[onChatVisibility,panel]))
  const [focused, setFocused] = useState(false)
  const [toolsOpen, setToolsOpen] = useState(false)
  const keyboard = useChatKeyboard(focused || panel === "schedules" || panel === "memory")
  const [unsaved, setUnsaved] = useState<ChatThread | null>(null)
  const [historyBusy, setHistoryBusy] = useState(false)
  const mounted = useRef(true)
  const historyLock = useRef(false)
  const history = current?.turns ?? []
  const [draft, setDraft] = useState("")
  const [preview,showPreview]=useState("")
  const [waiting, setWaiting] = useState(false)
  const [notice, setNotice] = useState("")
  const activeThread=useRef<string|undefined>(undefined)
  activeThread.current=current?.id
  const queued=delivery?.job
  const selectedThread=selectedReplyId===queued?.id?queued?.threadId:selectedReplyId===delivery?.receipt?.replyId?delivery?.receipt?.threadId:undefined
  const [pending, setPending] = useState<string | null>(null)
  const [reminderAt, setReminderAt] = useState<Date | null>(null)
  const [needsReminderTime, setNeedsReminderTime] = useState(false)
  const [reminderSaved, setReminderSaved] = useState("")
  const [savingReminder, setSavingReminder] = useState(false)
  const savingRef = useRef(false)
  const [epoch, setEpoch] = useState(0)
  const inflight = useRef<AbortController | null>(null)
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null)
  const followLatest = useRef(true)
  const input = useRef<ComponentRef<typeof TextInput>>(null)

  function cancel() {
    const controller = inflight.current
    inflight.current = null
    controller?.abort()
  }

  function openLink(link: ChatLink) {
    if (link.resourcePath) {
      if (onOpenResource?.(link.resourcePath)) { cancel(); return }
      setNotice("This resource is not available in UniBix right now. Try opening the CBT or Study library.")
      return
    }
    // Never launch a website automatically from an AI-generated reply.
    Alert.alert("Open in browser?", link.host, [
      {text:"Cancel", style:"cancel"},
      {text:"Open website", onPress:()=>void Linking.openURL(link.url).catch(()=>setNotice("Couldn’t open this website."))},
    ])
  }

  const handledReply=useRef("")
  useEffect(()=>{
    const receipt=delivery?.receipt
    const isCompleted=!!receipt&&(!selectedThread||selectedReplyId===receipt.replyId)
    const id=selectedThread??receipt?.threadId
    if(!id||(!selectedThread&&activeThread.current!==id))return
    const key=selectedThread?selectedReplyId:receipt?.replyId
    if(!key)return
    const marker=key+":"+String(isCompleted)
    if(handledReply.current===marker)return
    let ignore=false
    void loadChats(accountEmail).then(saved=>{
      const thread=saved.find(row=>row.id===id)
      if(ignore||!mounted.current||!thread)return
      if(!selectedThread&&activeThread.current!==id)return
      handledReply.current=marker
      setThreads(saved);setCurrent(thread);setDraft(thread.pending??"");setNotice("")
    }).catch(()=>{})
    return()=>{ignore=true}
  },[accountEmail,delivery?.receipt,selectedThread,selectedReplyId,storage])

  const restore = useCallback(async () => {
    setStorage("loading")
    try {
      const saved = await loadChats(accountEmail)
      if (!mounted.current) return
      const thread = saved[0] ?? null
      setThreads(saved)
      setCurrent(thread)
      setDraft(thread?.pending ?? question ?? "")
      if (thread?.pending) setNotice("An unfinished message was restored. You can edit and send it.")
      setStorage("ready")
    } catch {
      if (mounted.current) setStorage("error")
    }
  }, [accountEmail,question])
  useEffect(() => {
    mounted.current = true
    void restore()
    return () => { mounted.current = false; cancel() }
  }, [restore])
  const restoreMemory=useCallback(async()=>{
    setMemoryBusy(true);setMemoryError("")
    try{
      const value=await readAiMemory(db,accountEmail)
      if(mounted.current)setMemory(value)
    }catch{
      if(mounted.current){setMemory(null);setMemoryError("Couldn’t load saved memory.")}
    }finally{if(mounted.current)setMemoryBusy(false)}
  },[db,accountEmail])
  useEffect(()=>{void restoreMemory()},[restoreMemory])
  async function saveMemory(value:AiMemory){
    if(memoryWrite.current)return false
    memoryWrite.current=true;setMemoryBusy(true);setMemoryError("")
    try{
      const saved=await writeAiMemory(db,accountEmail,value)
      if(mounted.current)setMemory(saved)
      return true
    }catch{if(mounted.current)setMemoryError("Couldn’t save memory. Try again.");return false}
    finally{memoryWrite.current=false;if(mounted.current)setMemoryBusy(false)}
  }
  function openMemory(seed=""){
    setToolsOpen(false);setMemorySeed(seed);Keyboard.dismiss();setPanel("memory")
  }

  function closePanel() {
    if (panel !== "chat") { setPanel("chat"); return }
    if (toolsOpen) { setToolsOpen(false); return }
    cancel()
    Keyboard.dismiss()
    onBack()
  }

  function stopReply() {
    if(queued&&delivery){
      void delivery.cancel().then(stopped=>{
        if(mounted.current&&stopped)setDraft(current?.pending??"")
        if(mounted.current)setNotice(stopped?"Reply stopped. Your message is still in drafts.":"Couldn’t stop the reply. Check your connection and try again.")
      }).catch(()=>{if(mounted.current)setNotice("Couldn’t stop the reply.")})
      return
    }
    cancel()
    setDraft(pending ?? "")
    setPending(null)
    setWaiting(false)
    setNotice("Reply stopped. You can edit and send your message again.")
  }

  const sending=waiting||!!queued
  const visiblePending=pending??(queued?.threadId===current?.id?current?.pending:null)
  const canSend = storage === "ready" && !unsaved && !historyBusy && !sending && !reminderAt && !savingReminder && !!aiMessage(draft)
  const isEmpty = history.length === 0 && !visiblePending && !reminderAt && !reminderSaved && !needsReminderTime

  function newChat() {
    if (queued || savingRef.current || historyLock.current || unsaved) return
    cancel()
    followLatest.current = true
    setEpoch(v => v + 1)
    setDraft("")
    setCurrent(null)
    setReminderAt(null)
    setNeedsReminderTime(false)
    setReminderSaved("")
    setPending(null)
    setWaiting(false)
    setNotice("")
  }

  function remember(thread: ChatThread) {
    if (!mounted.current) return
    setThreads(previous => [thread, ...previous.filter(row => row.id !== thread.id)]
      .sort((a,b) => b.updatedAt - a.updatedAt || b.id.localeCompare(a.id)).slice(0, historyThreadLimit))
  }

  async function retrySave() {
    if (!unsaved || historyLock.current) return
    const thread = unsaved
    historyLock.current = true
    setHistoryBusy(true)
    try {
      await saveChat(accountEmail, thread)
      if (!mounted.current) return
      remember(thread)
      setUnsaved(null)
      setNotice("")
    } catch {
      if (mounted.current) setNotice("Couldn’t save this reply. Try saving again.")
    } finally {
      historyLock.current = false
      if (mounted.current) setHistoryBusy(false)
    }
  }

  function openChat(thread: ChatThread) {
    if (historyLock.current || sending || savingRef.current || unsaved) return
    newChat()
    setCurrent(thread)
    setDraft(thread.pending ?? "")
    if (thread.pending) setNotice("An unfinished message was restored. You can edit and send it.")
    setPanel("chat")
  }

  function removeChat(thread: ChatThread) {
    if (historyLock.current || sending || unsaved) return
    Alert.alert("Delete conversation?", "This removes the conversation from this phone.", [
      {text:"Cancel",style:"cancel"},
      {text:"Delete",style:"destructive",onPress:() => {
        if (historyLock.current || queued) return
        historyLock.current = true
        setHistoryBusy(true)
        void (async () => {
          try {
            await deleteChat(accountEmail, thread.id)
            if (!mounted.current) return
            setThreads(previous => previous.filter(row => row.id !== thread.id))
            if (current?.id === thread.id) {
              setCurrent(null)
              setDraft("")
              setReminderAt(null)
              setNeedsReminderTime(false)
              setReminderSaved("")
              setNotice("")
              followLatest.current = true
              setEpoch(value => value + 1)
            }
          } catch {
            if (mounted.current) Alert.alert("Couldn’t delete this chat", "Try again.")
          } finally {
            historyLock.current = false
            if (mounted.current) setHistoryBusy(false)
          }
        })()
      }},
    ])
  }

  async function confirmReminder() {
    if (!reminderAt || savingRef.current) return
    savingRef.current = true
    setSavingReminder(true)
    try {
      const result = await scheduleReadingReminder(reminderAt)
      setReminderAt(null)
      if (result.kind === "scheduled") setReminderSaved(`Study reminder scheduled for ${formatReadingReminder(reminderAt)}. Android may deliver it later.`)
      else if (result.kind === "permission-denied") setNotice("Allow UniBix notifications in Android Settings, then try again.")
      else if (result.kind === "expired") setNotice("That time has passed. Choose a new time.")
      else setNotice("Couldn't set a study reminder on this device.")
    } finally {
      savingRef.current = false
      setSavingReminder(false)
    }
  }

  async function ask() {
    if (storage !== "ready" || queued || unsaved || historyLock.current || inflight.current || savingRef.current || reminderAt || checkingCredit.current) return
    const clean = aiMessage(draft)
    if (!clean) { setNotice("Enter a message up to 900 characters."); return }
    const command=memoryCommand(clean)
    if(command){setDraft("");openMemory(command.type==="save"?command.text:"");return}
    const direct = parseReadingReminder(clean)
    const reminder = direct.kind === "none" && needsReminderTime &&
      /^(?:(?:at|in|today|tomorrow|tonight)\b|\d)/i.test(clean) ? parseReadingReminder(`Remind me to read ${clean}`) : direct
    setReminderSaved("")
    setNeedsReminderTime(false)
    if (reminder.kind !== "none") {
      setDraft("")
      if (Platform.OS !== "android") { setNotice("Study reminders are currently available on Android."); return }
      if (reminder.kind === "needs-time") { setNeedsReminderTime(true); setNotice(reminder.message); return }
      setReminderAt(reminder.at)
      setNotice("")
      return
    }
    if(credits?.kind==="count"&&credits.left===0){
      checkingCredit.current=true
      try{
        const fresh=await refreshCredits()
        if(!mounted.current)return
        if(fresh?.kind==="count"&&fresh.left===0){
          setNotice("Daily AI credits used. They reset at midnight WAT.");showLimit?.({kind:"ai",confirmed:true});return
        }
      }finally{checkingCredit.current=false}
    }
    const controller = new AbortController()
    inflight.current = controller
    setDraft("")
    followLatest.current = true
    setPending(clean)
    showPreview("")
    setWaiting(true)
    setNotice("")
    let phase: "save-prompt" | "request" | "save-reply" = "save-prompt"
    const now = Date.now()
    const thread = {...(current ?? makeChat(`${now}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`, clean, now)),
      pending:clean, updatedAt:now}
    let completed: ChatThread | null = null
    try {
      await saveChat(accountEmail, thread)
      remember(thread)
      if (controller.signal.aborted || inflight.current !== controller) return
      setCurrent(thread)
      phase = "request"
      const older=memory?.enabled&&memory.pastTopics?threads.filter(row=>row.id!==thread.id).flatMap(row=>row.turns.slice(-12)):[]
      const prompt=memory?withMemoryPrompt(clean,memory,memoryProfile,older):clean
      const context=aiContext(thread.turns,prompt)
      if(await delivery?.start(thread,prompt,context.slice(0,-1)))return
      const result = await request("tobix-ai-chat", { p_messages:context }, controller.signal, text=>{if(!controller.signal.aborted&&inflight.current===controller)showPreview(text)})
      if (controller.signal.aborted || inflight.current !== controller) return
      const answer = aiReply(result)
      if (!answer) throw new Error("Invalid response")
      completed = appendChatReply(thread, clean, answer, Date.now())
      phase = "save-reply"
      await saveChat(accountEmail, completed)
      remember(completed)
      if (controller.signal.aborted || inflight.current !== controller) return
      setCurrent(completed)
    } catch (error) {
      if (controller.signal.aborted || inflight.current !== controller) return
      if (phase === "save-reply" && completed) {
        setCurrent(completed)
        setUnsaved(completed)
        setNotice("This reply isn’t saved yet. Tap Retry save.")
      } else {
        setDraft(clean)
        if(phase==="request"&&error&&typeof error==="object"&&"status" in error&&error.status===429)showLimit?.({kind:"ai"})
        setNotice(phase === "save-prompt" ? "Couldn’t save your message on this phone. Try again." : aiError(error))
      }
    } finally {
      if (inflight.current === controller) {
        inflight.current = null
        setPending(null)
        setWaiting(false)
        void refreshCredits()
      }
    }
  }

  return <KeyboardAvoidingView style={styles.page}
    behavior={Platform.OS === "ios" ? "padding" : keyboard.native ? undefined : "height"}>
    <View style={[styles.page, {paddingBottom:keyboard.padding}]}>
    <View style={styles.topBar}>
      <Pressable accessibilityRole="button" accessibilityLabel={panel === "chat" ? "Back to campus" : "Back to chat"}
        style={styles.roundButton} onPress={closePanel}><Icon name="arrow-left" size={21} color={colors.ink}/></Pressable>
      <View style={styles.heading}>
        <Text accessibilityRole="header" numberOfLines={1} style={styles.title}>{panel==="chat"?"TobixAI":panel==="history"?"History":panel==="memory"?"Memory":"Schedules"}</Text>
        {panel==="chat"&&(creditSource?<Pressable accessibilityRole="button" accessibilityLabel={creditLabel(credits,creditLoading)+". Tap to refresh. Daily credits reset at midnight WAT."} onPress={()=>void refreshCredits()} style={styles.creditLine}>
          <Icon name="lightning-bolt-outline" size={14} color={credits?.kind==="count"&&credits.left===0?colors.warning:colors.cyan}/>
          <Text numberOfLines={1} style={[styles.creditText,credits?.kind==="count"&&credits.left===0&&styles.creditEmpty]}>{creditLabel(credits,creditLoading)}</Text>
          <Icon name="refresh" size={13} color={colors.muted}/>
        </Pressable>:<Text style={styles.subtitle}>Ask about UniBix and campus</Text>)}
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="New chat" disabled={storage !== "ready" || sending || historyBusy || !!unsaved}
        onPress={() => { if (savingRef.current) return;newChat();setToolsOpen(false);setPanel("chat") }} style={styles.roundButton}>
        <Icon name="square-edit-outline" size={20} color={colors.ink}/>
      </Pressable>
    </View>
    {panel === "chat" && <>
    <ScrollView key={epoch} ref={scroll} style={styles.scroll} keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      onScroll={({nativeEvent:{contentOffset,contentSize,layoutMeasurement}})=>{followLatest.current=contentSize.height-contentOffset.y-layoutMeasurement.height<80}}
      scrollEventThrottle={32}
      onLayout={() => { if (followLatest.current && keyboard.visible && (history.length || pending)) scroll.current?.scrollToEnd({ animated: false }) }}
      onContentSizeChange={() => { if (followLatest.current && (history.length || pending || reminderAt || reminderSaved)) scroll.current?.scrollToEnd({ animated: false }) }}
      contentContainerStyle={styles.content}>
      {storage === "loading" && <UnibixLoader compact label="Loading chats…"/>}
      {storage === "error" && <View style={styles.reminderCard}>
        <Text style={styles.message}>Couldn’t open chat storage on this phone.</Text>
        <Pressable accessibilityRole="button" onPress={() => void restore()} style={styles.reminderButton}>
          <Text style={styles.reminderActionText}>Try again</Text>
        </Pressable>
      </View>}
      {storage === "ready" && isEmpty && !keyboard.visible && <View style={styles.welcome}>
        <View style={styles.symbol}><UnibixMark/></View>
        <Text accessibilityRole="header" style={styles.welcomeTitle}>What can I help with?</Text>
        <Text style={styles.caption}>Study plans, campus updates, and what to check before choosing a room.</Text>
      </View>}
      {storage==="ready"&&isEmpty&&!keyboard.visible&&<View style={styles.shortcuts}>
        {suggestedPrompts.map(({label,question})=><Pressable key={label} accessibilityRole="button"
          onPress={()=>{setDraft(question);setNotice("");input.current?.focus()}} style={styles.shortcut}>
          <Text style={styles.shortcutLabel}>{label}</Text>
        </Pressable>)}
      </View>}
      {history.map((message,index) => <BubbleView key={`${current?.id}-${index}`} turn={message} onLinkPress={openLink}
        onSaveMemory={message.role==="user"?()=>openMemory(message.content):undefined}
        openRooms={housingAvailable&&onOpenSection&&message.role==="assistant"&&history[index-1]?.role==="user"&&/\b(rooms?|housing|accommodation|hostels?)\b/i.test(history[index-1].content)
          ?()=>{cancel();onOpenSection("rooms")}:undefined}/>)}
      {reminderAt && <View style={styles.reminderCard}>
        <Text style={styles.reminderTitle}>Set a study reminder?</Text>
        <Text style={styles.message}>{formatReadingReminder(reminderAt)}</Text>
        <Text style={styles.reminderHint}>A one-time notification on this phone. Android may deliver it after the chosen time.</Text>
        <View style={styles.reminderActions}>
          <Pressable accessibilityRole="button" disabled={savingReminder} onPress={() => setReminderAt(null)} style={styles.reminderButton}>
            <Text style={styles.reminderActionText}>Cancel</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityState={{ disabled: savingReminder }} disabled={savingReminder} onPress={() => void confirmReminder()} style={[styles.reminderButton, styles.reminderPrimary]}>
            <Text style={styles.reminderPrimaryText}>{savingReminder ? "Setting…" : "Set reminder"}</Text>
          </Pressable>
        </View>
      </View>}
      {!!reminderSaved && <Text style={[styles.message, styles.reminderCard]} accessibilityLiveRegion="polite">{reminderSaved}</Text>}
      {visiblePending && <>
        <BubbleView turn={{ role: "user", content: visiblePending }}/>
        <View style={styles.waiting} accessibilityLiveRegion="polite">
          {waiting&&preview?<RichText linkify text={preview} style={styles.message}/>:<UnibixLoader compact label="Writing a reply…"/>}
        </View>
      </>}
    </ScrollView>
    <View style={styles.footer}>
      {storage==="ready"&&!keyboard.visible&&!sending&&!reminderAt&&<View style={styles.shortcuts}>
        {!draft&&question&&<Pressable accessibilityRole="button" onPress={()=>{setDraft(question);input.current?.focus()}} style={styles.shortcut}><Text style={styles.shortcutLabel}>Ask about chapter</Text></Pressable>}
        {!draft&&history.length>=2&&history[history.length-1].role==="assistant"&&history[history.length-2].role==="user"&&<Pressable accessibilityRole="button" style={styles.shortcut} onPress={()=>{setDraft(history[history.length-2].content);input.current?.focus()}}><Text style={styles.shortcutLabel}>Edit and ask again</Text></Pressable>}
        {housingAvailable&&onOpenSection&&<Pressable accessibilityRole="button" onPress={()=>{cancel();onOpenSection("rooms")}} style={styles.shortcut}>
          <Text style={styles.shortcutLabel}>Find rooms</Text>
        </Pressable>}
        {Platform.OS==="android"&&<Pressable accessibilityRole="button" disabled={!!unsaved||historyBusy||savingReminder}
          onPress={()=>{setDraft("Remind me to study ");setNotice("");input.current?.focus()}} style={styles.shortcut}>
          <Text style={styles.shortcutLabel}>Set a reminder</Text>
        </Pressable>}
        {onOpenSection&&<Pressable accessibilityRole="button" onPress={()=>{cancel();onOpenSection("cbt")}} style={styles.shortcut}>
          <Text style={styles.shortcutLabel}>Open CBT</Text>
        </Pressable>}
      </View>}
      {!!delivery?.error&&<Text accessibilityRole="alert" style={styles.notice}>{delivery.error}</Text>}
      {!!notice && <Text accessibilityRole="alert" style={styles.notice}>{notice}</Text>}
      {unsaved && <Pressable accessibilityRole="button" disabled={historyBusy} onPress={() => void retrySave()}
        style={styles.reminderButton}><Text style={styles.reminderActionText}>{historyBusy?"Saving…":"Retry save"}</Text></Pressable>}
      {toolsOpen && <View accessibilityLabel="Chat tools" style={styles.toolsTray}>
        <Pressable accessibilityRole="button" disabled={storage!=="ready"||sending||historyBusy||!!unsaved}
          onPress={()=>{setToolsOpen(false);setPanel("history")}} style={styles.toolRow}>
          <Icon name="history" size={20} color={colors.cyan}/><Text style={styles.toolText}>Chat history</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={()=>openMemory()} style={styles.toolRow}>
          <Icon name="book-open-outline" size={20} color={colors.cyan}/><Text style={styles.toolText}>Memory</Text>
        </Pressable>
        {Platform.OS==="android"&&<Pressable accessibilityRole="button" onPress={()=>{setToolsOpen(false);setPanel("schedules")}} style={styles.toolRow}>
          <Icon name="calendar-clock" size={20} color={colors.cyan}/><Text style={styles.toolText}>Study schedules</Text>
        </Pressable>}
        {onOpenSection&&<>
          <Pressable accessibilityRole="button" onPress={()=>{cancel();onOpenSection("study")}} style={styles.toolRow}>
            <Icon name="book-open-outline" size={20} color={colors.cyan}/><Text style={styles.toolText}>Open Study</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={()=>{cancel();onOpenSection("news")}} style={styles.toolRow}>
            <Icon name="newspaper-variant-outline" size={20} color={colors.cyan}/><Text style={styles.toolText}>Campus news</Text>
          </Pressable>
        </>}
      </View>}
      <View style={styles.composer}>
        <Pressable accessibilityRole="button" accessibilityLabel={toolsOpen?"Close chat tools":"Open chat tools"}
          accessibilityState={{expanded:toolsOpen}} style={styles.inlineTool}
          onPress={()=>{Keyboard.dismiss();setToolsOpen(value=>!value)}}>
          <Icon name={toolsOpen?"close":"plus"} size={23} color={colors.ink}/>
        </Pressable>
        <TextInput ref={input} accessibilityLabel="Message to TobixAI" value={draft} multiline editable={storage === "ready" && !unsaved && !historyBusy && !sending && !reminderAt && !savingReminder}
          onFocus={()=>{setFocused(true);setToolsOpen(false)}} onBlur={()=>setFocused(false)}
          autoCapitalize="sentences" maxLength={aiMessageLimit} onChangeText={value => { setDraft(value); setNotice("") }}
          placeholder="Message TobixAI" placeholderTextColor={colors.muted} style={styles.input}/>
        <Pressable accessibilityRole="button" accessibilityLabel={sending ? "Stop reply" : "Send message"}
          accessibilityState={{ disabled: !sending && !canSend }}
          disabled={!sending && !canSend} onPress={() => { if (sending) stopReply(); else void ask() }}
          style={({ pressed }) => [styles.send, sending && styles.stop, !sending && !canSend && styles.disabled, pressed && styles.pressed]}>
          <Icon name={sending ? "stop" : "arrow-up"} size={20} color={sending ? colors.cyan : colors.darkInk}/>
        </Pressable>
      </View>
      {!keyboard.visible && <Text style={styles.disclosure}>{delivery?.opted?"Chat history stays on this phone. Requests for background replies may be stored on the server for up to 24 hours.":"Chats stay on this phone. Messages you send go to an AI provider."}</Text>}
    </View>
    </>}
    {panel === "history" &&
        <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
          <Text style={styles.caption}>Your latest {historyThreadLimit} conversations, saved on this phone only.</Text>
          {!threads.length && <Text style={styles.caption}>No saved conversations yet.</Text>}
          {threads.map(thread => <View key={thread.id} style={styles.historyRow}>
            <Pressable accessibilityRole="button" disabled={historyBusy} accessibilityLabel={`Open ${thread.title}`}
              onPress={() => openChat(thread)} style={styles.historyBody}>
              <Text numberOfLines={2} style={styles.historyTitle}>{thread.title}</Text>
              <Text style={styles.reminderHint}>{new Date(thread.updatedAt).toLocaleDateString()}{thread.pending?" · Unfinished message":""}</Text>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel={`Delete ${thread.title}`} disabled={historyBusy}
              onPress={() => removeChat(thread)} style={styles.back}><Icon name="trash-can-outline" size={19} color={colors.muted}/></Pressable>
          </View>)}
        </ScrollView>
    }
    {panel === "schedules" && <ReminderManager/>}
    {panel === "memory" && <AiMemoryPanel key={memorySeed} memory={memory} profile={memoryProfile} seed={memorySeed.slice(0,150)}
      busy={memoryBusy} error={memoryError} onSave={saveMemory} onRetry={()=>void restoreMemory()}/>}
    </View>
  </KeyboardAvoidingView>
}

function ReminderManager() {
  const [items, setItems] = useState<ScheduledStudyReminder[]>([])
  const [phase, setPhase] = useState<"loading" | "ready" | "error">("loading")
  const [removing, setRemoving] = useState<string | null>(null)
  const [message, setMessage] = useState("")
  const [editor, setEditor] = useState<{existing?: ScheduledStudyReminder} | null>(null)
  const [when, setWhen] = useState("")
  const [proposed, setProposed] = useState<Date | null>(null)
  const [posting, setPosting] = useState(false)
  const active = useRef(true)
  const generation = useRef(0)
  const lock = useRef(false)
  const refresh = useCallback(async () => {
    const expected = ++generation.current
    setPhase("loading")
    const result = await listReadingReminders()
    if (!active.current || expected !== generation.current) return
    if (result.kind === "ready") { setItems(result.items); setPhase("ready") }
    else setPhase("error")
  }, [])
  useEffect(() => {
    active.current = true
    void refresh()
    const sub = AppState.addEventListener("change", state => {
      if (state === "active" && !lock.current) void refresh()
    })
    return () => { active.current = false; sub.remove() }
  }, [refresh])
  async function remove(item: ScheduledStudyReminder) {
    if (lock.current) return
    lock.current = true
    setRemoving(item.id)
    setMessage("")
    const result = await cancelReadingReminder(item.id)
    if (active.current) {
      if (result === "canceled") { setItems(rows=>rows.filter(row=>row.id!==item.id)); setMessage("Study reminder canceled.") }
      else if (result === "not-found") setMessage("That reminder is no longer pending.")
      else setMessage("Couldn’t cancel this reminder. Try again.")
      if (result !== "unavailable") void refresh()
      if (active.current) setRemoving(null)
    }
    lock.current = false
  }
  function startEditor(existing?: ScheduledStudyReminder) {
    setEditor({existing});setWhen("");setProposed(null);setMessage("")
  }
  function preview() {
    const intent = parseReadingReminder(`Remind me to study ${when.trim()}`)
    if(intent.kind!=="confirm"){
      setProposed(null)
      setMessage(intent.kind==="needs-time"?intent.message:"Enter a time, for example today at 7 pm.")
      return
    }
    Keyboard.dismiss();setMessage("");setProposed(intent.at)
  }
  async function applySchedule() {
    if(!editor||!proposed||lock.current)return
    lock.current=true;setPosting(true);setMessage("")
    try {
      const result=editor.existing?await replaceReadingReminder(editor.existing.id,proposed):await scheduleReadingReminder(proposed)
      if(!active.current)return
      if(result.kind==="scheduled"){
        const replaced=editor.existing?.id
        setItems(rows=>[...rows.filter(row=>row.id!==result.id&&row.id!==replaced),{id:result.id,at:proposed}].sort((a,b)=>a.at.getTime()-b.at.getTime()))
        setEditor(null);setProposed(null)
        setMessage(editor.existing?"Study reminder rescheduled.":"Study reminder scheduled.")
      } else if(result.kind==="permission-denied")setMessage("Allow UniBix Study reminders in Android notification settings.")
      else if(result.kind==="expired")setMessage("That time has passed. Choose a later time.")
      else if(result.kind==="rollback-uncertain")setMessage("Check your schedule before trying again. Android couldn’t confirm which change was saved.")
      else setMessage(editor.existing?"Couldn’t change the reminder. Check your schedule and try again.":"Couldn’t schedule the reminder. Try again.")
      void refresh()
    } finally {
      lock.current=false
      if(active.current)setPosting(false)
    }
  }
  return <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.scheduleHeading}>
          <Text accessibilityRole="header" style={styles.welcomeTitle}>Study schedule</Text>
          <Pressable accessibilityRole="button" onPress={() => startEditor()} disabled={posting || !!removing}
            style={[styles.reminderButton,styles.reminderPrimary]}>
            <Text style={styles.reminderPrimaryText}>Add reminder</Text>
          </Pressable>
        </View>
        <Text style={styles.caption}>One-time reminders. Android may notify you later than the scheduled time.</Text>
        {editor && <View style={styles.reminderCard}>
          <Text accessibilityRole="header" style={styles.reminderTitle}>{editor.existing?"Reschedule reminder":"New study reminder"}</Text>
          {editor.existing && <Text style={styles.reminderHint}>Current: {formatReadingReminder(editor.existing.at)}</Text>}
          <TextInput value={when} editable={!posting} accessibilityLabel="Reminder time"
            onChangeText={value=>{setWhen(value);setProposed(null);setMessage("")}} maxLength={100}
            placeholder="e.g. tomorrow at 7 pm" placeholderTextColor={colors.muted} style={styles.scheduleInput}/>
          {proposed && <Text style={styles.message}>{formatReadingReminder(proposed)}</Text>}
          <View style={styles.reminderActions}>
            <Pressable accessibilityRole="button" disabled={posting} onPress={()=>{setEditor(null);setProposed(null);setMessage("")}}
              style={styles.reminderButton}><Text style={styles.reminderActionText}>Cancel</Text></Pressable>
            <Pressable accessibilityRole="button" disabled={posting || !when.trim()} onPress={()=>{if(proposed)void applySchedule();else preview()}}
              style={[styles.reminderButton,styles.reminderPrimary, !when.trim()&&styles.disabled]}>
              <Text style={styles.reminderPrimaryText}>{posting?"Saving…":proposed?"Confirm time":"Preview time"}</Text>
            </Pressable>
          </View>
        </View>}
        {message ? <Text accessibilityLiveRegion="polite" style={styles.notice}>{message}</Text> : null}
        {phase === "loading" && !items.length && <UnibixLoader compact label="Checking reminders…"/>}
        {phase === "loading" && !!items.length && <Text style={styles.reminderHint}>Refreshing schedules…</Text>}
        {phase === "error" && <View style={styles.reminderCard}>
          <Text accessibilityRole="alert" style={styles.message}>Android didn’t return your current reminders.</Text>
          {!!items.length && <Text style={styles.reminderHint}>Showing the last list. Refresh to manage these reminders.</Text>}
          <Pressable accessibilityRole="button" style={styles.reminderButton} onPress={() => void refresh()}>
            <Text style={styles.reminderActionText}>Try again</Text>
          </Pressable>
        </View>}
        {phase === "ready" && !items.length && <View style={styles.reminderCard}>
          <Text style={styles.reminderTitle}>No reminders scheduled</Text>
          <Text style={styles.reminderHint}>Ask TobixAI to remind you to study at a specific time.</Text>
        </View>}
        {items.map(item => <View key={item.id} style={styles.reminderCard}>
          <Text style={styles.reminderTitle}>Study reminder</Text>
          <Text style={styles.message}>{formatReadingReminder(item.at)}</Text>
          <Text style={styles.reminderHint}>{item.at.getTime() <= Date.now()?"Due · waiting for Android":"Upcoming"}</Text>
          <Pressable accessibilityRole="button" disabled={phase!=="ready" || posting || !!removing} onPress={()=>startEditor(item)}
             style={styles.reminderButton}><Text style={styles.reminderActionText}>Reschedule</Text></Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={`Cancel reminder for ${formatReadingReminder(item.at)}`}
            disabled={phase!=="ready" || posting || !!removing} accessibilityState={{ disabled: phase!=="ready" || posting || !!removing, busy: removing === item.id }}
            style={[styles.reminderButton, removing && styles.disabled]}
            onPress={() => Alert.alert("Cancel this reminder?", formatReadingReminder(item.at), [
              { text: "Keep reminder", style: "cancel" },
              { text: "Cancel reminder", style: "destructive", onPress: () => void remove(item) },
            ])}>
            <Text style={styles.reminderActionText}>{removing === item.id ? "Canceling…" : "Cancel reminder"}</Text>
          </Pressable>
        </View>)}
        <Pressable accessibilityRole="button" style={styles.reminderButton}
          onPress={()=>void Linking.openSettings().catch(()=>setMessage("Open Android Settings, then Apps → UniBix → Notifications."))}>
          <Text style={styles.reminderActionText}>Open Android app settings</Text>
        </Pressable>
      </ScrollView>
}

function BubbleView({turn,onSaveMemory,openRooms,onLinkPress}:{turn:AiTurn;onSaveMemory?:()=>void;openRooms?:()=>void;onLinkPress?:(link:ChatLink)=>void}) {
  const mine = turn.role === "user"
  return <View style={[styles.bubble, mine ? styles.mine : styles.ai]}>
    {mine ? <Text selectable onLongPress={onSaveMemory} style={[styles.message,styles.myMessage]}>{turn.content}</Text> : <RichText selectable linkify onLinkPress={onLinkPress} text={turn.content} style={styles.message}/>}
    {openRooms&&<Pressable accessibilityRole="button" style={styles.shortcut} onPress={openRooms}><Text style={styles.shortcutLabel}>Open rooms</Text></Pressable>}
  </View>
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg },
  topBar: { flexDirection:"row", alignItems:"center", justifyContent:"space-between", paddingHorizontal:14, paddingVertical:9, gap:10 },
  heading: { flex:1, minWidth:0, alignItems:"flex-start", justifyContent:"center", gap:2 },
  roundButton: { width:43, height:43, borderRadius:24, justifyContent:"center", alignItems:"center", backgroundColor:colors.panel,borderWidth:1,borderColor:colors.line },
  subtitle:{color:colors.muted,fontSize:12},
  creditLine:{flexDirection:"row",alignItems:"center",gap:4,minHeight:22,flexShrink:1},
  creditText:{fontSize:12,fontWeight:"700",color:colors.cyan,flexShrink:1},creditEmpty:{color:colors.warning},
  toolsTray: {padding:7,backgroundColor:colors.panel,borderRadius:21,borderWidth:1,borderColor:colors.line,gap:3},
  toolRow: {minHeight:44,flexDirection:"row",alignItems:"center",gap:11,paddingHorizontal:12,borderRadius:14},
  toolText: {color:colors.ink,fontSize:15,fontWeight:"700"},
  inlineTool: {width:43,height:44,alignItems:"center",justifyContent:"center"},
  scheduleHeading: { flexDirection:"row", alignItems:"center", justifyContent:"space-between", gap:8, flexWrap:"wrap" },
  scheduleInput: { color:colors.ink, backgroundColor:colors.bg, borderColor:colors.line, borderWidth:1, borderRadius:12, paddingHorizontal:12, minHeight:46 },
  back: { width: 44, height: 44, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: colors.panel, borderWidth: 1, borderColor: colors.line },
  title: { fontSize: 17, fontWeight: "800", color: colors.ink },
  historyRow: { flexDirection: "row", gap: 8, alignItems: "center", borderColor: colors.line, borderWidth: 1, borderRadius: 14, padding: 8, backgroundColor: colors.panel },
  historyBody: { flex: 1, minHeight: 44, justifyContent: "center", gap: 3, padding: 4 },
  historyTitle: {color:colors.ink,fontSize:14,fontWeight:"700"},
  scroll: { flex: 1 },
  content: { paddingHorizontal: 16, paddingTop: 11, paddingBottom: 18, gap: 16 },
  welcome: { alignItems:"center", paddingTop: 30, paddingBottom: 12, gap: 9 },
  symbol: { backgroundColor: colors.cyanDim, borderRadius: 14, width: 43, height: 43, alignItems: "center", justifyContent: "center" },
  welcomeTitle: { color: colors.ink, fontSize: 25, fontWeight: "900" },
  caption: { color: "#B8C1C9", fontSize: 14, lineHeight: 20 },
  disclosure: { color: colors.muted, fontSize: 11, lineHeight: 15, textAlign: "center" },
  waiting: { alignSelf: "stretch", paddingHorizontal: 2, paddingVertical: 8, minWidth: 0 },
  shortcuts: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  shortcut: { minHeight: 44, borderColor: colors.line, borderWidth: 1, borderRadius: 99, paddingHorizontal: 10, paddingVertical: 6, flexDirection: "row", alignItems: "center", alignSelf:"flex-start",backgroundColor:colors.panel,gap: 5 },
  shortcutLabel: { color: colors.cyan, fontSize: 12, fontWeight: "800" },
  bubble: { gap: 7, minWidth: 0 },
  ai: { alignSelf: "stretch", paddingHorizontal: 2, paddingVertical: 8 },
  mine: { alignSelf: "flex-end", maxWidth: "87%", paddingHorizontal: 14, paddingVertical: 10, borderRadius: 19, backgroundColor: colors.cyan },
  myMessage: { color:"#0C1A23" },
  message: { color: colors.ink, lineHeight: 24, fontSize: 16 },
  footer: { paddingHorizontal: 12, paddingVertical: 7, gap: 6, backgroundColor:colors.bg },
  notice: { color: colors.warning, fontSize: 13, lineHeight: 18 },
  composer: { flexDirection:"row",alignItems:"flex-end",borderRadius:28,minHeight:51,padding:3,backgroundColor:colors.panel,borderColor:colors.line,borderWidth:1 },
  input: { flex: 1, color: colors.ink, minHeight: 46, maxHeight: 110, textAlignVertical: "center", paddingHorizontal: 12, paddingVertical: 10, fontSize: 15 },
  send: { minWidth:44,minHeight:44,alignItems:"center",justifyContent:"center",borderRadius:24,backgroundColor:colors.cyan },
  reminderCard: { backgroundColor: colors.panel, borderWidth: 1, borderColor: colors.line, borderRadius: 18, padding: 14, gap: 7 },
  reminderTitle: { color: colors.cyan, fontWeight: "800", fontSize: 16 },
  reminderHint: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  reminderActions: { flexDirection: "row", flexWrap: "wrap", justifyContent: "flex-end", gap: 8 },
  reminderButton: { minHeight: 44, justifyContent: "center", paddingHorizontal: 14, borderRadius: 22, borderColor: colors.line, borderWidth: 1 },
  reminderPrimary: { backgroundColor: colors.cyan, borderColor: colors.cyan },
  reminderActionText: { color: colors.cyan, fontWeight: "800" },
  reminderPrimaryText: { color: colors.darkInk, fontWeight: "900" },
  stop: { backgroundColor: colors.panelUp, borderWidth: 1, borderColor: colors.line },
  disabled: { opacity: 0.42 },
  pressed: { opacity: 0.78 },
})
