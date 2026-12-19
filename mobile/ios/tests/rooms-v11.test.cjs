const {test}=require("node:test")
const assert=require("node:assert/strict")
const {readFileSync}=require("node:fs")
const ts=require("typescript")
const Module=require("node:module")
const {parseRoomsExtras,filterRooms,roomVideoUrl}=require("../src/campus/rooms-model.ts")
const {join}=require("node:path")
const restore=Module._load
const tsLoad=Module._extensions[".ts"]
Module._extensions[".ts"]=(m,file)=>m._compile(ts.transpileModule(readFileSync(file,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,file)
let service,launched=true
Module._load=function(spec,...args){
  if(spec==="server-only")return {}
  if(spec==="@/lib/unibix/campus")return restore.call(this,join(__dirname,"../website/lib/unibix/campus.ts"),...args)
  if(spec==="@/lib/unibix/launch-controls")return {launchEnabled:async feature=>feature==="accommodations"&&launched}
  if(spec==="@/lib/supabase/service")return {createServiceClient:()=>service}
  return restore.call(this,spec,...args)
}
const {campus,roomEmbed,roomVideo}=require("../website/lib/unibix/campus.ts")
const {GET}=require("../website/app/api/unibix/rooms/[id]/video/route.ts")
Module._load=restore
if(tsLoad)Module._extensions[".ts"]=tsLoad
else delete Module._extensions[".ts"]

const id="aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee"
const photoId="11111111-2222-3333-4444-555555555555"
const mediaOf=x=>`https://tobixfuoye.com.ng/api/media/${x}`
test("only public first-party media identifiers survive app parsing",()=>{
  const info=parseRoomsExtras({imageUrl:`${mediaOf(id)}?token=secret`,photoUrls:[mediaOf(photoId),mediaOf(photoId),"https://evil.test/api/media/"+id,"https://tobixfuoye.com.ng:123/api/media/"+id],hasVideo:true,priceFrom:"5"})
  assert.equal(info.imageUrl,mediaOf(photoId))
  assert.deepEqual(info.photoUrls,[mediaOf(photoId)])
  assert.equal(info.hasVideo,true)
  assert.equal(info.priceFrom,undefined)
  assert.equal(roomVideoUrl(id),`https://tobixfuoye.com.ng/api/unibix/rooms/${id}/video`)
  assert.equal(roomVideoUrl("https://evil.test/x"),null)
})

test("room filters respect area, actual type and starting price",()=>{
  const rows=[{id:"1",title:"A",summary:"",area:"Ikole",roomType:"Studio",priceFrom:100},{id:"2",title:"B",summary:"",area:"Oye",roomType:"Shared",priceFrom:80},{id:"3",title:"C",summary:""}]
  assert.deepEqual(filterRooms(rows,{search:"IKO"}).map(r=>r.id),["1"])
  assert.deepEqual(filterRooms(rows,{maximum:85}).map(r=>r.id),["2"])
  assert.deepEqual(filterRooms(rows,{kind:"Shared",search:"Ikole"}),[])
})

test("only known media embed hosts and canonical embeds survive",()=>{
 assert.equal(roomEmbed("https://www.youtube.com/watch?v=abcABC12_-3&ignored=1"),"https://www.youtube-nocookie.com/embed/abcABC12_-3")
 assert.equal(roomEmbed("https://player.vimeo.com/video/12345678?ignored=1"),"https://player.vimeo.com/video/12345678")
 assert.equal(roomEmbed("https://ytuser@youtube.com/watch?v=abcABC12_-3"),null)
 assert.equal(roomEmbed("https://youtube.com.evil.test/watch?v=abcABC12_-3"),null)
 assert.equal(roomEmbed("https://player.vimeo.com/video/abc"),null)
})

function database(rooms,media){
 const table={accommodations:rooms,media_assets:media}
 return {from(name){
   const conditions=[]
   let limit=Infinity
   const result=()=>({data:table[name].filter(x=>conditions.every(f=>f(x))).slice(0,limit),error:null})
   return {
     select(){return this},order(){return this},limit(n){limit=n;return this},
     eq(key,v){conditions.push(x=>x[key]===v);return this},
     in(key,list){conditions.push(x=>list.includes(x[key]));return this},
     maybeSingle(){const r=result();return Promise.resolve({...r,data:r.data[0]??null})},
     then(success,error){return Promise.resolve(result()).then(success,error)}
   }
 }}
}
test("backend exposes media only for available listings with public ready assets",async()=>{
 const listing={id,is_available:true,name:'Nice "<img src=x>" Room',location:"Ikole",type:"Studio",min_price:150000,
  image_urls:[mediaOf(id),mediaOf(photoId)],video_url:mediaOf(id)}
 const photo={id:photoId,status:"ready",visibility:"public",mime_type:"image/webp"}
 const clip={id,status:"ready",visibility:"public",mime_type:"video/mp4"}
 const db=database([listing],[clip,photo])
 const rows=await campus(db,"housing")
 assert.equal(rows[0].hasVideo,true)
 assert.equal(rows[0].imageUrl,mediaOf(photoId))
 assert.equal(rows[0].priceFrom,150000)
 assert.equal((await roomVideo(db,id)).url,mediaOf(id))
 assert.equal(await roomVideo(database([listing],[{...clip,visibility:"private"}]),id),null)
 assert.equal(await roomVideo(database([{...listing,is_available:false}],[clip]),id),null)
 service=db
 const playable=await GET(new Request("https://tobixfuoye.com.ng/test"),{params:Promise.resolve({id})})
 const body=await playable.text()
 assert.equal(playable.status,200)
 assert.match(body,/<video .*controls playsinline/)
 assert.doesNotMatch(body,/<img/)
 assert.match(playable.headers.get("content-security-policy"),/frame-ancestors 'none'/)
 service=database([],[clip])
 assert.equal((await GET(new Request("https://tobixfuoye.com.ng/test"),{params:Promise.resolve({id})})).status,404)
})

test("inline mode renders the validated MP4 and controls without website chrome or external navigation", async()=>{
  service=database([{id,name:"A safe listing",is_available:true,video_url:mediaOf(id)}],
    [{id,status:"ready",visibility:"public",mime_type:"video/mp4"}])
  const request=new Request(`https://tobixfuoye.com.ng/api/unibix/rooms/${id}/video?inline=1`)
  const response=await GET(request,{params:Promise.resolve({id})})
  assert.equal(response.status,200)
  const body=await response.text()
  assert.match(body,/<video .*controls playsinline preload="metadata"/)
  assert.match(body,/A safe listing · Video tour/)
  assert.doesNotMatch(body,/<a\b|<h1\b|<script\b|autoplay/i)
  assert.match(response.headers.get("content-security-policy"),/default-src 'none'/)
  assert.equal(response.headers.get("cache-control"),"private, no-store")
})
test("inline embeds are limited to known providers and do not open fullscreen windows",async()=>{
  service=database([{id,name:"Media tour",is_available:true,video_url:"https://youtu.be/abcABC12_-3"}],[])
  const inline=await GET(new Request("https://tobixfuoye.com.ng/test?inline=1"),{params:Promise.resolve({id})})
  const body=await inline.text()
  assert.match(body,/src="https:\/\/www\.youtube-nocookie\.com\/embed\/abcABC12_-3"/)
  assert.match(body,/sandbox="allow-scripts allow-same-origin allow-presentation"/)
  assert.doesNotMatch(body,/allowfullscreen|<a\b|autoplay/i)
  service=database([{id,name:"Unknown vendor",is_available:true,video_url:"https://example.com/iframe"}],[])
  const rejected=await GET(new Request("https://tobixfuoye.com.ng/test?inline=1"),{params:Promise.resolve({id})})
  assert.equal(rejected.status,404)
  assert.doesNotMatch(await rejected.text(),/<iframe\b|example\.com/)
})
test("paused Accommodations also hides direct video URLs",async()=>{
  launched=false
  try{
    service={from(){throw new Error("paused listings must not be read")}}
    const response=await GET(new Request("https://tobixfuoye.com.ng/test?inline=1"),{params:Promise.resolve({id})})
    assert.equal(response.status,404)
    assert.doesNotMatch(await response.text(),/<video |<iframe /)
  }finally{launched=true}
})
test("Android listing hosts the inline player with retry and no external browser",()=>{
  const screen=readFileSync(join(__dirname,"../src/campus/rooms-v11.tsx"),"utf8")
  const androidDir=join(__dirname,"../android/app/src/main/java/com/tobixtech/unibix/test")
  const native=readFileSync(join(androidDir,"RoomVideoPackage.kt"),"utf8")
  const app=readFileSync(join(androidDir,"MainApplication.kt"),"utf8")
  assert.match(screen,/requireNativeComponent<.*>\("UnibixRoomVideo"\)/)
  assert.match(screen,/video&&active&&<ListingVideo listingId=\{chosen.id\}/)
  assert.match(screen,/onPress=\{\(\)=>\{setFailed\(false\);setRetry/)
  assert.doesNotMatch(screen,/openBrowserAsync|Linking.openURL/)
  assert.match(app,/add\(RoomVideoPackage\(\)\)/)
  assert.match(native,/https:\/\/tobixfuoye\.com\.ng\/api\/unibix\/rooms\/\$it\/video\?inline=1/)
  assert.match(native,/request.isForMainFrame.*return next.toString\(\) != page/)
  assert.match(native,/allowFileAccess = false/)
  assert.match(native,/mediaPlaybackRequiresUserGesture = true/)
  assert.match(native,/player.destroy\(\)/)
})
