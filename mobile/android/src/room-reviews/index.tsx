import { useCallback, useEffect, useRef, useState } from "react"
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native"
import { colors } from "../theme"
import { Button, Icon } from "../ui"
import { UnibixLoader } from "../unibix-loader"
import { cleanRoomReview, parseRoomReviews, type RoomReview, type RoomReviewPage, type ReviewState } from "./model"

export type RoomReviewRequest = (action: "room-reviews-list" | "room-review-submit", body: Record<string,unknown>, signal?: AbortSignal) => Promise<unknown>

type Props = { listingId: string; request: RoomReviewRequest }
const scores = [1,2,3,4,5]
const statusCopy: Record<ReviewState,string> = {
  pending: "Your review is waiting for moderation.",
  approved: "Your review was approved.",
  rejected: "Your review was not approved and isn’t visible to other students.",
  hidden: "Your review is no longer visible to other students.",
}
const status = (error: unknown) => typeof error === "object" && error !== null && "status" in error ? error.status : null

export function RoomReviews({ listingId, request }: Props) {
  const [page,setPage] = useState<RoomReviewPage|null>(null)
  const [listingOwner,setListingOwner] = useState("")
  const [rating,setRating] = useState(0)
  const [draft,setDraft] = useState("")
  const [loading,setLoading] = useState(true)
  const [sending,setSending] = useState(false)
  const [error,setError] = useState("")
  const [notice,setNotice] = useState("")
  const list = useRef<AbortController|null>(null), submit = useRef<AbortController|null>(null)
  const epoch = useRef(0)

  const load = useCallback(async (offset: number) => {
    list.current?.abort()
    const c = new AbortController(); list.current = c
    const current = epoch.current
    setLoading(true); setError("")
    try {
      const value = parseRoomReviews(await request("room-reviews-list",{p_listing:listingId,p_offset:offset},c.signal))
      if (c.signal.aborted || current !== epoch.current) return
      if (!value) throw new Error("Unrecognised review response")
      setListingOwner(listingId)
      setPage(previous => offset && previous ? {
        ...value, items:[...new Map([...previous.items, ...value.items].map(item => [item.id,item])).values()],
      } : value)
    } catch {
      if (!c.signal.aborted && current === epoch.current) setError("Couldn’t load room reviews. Try again.")
    } finally { if (list.current === c && !c.signal.aborted && current === epoch.current) { list.current = null; setLoading(false) } }
  },[listingId,request])

  useEffect(() => {
    epoch.current++
    setPage(null); setListingOwner(""); setSending(false); setDraft(""); setRating(0); setNotice("")
    void load(0)
    return () => { ++epoch.current; list.current?.abort(); submit.current?.abort(); list.current = null; submit.current = null }
  },[load])

  async function send() {
    if (submit.current || !page?.eligible || listingOwner !== listingId) return
    const text = cleanRoomReview(draft)
    if (!text || !scores.includes(rating)) {
      setNotice("Choose a rating and use 10–500 characters, without personal contact details or links.")
      return
    }
    const c = new AbortController(); submit.current = c
    const current = epoch.current
    setSending(true); setNotice("")
    try {
      const result = await request("room-review-submit",{p_listing:listingId,p_rating:rating,p_body:text,p_confirm:true},c.signal)
      if (c.signal.aborted || current !== epoch.current) return
      if (!result || typeof result !== "object" || !("state" in result) || result.state !== "pending")
        throw new Error("Could not confirm moderation")
      setPage(v => v && ({...v,eligible:false,mine:{state:"pending",body:text,rating}}))
      setDraft(""); setRating(0)
      setNotice("Review sent. It isn’t visible to others until it’s approved.")
      void load(0)
    } catch (e) {
      if (c.signal.aborted || current !== epoch.current) return
      if (status(e) === 409) { setNotice("You may already have a review for this room."); void load(0) }
      else if (status(e) === 403) { setNotice("Only a verified paid booking for this room can post a review."); void load(0) }
      else setNotice("Couldn’t confirm your review. Your draft is still here.")
    } finally {
      if (submit.current === c && current === epoch.current) { submit.current = null; setSending(false) }
    }
  }

  const view = listingOwner === listingId ? page : null
  return <View style={s.card}>
    <View style={s.header}>
      <Icon name="star-outline" size={22} color={colors.cyan}/>
      <Text accessibilityRole="header" style={s.title}>Room reviews</Text>
    </View>
    <Text style={s.muted}>From students with verified paid bookings.</Text>
    {!!error && <View style={s.gap}><Text accessibilityRole="alert" style={s.muted}>{error}</Text>
      <Button label="Try again" disabled={loading} onPress={() => void load(0)}/></View>}
    {!view && loading && <UnibixLoader compact label="Loading room reviews…"/>}
    {view && <>
      <View style={s.summary}>
        <Icon name="star" size={20} color={colors.warning}/>
        <Text accessibilityLabel={view.summary.count ? `${view.summary.average} out of 5, ${view.summary.count} approved reviews` : "No approved reviews"} style={s.summaryText}>
          {view.summary.count ? `${view.summary.average.toFixed(1)} / 5 · ${view.summary.count} review${view.summary.count === 1 ? "" : "s"}` : "No approved reviews yet"}
        </Text>
      </View>
      {view.items.map(item => <ReviewCard key={item.id} item={item}/>)}
      {view.nextOffset !== null && <Button label={loading ? "Loading…" : "Show more reviews"} disabled={loading}
        onPress={() => { if (view.nextOffset !== null) void load(view.nextOffset) }}/>}
      {view.mine ? <View style={s.inner}>
        <Text accessibilityRole="header" style={s.subhead}>Your review</Text>
        <Text style={s.muted}>{statusCopy[view.mine.state]}</Text>
        <Stars value={view.mine.rating}/>
        <Text style={s.body}>{view.mine.body}</Text>
      </View> : view.eligible ? <View style={s.inner}>
        <Text accessibilityRole="header" style={s.subhead}>Rate this room</Text>
        <Text style={s.muted}>Share your experience. Approved reviews are shown without your name or booking details.</Text>
        <View accessibilityRole="radiogroup" style={s.picker}>
          {scores.map(value => <Pressable key={value} accessibilityRole="radio" accessibilityLabel={`${value} star${value===1?"":"s"}`}
            accessibilityState={{checked:rating===value,disabled:sending}} disabled={sending} style={s.star} onPress={() => {setRating(value);setNotice("")}}>
            <Icon name={value<=rating?"star":"star-outline"} size={25} color={value<=rating?colors.warning:colors.muted}/>
          </Pressable>)}
        </View>
        <TextInput value={draft} multiline maxLength={500} editable={!sending} accessibilityLabel="Write your room review"
          placeholder="What was your experience like?" placeholderTextColor={colors.muted} onChangeText={x=>{setDraft(x);setNotice("")}} style={s.input}/>
        <Text style={s.muted}>Don’t include names, phone numbers, emails or links. {draft.length}/500</Text>
        <Button solid label={sending?"Sending…":"Submit for moderation"} disabled={sending||!rating||draft.trim().length<10}
          onPress={() => { void send() }}/>
      </View> : <Text style={s.muted}>You can write one review after payment for this listing has been verified.</Text>}
      {!!notice && <Text accessibilityLiveRegion="polite" style={s.muted}>{notice}</Text>}
    </>}
  </View>
}

function Stars({value}:{value:number}) {
  return <View accessible accessibilityLabel={`${value} out of 5 stars`} style={s.stars}>
    {scores.map(i=><Icon key={i} name={i<=value?"star":"star-outline"} color={i<=value?colors.warning:colors.muted} size={16}/>)}
  </View>
}
function ReviewCard({item}:{item:RoomReview}) {
  const stamp = new Date(item.publishedAt).toLocaleDateString("en-NG",{day:"numeric",month:"short",year:"numeric"})
  return <View style={s.inner}>
    <View style={s.meta}><Stars value={item.rating}/><Text style={s.muted}>{stamp}</Text></View>
    <Text style={s.subhead}>Verified booking</Text>
    <Text selectable style={s.body}>{item.body}</Text>
  </View>
}

const s = StyleSheet.create({
  card:{backgroundColor:colors.panel,borderColor:colors.line,borderWidth:1,borderRadius:18,padding:14,gap:10},
  gap:{gap:8},
  header:{flexDirection:"row",alignItems:"center",gap:8},
  title:{color:colors.ink,fontSize:19,fontWeight:"900"},
  subhead:{color:colors.ink,fontSize:14,fontWeight:"800"},
  muted:{color:colors.muted,fontSize:13,lineHeight:18},
  body:{color:colors.ink,fontSize:14,lineHeight:21},
  summary:{flexDirection:"row",alignItems:"center",gap:7},
  summaryText:{color:colors.cyan,fontSize:14,fontWeight:"800"},
  inner:{borderColor:colors.line,borderWidth:1,borderRadius:14,padding:12,gap:7,backgroundColor:colors.panelUp},
  meta:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:5},
  stars:{flexDirection:"row",gap:2},
  picker:{flexDirection:"row",flexWrap:"wrap"},
  star:{width:44,height:44,justifyContent:"center",alignItems:"center"},
  input:{minHeight:84,maxHeight:170,paddingHorizontal:10,paddingVertical:9,textAlignVertical:"top",
    color:colors.ink,backgroundColor:colors.panel,borderColor:colors.line,borderWidth:1,borderRadius:12,fontSize:14},
})
