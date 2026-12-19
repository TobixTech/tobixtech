import { newRequestId } from "./request-id"
import { useEffect, useRef, useState } from "react"
import { Alert, ScrollView, StyleSheet, Text, TextInput, View } from "react-native"
import { FeatureHeader, FeatureStatus } from "./feature-ui"
import { AuthRequestError } from "../official/gateway"
import { Button } from "../ui"
import { colors } from "../theme"

type Post = { id: string; parentId: string | null; body: string; createdAt: string }
type OwnPost = Post & { state: "pending" | "approved" | "rejected" | "removed"; withdrawn?: boolean }
type Feed = { posts: Post[]; thread?: Post; nextOffset: number | null }
export type AnonymousTalkRequest = (
  action: "list" | "mine" | "submit" | "report" | "withdraw", params: Record<string, unknown>, signal?: AbortSignal,
) => Promise<unknown>

const reasons = [
  ["harassment", "Harassment or bullying"], ["personal-info", "Personal information"],
  ["spam", "Spam or promotion"], ["other", "Something else"],
] as const
type Reason = (typeof reasons)[number][0]
const submissionStatus = {
  pending: "Awaiting staff review", approved: "Published",
  rejected: "Not approved", removed: "Removed",
} satisfies Record<OwnPost["state"], string>
function errorText(error: unknown) {
  if (error instanceof AuthRequestError) {
    if (error.status === 401 || error.status === 403) return "Use your verified FUOYE account to open Anonymous Talk."
    if (error.status === 404 || error.status === 503) return "Anonymous Talk is unavailable right now. Please try again later."
    if (error.status === 400) return "Check the message and remove personal details or links before trying again."
    if (error.status === 429) return "You’ve reached today’s limit. Check My submissions for messages you already sent."
    if (error.status === 409) return "This discussion has changed. Refresh to see its latest status."
  }
  return "Couldn’t complete this request. Try again."
}
const date = (value: string) => new Date(value).toLocaleDateString("en-NG", { dateStyle: "medium", timeZone: "Africa/Lagos" })

export function AnonymousTalkScreen({ request, onBack }: { request: AnonymousTalkRequest; onBack: () => void }) {
  const [section, setSection] = useState<"feed" | "mine">("feed")
  const [parentId, setParent] = useState<string | null>(null)
  const [feed, setFeed] = useState<Feed | null>(null)
  const [mine, setMine] = useState<OwnPost[] | null>(null)
  const [compose, setCompose] = useState(false)
  const [body, setBody] = useState("")
  const [reporting, setReporting] = useState<string | null>(null)
  const [reason, setReason] = useState<Reason | null>(null)
  const [error, setError] = useState("")
  const [info, setInfo] = useState("")
  const [busy, setBusy] = useState(false)
  const [refresh, setRefresh] = useState(0)
  const flight = useRef(false)
  const submission = useRef<{ id: string; body: string; parentId: string | null } | null>(null)
  useEffect(() => {
    const ctrl = new AbortController()
    setError(""); setFeed(null); setMine(null)
    const operation = section === "mine" ? request("mine", {}, ctrl.signal) : request("list", { parentId }, ctrl.signal)
    void operation.then(raw => {
      if (ctrl.signal.aborted) return
      if (!raw || typeof raw !== "object" || !("posts" in raw) || !Array.isArray(raw.posts))
        throw new Error("Couldn’t load Anonymous Talk.")
      if (section === "mine") setMine(raw.posts as OwnPost[])
      else setFeed(raw as Feed)
    }).catch(e => { if (!ctrl.signal.aborted) setError(errorText(e)) })
    return () => ctrl.abort()
  }, [request, section, parentId, refresh])

  function navigate(tab: "feed" | "mine", thread: string | null = null) {
    setSection(tab); setParent(thread); setCompose(false); setReporting(null); setReason(null); setInfo("")
    if (thread !== parentId) { setBody(""); submission.current = null }
  }
  async function run(work: () => Promise<void>) {
    if (flight.current) return
    flight.current = true; setBusy(true); setInfo(""); setError("")
    try { await work() } catch (e) { setError(errorText(e)) }
    finally { flight.current = false; setBusy(false) }
  }
  function post(value: Post, open: boolean, state?: OwnPost["state"], withdrawn?: boolean) {
    return <View key={value.id} style={s.card}>
      <Text style={s.label}>{withdrawn ? "Withdrawn by you" : state ? submissionStatus[state] : "Anonymous student"}</Text>
      <Text style={s.muted}>{date(value.createdAt)}</Text>
      <Text selectable style={s.copy}>{value.body}</Text>
      {!state && <View style={s.actions}>
        {open && <Button label="Read or reply" disabled={busy} onPress={() => navigate("feed", value.id)}/>}
        <Button label="Report" disabled={busy} onPress={() => { setReporting(value.id); setReason(null) }}/>
      </View>}
      {state === "pending" && <Button label="Withdraw submission" disabled={busy} onPress={() =>
        Alert.alert("Withdraw this submission?", "Staff will no longer be able to publish it.",
          [{ text: "Keep it", style: "cancel" }, { text: "Withdraw", style: "destructive", onPress: () => void run(async () => {
            await request("withdraw", { postId: value.id })
            setMine(current => current?.map(item => item.id === value.id ? { ...item, state: "removed", withdrawn: true } : item) ?? null)
            setInfo("Submission withdrawn.")
          }) }])}/>}
      {reporting === value.id && <View style={s.stack}>
        <Text style={s.label}>Why are you reporting this?</Text>
        {reasons.map(([id, title]) => <Button key={id} label={title} solid={reason === id} disabled={busy} onPress={() => setReason(id)}/>)}
        <Button label="Send report" solid disabled={busy || !reason} onPress={() => {
          if (!reason) return
          void run(async () => {
            await request("report", { postId: value.id, reason })
            setReporting(null); setReason(null); setInfo("Report sent for staff review.")
          })
        }}/>
        <Button label="Cancel" disabled={busy} onPress={() => { setReporting(null); setReason(null) }}/>
      </View>}
    </View>
  }
  return <ScrollView style={s.root} contentContainerStyle={s.body} keyboardShouldPersistTaps="handled">
    <Button label="Back to Tobix Talk" disabled={busy} onPress={onBack}/>
    <FeatureHeader icon="message-text-outline" title="Anonymous Tobix Talk"
      description="Your name is hidden from other students. Posts and replies appear after staff approval."/>
    <View style={s.actions}>
      <Button label="Discussions" solid={section === "feed"} disabled={busy} onPress={() => navigate("feed")}/>
      <Button label="My submissions" solid={section === "mine"} disabled={busy} onPress={() => navigate("mine")}/>
    </View>
    {!!error && <View style={s.card}>
      <Text accessibilityLiveRegion="polite" style={s.copy}>{error}</Text>
      <Button label="Refresh" disabled={busy} onPress={() => setRefresh(n => n + 1)}/>
    </View>}
    {!!info && <Text accessibilityLiveRegion="polite" style={s.copy}>{info}</Text>}
    {section === "mine" && (mine ? mine.length ? mine.map(item => post(item, false, item.state, item.withdrawn))
      : <FeatureStatus title="No submissions yet" description="Posts and replies you send for review will appear here."/> : !error && <Text style={s.muted}>Loading your submissions…</Text>)}
    {section === "feed" && (feed ? <>
      {feed.thread && <><Button label="Back to discussions" disabled={busy} onPress={() => navigate("feed")}/>{post(feed.thread,false)}</>}
      {!compose&&<Button label={body.trim()?"Continue writing":feed.thread?"Write a reply":"Start a discussion"} icon="pencil-outline" solid disabled={busy} onPress={()=>setCompose(true)}/>}
      {compose&&<View style={s.card}>
        <Text style={s.label}>{feed.thread ? "Write an anonymous reply" : "Start an anonymous discussion"}</Text>
        <Text style={s.muted}>Keep names, contact details and links out of your message. Staff can privately associate submissions with your account for abuse prevention.</Text>
        <TextInput accessibilityLabel="Anonymous message" autoFocus value={body} onChangeText={setBody} editable={!busy}
          multiline maxLength={800} placeholder="Write your message…" placeholderTextColor={colors.muted} style={s.input}/>
        <Text style={s.muted}>{body.trim().length < 8 ? "Write at least 8 characters." : body.length + "/800 characters"}</Text>
        <Button label="Send for review" solid disabled={busy || body.trim().length < 8} onPress={() => void run(async () => {
          const text = body.trim()
          const previous = submission.current
          const current = previous?.body === text && previous.parentId === parentId
            ? previous : { id: newRequestId(), body: text, parentId }
          submission.current = current
          const result = await request("submit", { body: text, parentId, requestId: current.id }) as { state?: string }
          if (!result?.state) throw new Error("Submission was not confirmed")
          submission.current = null
          navigate("mine")
          setBody(""); setRefresh(value => value + 1)
          setInfo(result.state === "pending" ? "Sent for staff review." : "Submission found. Its current status is shown below.")
        })}/>
        <Button label="Cancel writing" disabled={busy} onPress={()=>setCompose(false)}/>
      </View>}
      {!!info && <Button label="Check my submissions" disabled={busy} onPress={() => navigate("mine")}/>}
      {feed.posts.length ? feed.posts.map(item => post(item, !feed.thread))
        : <FeatureStatus title={feed.thread?"No approved replies yet":"No approved discussions yet"}/>}
      {feed.nextOffset !== null && <Button label="Load more" disabled={busy} onPress={() => void run(async () => {
        const next = await request("list", { parentId, offset: feed.nextOffset }) as Feed
        if (!next || !Array.isArray(next.posts)) throw new Error("Couldn’t load more discussions.")
        setFeed({ ...next, posts: [...new Map([...feed.posts,...next.posts].map(item => [item.id,item])).values()] })
      })}/>}
    </> : !error && <Text style={s.muted}>Loading discussions…</Text>)}
  </ScrollView>
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg }, body: { padding: 18, gap: 14 },
  label: { color: colors.ink, fontSize: 16, fontWeight: "700" },
  copy: { color: colors.ink, fontSize: 15, lineHeight: 22 },
  muted: { color: colors.muted, fontSize: 13, lineHeight: 20 },
  card: { gap: 10, padding: 14, borderColor: colors.line, borderWidth: 1, borderRadius: 18, backgroundColor: colors.panel },
  input: { minHeight: 120, borderRadius: 12, borderWidth: 1, borderColor: colors.line,
    padding: 12, color: colors.ink, textAlignVertical: "top" },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  stack: { gap: 8 },
})
