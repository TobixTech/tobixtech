import {label as alertLabel,type StudyAlert} from "../study-partners/alerts"
import type { ComponentProps } from "react"
import { useEffect, useState } from "react"
import { ActivityIndicator, Linking, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native"
import { useSQLiteContext } from "expo-sqlite"
import type { CampusContentTransport, CampusDetail, CampusSummary } from "../campus/content-screen"
import { colors, surface, type } from "../theme"
import { Icon } from "../ui"
import { persistNoticeIds, readNoticeIds } from "./notice-store"

type Props = { partnerCount?:number;studyAlerts?:StudyAlert[];onPartners?:(alert?:StudyAlert)=>void;transport: CampusContentTransport; accountKey: string; onBack: () => void; openingNotice?:{id:string;tap:number} }
type Load = "loading" | "ready" | "error"
type Tab = "all" | "unread"

export function OfficialNotifications(props: Props) {
  return <Inbox key={props.accountKey} {...props} />
}

function Inbox({ partnerCount,studyAlerts,onPartners,transport, accountKey, onBack, openingNotice }: Props) {
  const db = useSQLiteContext()
  const [rows, setRows] = useState<CampusSummary[]>([])
  const [read, setRead] = useState(new Set<string>())
  const [initial, setInitial] = useState(true)
  const [state, setState] = useState<Load>("loading")
  const [tab, setTab] = useState<Tab>("all")
  const [reload, setReload] = useState(0)
  const [selected, select] = useState<string | null>(openingNotice?.id??null)
  const [detail, setDetail] = useState<CampusDetail | null>(null)
  const [detailState, setDetailState] = useState<Load>("loading")
  const [detailReload, setDetailReload] = useState(0)
  const [saveError, setSaveError] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if(openingNotice?.id){select(openingNotice.id);setDetail(null);setDetailState("loading");setDetailReload(n=>n+1)}
  },[openingNotice])

  useEffect(() => {
    let active = true
    void readNoticeIds(db, accountKey).then(ids => { if (active) setRead(ids) }, () => { if (active) setSaveError(true) })
      .finally(() => { if (active) setInitial(false) })
    return () => { active = false }
  }, [db, accountKey])

  useEffect(() => {
    const control = new AbortController()
    setState("loading")
    void transport.list("news", control.signal).then(values => {
      if (control.signal.aborted) return
      setRows([...new Map(values.filter(row => !!row.id && !!row.title.trim()).map(row => [row.id, row])).values()])
      setState("ready")
    }, () => { if (!control.signal.aborted) setState("error") })
    return () => control.abort()
  }, [transport, reload])

  async function mark(ids: readonly string[]) {
    if (!ids.length || !accountKey) return
    setSaveError(false)
    try {
      await persistNoticeIds(db, accountKey, ids)
      setRead(previous => new Set([...previous, ...ids]))
    } catch {
      setSaveError(true)
    }
  }

  useEffect(() => {
    if (!selected || initial) return
    const control = new AbortController()
    setDetailState("loading")
    void transport.detail("news", selected, control.signal).then(value => {
      if (control.signal.aborted) return
      if (value.id !== selected) { setDetailState("error"); return }
      setDetail(value)
      setDetailState("ready")
      void mark([selected])
    }, () => { if (!control.signal.aborted) setDetailState("error") })
    return () => control.abort()
  }, [transport, selected, detailReload, initial, accountKey, db])

  const unread = rows.filter(row => !read.has(row.id))
  const shown = tab === "unread" ? unread : rows
  const back = () => { if (selected) { select(null); setDetail(null); setDetailState("loading") } else onBack() }
  const retry = () => setReload(n => n + 1)

  return <ScrollView contentContainerStyle={s.body} refreshControl={!selected ? <RefreshControl refreshing={state === "loading" && rows.length > 0} onRefresh={retry} tintColor={colors.cyan} colors={[colors.cyan]} progressBackgroundColor={colors.panel} /> : undefined}>
    <Pressable accessibilityRole="button" onPress={back} style={s.action}>
      <Icon name="arrow-left" size={18} color={colors.cyan} /><Text style={s.link}>{selected ? "Back to notifications" : "Back to campus"}</Text>
    </Pressable>
    <View style={s.header}>
      <View style={s.badge}><Icon name="bell-outline" size={24} color={colors.cyan} /></View>
      <View style={s.flex}>
        <Text style={s.kicker}>TOBIXFUOYE</Text>
        <Text accessibilityRole="header" style={s.heading}>{selected ? "Campus notice" : "Notifications"}</Text>
      </View>
    </View>
    {!selected&&!!partnerCount&&onPartners&&<Pressable accessibilityRole="button" style={s.card} onPress={()=>onPartners()}>
      <Text style={s.kicker}>STUDY PARTNERS · {partnerCount}</Text>
      <Text style={s.link}>Open messages, quizzes and sessions →</Text>
    </Pressable>}
    {!selected&&onPartners&&studyAlerts?.slice(0,5).map(item=><Pressable key={item.id+item.pane} accessibilityRole="button" style={s.card} onPress={()=>onPartners(item)}>
      <Text style={s.kicker}>{item.kind==="group"?"STUDY GROUP":"STUDY PARTNER"}</Text>
      <Text style={s.link}>{item.title} · {alertLabel(item)} →</Text>
    </Pressable>)}
    {!!selected ? <>
      {detailState === "loading" && <Message icon="bell-outline" title="Opening notice…" />}
      {detailState === "error" && <Message icon="alert-circle-outline" title="Couldn’t open this notice" body="Check your connection and try again." action="Try again" onPress={() => setDetailReload(n => n + 1)} />}
      {detailState === "ready" && detail?.id === selected && <View style={s.card}>
        {!!detail.label && <Text style={s.kicker}>{detail.label}</Text>}
        <Text accessibilityRole="header" selectable style={s.title}>{detail.title}</Text>
        <Text selectable style={s.copy}>{detail.body || detail.summary || "No additional details."}</Text>
        {!!detail.officialSource&&<Pressable accessibilityRole="link" onPress={()=>void Linking.openURL(detail.officialSource!).catch(()=>{})} style={s.action}>
          <Text style={s.link}>Read the official FUOYE notice</Text>
        </Pressable>}
      </View>}
    </> : <>
      <Text style={s.muted}>Published campus announcements appear here. This inbox works independently of phone push alerts.</Text>
      <View style={s.filters}>{(["all", "unread"] as const).map(filter => <Pressable key={filter} accessibilityRole="tab" accessibilityState={{ selected: filter === tab }} onPress={() => setTab(filter)} style={[s.filter, filter === tab && s.active]}>
        <Text style={filter === tab ? s.link : s.muted}>{filter === "all" ? "All" : "Unread"}{filter === "unread" && !initial && unread.length ? " · " + unread.length : ""}</Text>
      </Pressable>)}</View>
      {!initial && unread.length > 0 && <Pressable accessibilityRole="button" accessibilityState={{ disabled: saving }} disabled={saving} style={s.action} onPress={() => {
        setSaving(true)
        void mark(unread.map(row => row.id)).finally(() => setSaving(false))
      }}><Icon name="check-all" color={colors.cyan} size={18} /><Text style={s.link}>{saving ? "Saving…" : "Mark all as read"}</Text></Pressable>}
      {(initial || (state === "loading" && !rows.length)) && <ActivityIndicator color={colors.cyan} accessibilityLabel="Loading campus notifications" />}
      {state === "error" && <Message icon="wifi-off" title="Couldn’t refresh notifications" body={rows.length ? "Showing notices loaded earlier." : "Connect to the internet and try again."} action="Retry" onPress={retry} />}
      {!initial && state === "ready" && !shown.length && (tab === "unread" && rows.length > 0
        ? <Message icon="check-circle-outline" title="You’re caught up" body="There are no unread campus notices." />
        : <Message icon="bell-outline" title="No campus notices yet" body="Published announcements will appear here." action="Refresh" onPress={retry} />)}
      {shown.map(row => {
        const isUnread = !initial && !read.has(row.id)
        return <Pressable key={row.id} accessibilityRole="button" accessibilityLabel={(isUnread ? "Unread. " : "") + row.title} style={({ pressed }) => [s.card, s.row, isUnread && s.unread, pressed && s.pressed]} onPress={() => { setDetailState("loading"); select(row.id) }}>
          <View style={s.flex}>
            {(isUnread || !!row.label) && <Text style={s.kicker}>{isUnread ? "UNREAD" + (row.label ? " · " + row.label : "") : row.label}</Text>}
            <Text style={s.rowTitle}>{row.title}</Text>
            {!!row.summary && <Text style={s.muted} numberOfLines={3}>{row.summary}</Text>}
          </View>
          <Icon name="chevron-right" color={colors.cyan} size={20} />
        </Pressable>
      })}
    </>}
    {saveError && <Text style={s.muted} accessibilityLiveRegion="polite">Couldn’t save read status on this device.</Text>}
  </ScrollView>
}

function Message({ icon, title, body, action, onPress }: { icon: ComponentProps<typeof Icon>["name"]; title: string; body?: string; action?: string; onPress?: () => void }) {
  return <View style={s.card} accessibilityLiveRegion="polite">
    <Icon name={icon} size={22} color={colors.cyan} /><Text style={s.rowTitle}>{title}</Text>
    {!!body && <Text style={s.muted}>{body}</Text>}
    {!!action && <Pressable accessibilityRole="button" onPress={onPress} style={s.action}><Text style={s.link}>{action}</Text></Pressable>}
  </View>
}

const s = StyleSheet.create({
  body: { width: "100%", maxWidth: 620, alignSelf: "center", padding: 18, paddingBottom: 28, gap: 12 },
  header: { flexDirection: "row", alignItems: "center", gap: 14 },
  badge: { width: 48, height: 48, alignItems: "center", justifyContent: "center", borderRadius: 19, backgroundColor: colors.cyanDim },
  flex: { flex: 1, gap: 5 },
  heading: { color: colors.ink, fontWeight: "900", fontSize: 29 },
  title: { color: colors.ink, ...type.section },
  rowTitle: { color: colors.ink, fontWeight: "800", fontSize: 17 },
  kicker: { color: colors.cyan, fontWeight: "800", fontSize: 11, letterSpacing: .7 },
  muted: { color: colors.muted, lineHeight: 20, fontSize: 14 },
  copy: { color: colors.ink, lineHeight: 25, fontSize: 16 },
  filters: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  filter: { borderRadius: 23, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 16, minHeight: 44, justifyContent: "center" },
  active: { borderColor: colors.cyan, backgroundColor: colors.cyanDim },
  row: { flexDirection: "row", alignItems: "center" },
  card: { ...surface.card, padding: 17, gap: 10 },
  unread: { borderLeftWidth: 3, borderLeftColor: colors.cyan },
  pressed: { opacity: .78 },
  action: { minHeight: 44, flexDirection: "row", alignItems: "center", alignSelf: "flex-start", gap: 6 },
  link: { color: colors.cyan, fontWeight: "800" },
})
