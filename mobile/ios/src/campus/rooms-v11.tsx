import { RichText } from "../ui-rich-text"
import {useEffect,useMemo,useRef,useState,type ComponentRef,type RefObject} from "react"
import {useSavedItems} from "./saved-items"
import {Button as Choice} from "../ui"
import {Modal,Image, Platform, Pressable, RefreshControl, requireNativeComponent, ScrollView, StyleSheet, Text, TextInput, View, type ViewProps} from "react-native"
import {WebView} from "react-native-webview"
import { colors, surface, type } from "../theme"
import {Icon} from "../ui"
import {UnibixLoader} from "../unibix-loader"
import {ScreenHeading} from "./dashboard"
import {CampusScreenMotion} from "./screen-motion"
import {RoomRequestForm} from "./rooms-request"
import {RoomReviews, type RoomReviewRequest} from "../room-reviews"
import type {CampusSummary,CampusDetail,CampusContentTransport} from "./content-screen"
import {filterRooms,parseRoomsExtras,roomVideoUrl,type RoomsExtras} from "./rooms-model"

type Row = CampusSummary & RoomsExtras
type Detail = CampusDetail & RoomsExtras
const InlineVideo = Platform.OS === "android"
  ? requireNativeComponent<ViewProps & {listingId:string}>("UnibixRoomVideo")
  : null
function ListingVideo({listingId}:{listingId:string}) {
  const [retry,setRetry]=useState(0)
  const [failed,setFailed]=useState(false)
  const videoUrl = roomVideoUrl(listingId)
  if (!videoUrl || (!InlineVideo && Platform.OS !== "ios")) return null
  const inlineUrl = videoUrl + "?inline=1"
  return <View style={s.videoSection}>
    <View style={s.row}>
      <Text accessibilityRole="header" style={s.title}>Video tour</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Reload video tour" onPress={()=>{setFailed(false);setRetry(n=>n+1)}} style={s.back}><Text style={s.link}>Reload video</Text></Pressable>
    </View>
    <View style={s.videoFrame}>
      {InlineVideo ? <InlineVideo key={retry} listingId={listingId} style={s.video}/> : failed
        ? <Text style={s.help}>Couldn’t load the video tour. Tap Reload video to try again.</Text>
        : <WebView key={retry} source={{uri:inlineUrl}} style={s.video}
          originWhitelist={["*"]} onShouldStartLoadWithRequest={request=>{
            if (request.isTopFrame) return request.url === inlineUrl
            try {
              const origin = new URL(request.url).origin
              return origin === "https://www.youtube-nocookie.com" || origin === "https://player.vimeo.com"
            } catch { return false }
          }}
          allowsInlineMediaPlayback mediaPlaybackRequiresUserAction
          setSupportMultipleWindows={false} javaScriptCanOpenWindowsAutomatically={false}
          sharedCookiesEnabled={false} thirdPartyCookiesEnabled={false}
          onError={()=>setFailed(true)} onHttpError={()=>setFailed(true)}/>}
    </View>
  </View>
}
function priceLine(x:RoomsExtras) {
  const ngn = (n:number) => "₦"+n.toLocaleString("en-NG")
  return x.priceFrom ? x.priceTo && x.priceTo > x.priceFrom ? ngn(x.priceFrom)+" – "+ngn(x.priceTo) : ngn(x.priceFrom) : null
}

type ListingAction=(listing:{id:string;title:string})=>void
export function RoomsV11({transport,onBackSection,onPayments,onRoommates,onRequestBooking,onReport,reviewRequest,active=true,backRef}:{transport:CampusContentTransport;onBackSection?:()=>void;onPayments?:()=>void;onRoommates?:()=>void;onRequestBooking?:ListingAction;onReport?:ListingAction;reviewRequest?:RoomReviewRequest;active?:boolean;backRef?:RefObject<(()=>boolean)|null>}) {
  const [rows,setRows] = useState<Row[]|null>(null)
  const [detail,setDetail] = useState<Detail|null>(null)
  const [selected,setSelected] = useState<string|null>(null)
  const [reload,setReload] = useState(0)
  const [error,setError] = useState(false)
  const saved=useSavedItems("rooms")
  const [zoom,expand]=useState(false)
  const [photoIndex,setPhotoIndex] = useState(0)
  const [failedPhoto,setFailedPhoto] = useState<string|null>(null)
  const [search,setSearch] = useState("")
  const [kind,setKind] = useState("")
  const [budget,setBudget] = useState("")
  const [area,setArea] = useState("")
  const [amenity,setAmenity] = useState("")
  const [campus,setCampus] = useState("")
  const [sort,setSort] = useState("recommended")
  const [videoOnly,setVideoOnly] = useState(false)
  const [filters,setFilters] = useState(false)
  const [requesting,setRequesting] = useState(false)
  const [refreshing,setRefreshing] = useState(false)
  const [requestSending,setRequestSending] = useState(false)
  const listScroll=useRef(0), restoreScroll=useRef(false), scroll=useRef<ComponentRef<typeof ScrollView>|null>(null)
  const backToList=()=>{restoreScroll.current=true;setSelected(null);setRequesting(false)}
  const clearFilters=()=>{setSearch("");setKind("");setArea("");setAmenity("");setCampus("");setSort("recommended");setVideoOnly(false);setBudget("")}
  const options=useMemo(()=>{
    const unique=(values:(string|undefined)[])=>[...new Set(values.filter((x):x is string=>!!x))].sort()
    return {types:unique((rows??[]).map(x=>x.roomType??x.label)),areas:unique((rows??[]).map(x=>x.area)),hasCampus:(rows??[]).some(x=>x.campus),amenities:unique((rows??[]).flatMap(x=>x.amenities??[]))}
  },[rows])
  const activeFilters=!!(kind||area||campus||amenity||budget||search||videoOnly||sort!=="recommended")
  const max = Number(budget)
  const visible = filterRooms((rows??[]).filter(x=>!saved.only||saved.has(x.id)),{search,kind,area,campus,amenity,videoOnly,sort,maximum:max>0?max:undefined})
  const chosen = detail?.id === selected ? detail : null
  const images = chosen?.photoUrls??[]
  const activePhoto = images[photoIndex]
  const video = chosen?.hasVideo ? roomVideoUrl(chosen.id) : null

  useEffect(()=>{
    if(!backRef||!active)return
    const goBack=()=>{
      if(requesting){if(!requestSending)backToList();return true}
      if(selected){backToList();return true}
      return false
    }
    backRef.current=goBack
    return()=>{if(backRef.current===goBack)backRef.current=null}
  },[active,backRef,requesting,requestSending,selected])

  useEffect(()=>{
    const controller = new AbortController()
    setError(false)
    if (selected) {
      setDetail(null);setPhotoIndex(0);setFailedPhoto(null)
      void transport.detail("housing",selected,controller.signal).then(x=>{
        if(!controller.signal.aborted) setDetail({...x,...parseRoomsExtras(x)})
      },()=>{if(!controller.signal.aborted)setError(true)})
    } else if (!rows || reload > 0) {
      setRefreshing(reload>0)
      void transport.list("housing",controller.signal).then(x=>{
        if (!controller.signal.aborted) setRows(x.map(row=>({...row,...parseRoomsExtras(row)})))
      },()=>{if(!controller.signal.aborted)setError(true)}).finally(()=>{if(!controller.signal.aborted)setRefreshing(false)})
    }
    return ()=>controller.abort()
    // Cached list is reused on back; loading again is explicit via reload.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[selected,transport,reload])

  const chip=(label:string,isSelected:boolean,change:()=>void)=><Pressable key={label} accessibilityRole="button" accessibilityState={{selected:isSelected}} onPress={change} style={[s.pill,isSelected&&s.pillOn]}><Text style={isSelected?s.link:s.help}>{label}</Text></Pressable>
  const scene=requesting?"request":selected??"list"
  return <CampusScreenMotion scene={scene} visible={active} style={{flex:1}}>
  <ScrollView key={scene} ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={s.body}
    scrollEventThrottle={32} onScroll={scene==="list"?e=>{if(!restoreScroll.current)listScroll.current=e.nativeEvent.contentOffset.y}:undefined}
    onContentSizeChange={scene==="list"?()=>{
      if(!restoreScroll.current)return
      const target=listScroll.current
      restoreScroll.current=false
      if(target>0)scroll.current?.scrollTo({y:target,animated:false})
    }:undefined}
    refreshControl={!selected&&!requesting?<RefreshControl refreshing={refreshing} onRefresh={()=>setReload(n=>n+1)} tintColor={colors.cyan} colors={[colors.cyan]}/>:undefined}>
    {(requesting||selected||onBackSection)&&<Pressable onPress={requesting||selected?backToList:onBackSection} disabled={requestSending} accessibilityRole="button" style={s.back}><Icon name="arrow-left" color={colors.cyan} size={18}/><Text style={s.link}>{selected||requesting?"All accommodation":"Around campus"}</Text></Pressable>}
    {requesting?<RoomRequestForm onDone={backToList} onSendingChange={setRequestSending}/>:<>
    <ScreenHeading overline={selected?"ACCOMMODATION":"TOBIXFUOYE"} title={chosen?.title??"Accommodation"} icon="home-search-outline"/>
    {!selected&&<View style={s.chips}>
      <Pressable onPress={()=>setRequesting(true)} accessibilityRole="button" style={[s.pill,s.pillOn]}><Text style={s.link}>Request a room</Text></Pressable>
      {onPayments&&<Pressable onPress={onPayments} accessibilityRole="button" style={s.pill}><Text style={s.link}>My bookings &amp; payments</Text></Pressable>}
      {onRoommates&&<Pressable onPress={onRoommates} accessibilityRole="button" style={s.pill}><Text style={s.link}>Find a roommate</Text></Pressable>}
    </View>}
    {error ? <View style={s.card}><Text style={s.help}>Couldn’t load {selected?"this listing":"available accommodation"}. Check your connection and try again.</Text><Pressable style={s.back} accessibilityRole="button" onPress={()=>setReload(n=>n+1)}><Text style={s.link}>Try again</Text></Pressable></View>
    : selected&&!chosen||!selected&&!rows ? <UnibixLoader compact variant="media" label={selected?"Opening listing…":"Finding rooms…"} /> : null}
    {chosen&&<>
      <View style={s.card}>
        {activePhoto&&activePhoto!==failedPhoto ? <Image source={{uri:activePhoto}} resizeMode="cover" style={s.detailPhoto} onError={()=>setFailedPhoto(activePhoto)} accessibilityLabel={`Listing photo ${photoIndex+1} of ${images.length}`}/> : <View style={s.noPhoto}><Icon name="image-outline" size={25} color={colors.muted}/><Text style={s.help}>{activePhoto?"Photo unavailable":"No listing photos"}</Text></View>}
        {images.length>1&&<View style={s.row}><Pressable style={s.pill} accessibilityRole="button" disabled={photoIndex===0} onPress={()=>setPhotoIndex(n=>n-1)}><Text style={photoIndex===0?s.help:s.link}>Previous</Text></Pressable><Text style={s.help}>{photoIndex+1} of {images.length}</Text><Pressable style={s.pill} accessibilityRole="button" disabled={photoIndex>=images.length-1} onPress={()=>setPhotoIndex(n=>n+1)}><Text style={photoIndex>=images.length-1?s.help:s.link}>Next</Text></Pressable></View>}
        {activePhoto&&<Choice label="View full photo" onPress={()=>expand(true)}/>}
        {zoom&&active&&activePhoto&&<Modal visible onRequestClose={()=>expand(false)}>
          <View style={{flex:1,paddingVertical:52,paddingHorizontal:14,gap:10,backgroundColor:colors.bg}}>
            <Choice label="Close photo" onPress={()=>expand(false)}/>
            <Image source={{uri:activePhoto}} resizeMode="contain" style={{flex:1}}/>
            {images.length>1&&<Choice label={"Next photo · "+(photoIndex+1)+" / "+images.length} onPress={()=>setPhotoIndex(n=>(n+1)%images.length)}/>}
          </View>
        </Modal>}
        {saved.ready&&<Choice label={saved.has(chosen.id)?"Remove from saved":"Save this hostel"} onPress={()=>void saved.toggle(chosen.id)}/>}
        {video&&active&&<ListingVideo listingId={chosen.id}/>}
      </View>
      <View style={s.card}>
        {priceLine(chosen)&&<Text style={s.price}>{priceLine(chosen)} / year</Text>}
        {!!(chosen.area||chosen.roomType||chosen.label)&&<Text style={s.help}>{[chosen.area,chosen.roomType??chosen.label].filter(Boolean).join(" · ")}</Text>}
        {chosen.availableRooms!==undefined&&<Text style={s.help}>{chosen.availableRooms===0?"No rooms currently reported available":`${chosen.availableRooms} available`}</Text>}
        {!!chosen.amenities?.length&&<View style={s.chips}>{chosen.amenities.map(x=><View style={s.tag} key={x}><Text style={s.help}>{x}</Text></View>)}</View>}
        <RichText selectable text={chosen.body} style={s.copy}/>
        {onRequestBooking&&chosen.availableRooms!==0&&<Pressable accessibilityRole="button" onPress={()=>onRequestBooking({id:chosen.id,title:chosen.title})} style={[s.pill,s.pillOn]}><Text style={s.link}>Review rent &amp; request</Text></Pressable>}
      </View>
      {reviewRequest&&<RoomReviews key={chosen.id} listingId={chosen.id} request={reviewRequest}/>}
      {onReport&&<Pressable accessibilityRole="button" onPress={()=>onReport({id:chosen.id,title:chosen.title})} style={s.pill}><Text style={s.help}>Report this hostel privately</Text></Pressable>}
    </>}
    {!selected&&rows&&!error&&<>
      <Text style={s.help}>Browse available places around campus. Open a listing to see its photos and video tour when available.</Text>
      {rows.length>0&&<View style={s.card}>
        {saved.ready&&<Choice label={saved.only?"Show all hostels":"Saved hostels ("+saved.count+")"} solid={saved.only} onPress={()=>saved.filter(!saved.only)}/>}
        <TextInput value={search} onChangeText={setSearch} maxLength={100} accessibilityLabel="Search listings" placeholder="Search area or property" placeholderTextColor={colors.muted} style={s.input}/>
        {options.hasCampus&&<View style={s.chips}>
          {chip("All campuses",!campus,()=>setCampus(""))}{chip("Oye campus",campus==="oye",()=>setCampus("oye"))}{chip("Ikole campus",campus==="ikole",()=>setCampus("ikole"))}
        </View>}
        <View style={s.chips}>
          {chip(filters?"Hide filters":"More filters",filters,()=>setFilters(v=>!v))}
          {chip("Lowest rent",sort==="price",()=>setSort(v=>v==="price"?"recommended":"price"))}
          {chip("Video tours",videoOnly,()=>setVideoOnly(v=>!v))}
          {activeFilters&&<Pressable accessibilityRole="button" onPress={clearFilters} style={s.pill}><Text style={s.link}>Clear filters</Text></Pressable>}
        </View>
        {filters&&<>
          <TextInput value={budget} onChangeText={v=>setBudget(v.replace(/[^0-9]/g,"").slice(0,9))} keyboardType="number-pad" accessibilityLabel="Maximum starting price in naira" placeholder="Max starting rent (₦ / year)" placeholderTextColor={colors.muted} style={s.input}/>
          {!!options.areas.length&&<><Text style={s.title}>Area</Text><View style={s.chips}>{["",...options.areas].map(x=>chip(x||"All areas",area===x,()=>setArea(x)))}</View></>}
          {!!options.types.length&&<><Text style={s.title}>Room type</Text><View style={s.chips}>{["",...options.types].map(x=>chip(x||"All types",kind===x,()=>setKind(x)))}</View></>}
          {!!options.amenities.length&&<><Text style={s.title}>Amenities</Text><View style={s.chips}>{["",...options.amenities].map(x=>chip(x||"Any amenities",amenity===x,()=>setAmenity(x)))}</View></>}
        </>}
      </View>}
      <Text style={s.help} accessibilityLiveRegion="polite">{visible.length} {visible.length===1?"listing":"listings"} shown</Text>
      {!visible.length&&<View style={s.card}>
        <Text style={s.title}>{rows.length?"No listings match these filters.":"No available listings right now."}</Text>
        <Text style={s.help}>Tell TobixFuoye the area, room type and yearly rent that would work for you.</Text>
        <Pressable accessibilityRole="button" onPress={()=>setRequesting(true)} style={[s.pill,s.pillOn]}><Text style={s.link}>Request a room</Text></Pressable>
      </View>}
      {visible.map(row=><Pressable key={row.id} style={({pressed})=>[s.card,s.row,pressed&&{opacity:.7}]} accessibilityRole="button" onPress={()=>setSelected(row.id)}>
        {row.imageUrl&&<Image source={{uri:row.imageUrl}} style={s.thumbnail} accessibilityIgnoresInvertColors/>}
        <View style={{flex:1,gap:5}}>
          <Text style={s.title}>{row.title}</Text>
          {!!(row.area||row.roomType||row.label)&&<Text style={s.help}>{[row.area,row.roomType??row.label].filter(Boolean).join(" · ")}</Text>}
          {!!row.summary&&!row.area&&<Text style={s.help} numberOfLines={2}>{row.summary}</Text>}
          {priceLine(row)&&<Text style={s.price}>{priceLine(row)} / year</Text>}
          {row.availableRooms!==undefined&&<Text style={s.help}>{row.availableRooms>0?`${row.availableRooms} available`:"No rooms currently reported available"}</Text>}
          {!!row.amenities?.length&&<Text style={s.help} numberOfLines={2}>{row.amenities.slice(0,3).join(" · ")}</Text>}
          {row.hasVideo&&<Text style={s.link}>Video tour</Text>}
        </View>
        <Icon name="chevron-right" size={21} color={colors.muted}/>
      </Pressable>)}
    </>}
    </>}
  </ScrollView></CampusScreenMotion>
}

const s=StyleSheet.create({
  body:{width:"100%",maxWidth:620,alignSelf:"center",padding:18,gap:12},
  back:{minHeight:44,flexDirection:"row",gap:8,alignItems:"center",alignSelf:"flex-start"},
  card:{...surface.card,padding:16,gap:10},
  row:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",gap:8},chips:{flexDirection:"row",flexWrap:"wrap",gap:6},
  input:{minHeight:48,borderRadius:17,borderWidth:1,borderColor:colors.line,paddingHorizontal:13,color:colors.ink,backgroundColor:colors.bg},
  pill:{minHeight:44,paddingHorizontal:13,borderRadius:24,borderWidth:1,borderColor:colors.line,justifyContent:"center"},
  pillOn:{borderColor:colors.cyan,backgroundColor:colors.cyanDim},
  tag:{borderColor:colors.line,borderWidth:1,borderRadius:20,paddingHorizontal:9,paddingVertical:2},
  thumbnail:{width:65,height:65,borderRadius:14,backgroundColor:colors.panelUp},detailPhoto:{width:"100%",aspectRatio:1.5,borderRadius:16,backgroundColor:colors.panelUp},
  noPhoto:{minHeight:85,alignItems:"center",justifyContent:"center",gap:4},
  videoSection:{gap:5},videoFrame:{width:"100%",aspectRatio:16/9,borderRadius:16,overflow:"hidden",backgroundColor:colors.panelUp},video:{width:"100%",height:"100%"},
  title:{color:colors.ink,...type.cardTitle},copy:{color:colors.ink,fontSize:15,lineHeight:23},
  price:{color:colors.cyan,fontSize:15,fontWeight:"900"},link:{color:colors.cyan,fontWeight:"800"},help:{color:colors.muted,lineHeight:21},
})
