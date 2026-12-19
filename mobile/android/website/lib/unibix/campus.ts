import "server-only"
import type { createServiceClient } from "@/lib/supabase/service"
type DB=ReturnType<typeof createServiceClient>
const text=(x:unknown,n:number)=>String(x??"").replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi,"").replace(/<\/?(?:p|br|li|div)\b[^>]*>/gi,"\n")
    .replace(/<[^>]*>/g,"").replace(/&nbsp;/g," ").replace(/&amp;/g,"&").trim().slice(0,n)
const site="https://tobixfuoye.com.ng"
const uuid=/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
const mediaId=(path:string)=>path.startsWith("/api/media/")&&uuid.test(path.slice(11)) ? path.slice(11).toLowerCase() : null
function readUrl(value:unknown) {
  if(typeof value!=="string" || value.length>512 || /[\x00-\x20\\]/.test(value))return null
  try {
    const u=new URL(value,site)
    return u.protocol==="https:"&&!u.port&&!u.username&&!u.password?u:null
  } catch{return null}
}
function assetId(value:unknown){
  const u=readUrl(value)
  return u&&u.origin===site&&!u.search&&!u.hash?mediaId(u.pathname):null
}
export function roomEmbed(value:unknown) {
  // Mirror website's known embed providers, but never render arbitrary hosts or pasted embed markup.
  const u=readUrl(value)
  if(!u)return null
  if(["youtu.be","youtube.com","www.youtube.com","m.youtube.com","youtube-nocookie.com","www.youtube-nocookie.com"].includes(u.hostname)){
    const id=u.hostname==="youtu.be"?u.pathname.slice(1):u.pathname==="/watch"?u.searchParams.get("v"):u.pathname.match(/^\/(?:embed|shorts)\/([\w-]+)\/?$/)?.[1]
    if(typeof id==="string"&&/^[A-Za-z0-9_-]{11}$/.test(id))return `https://www.youtube-nocookie.com/embed/${id}`
  }
  if(["vimeo.com","www.vimeo.com","player.vimeo.com"].includes(u.hostname)){
    const id=u.pathname.match(/^\/(?:video\/)?([0-9]{1,16})\/?$/)?.[1]
    if(id)return `https://player.vimeo.com/video/${id}`
  }
  return null
}
async function approvedAssets(db:DB, ids:string[]){
  if(!ids.length)return new Map<string,string>()
  const {data,error}=await db.from("media_assets").select("id,mime_type").in("id",ids)
    .eq("visibility","public").eq("status","ready")
  return new Map<string,string>(error?[]:(data??[]).map(x=>[x.id,x.mime_type]))
}
const assetUrl=(id:string)=>`${site}/api/media/${id}`
const image=(m:Map<string,string>,id:string)=>/^image\/(?:jpeg|png|webp|avif|gif)$/i.test(m.get(id)??"")
const video=(m:Map<string,string>,id:string)=>/^video\/(?:mp4|webm|quicktime|x-m4v)$/i.test(m.get(id)??"")
const naira=(x:unknown)=>{const p=Number(x);return Number.isFinite(p)&&p>0&&p<=100_000_000?p:undefined}

export async function roomVideo(db:DB,id:string){
  if(!uuid.test(id))return null
  const {data,error}=await db.from("accommodations").select("name,video_url")
    .eq("is_available",true).eq("id",id).maybeSingle()
  if(error || !data)return null
  const name=text(data.name,220)||"Accommodation"
  const embed=roomEmbed(data.video_url)
  if(embed)return {name,embed,url:null}
  const media=assetId(data.video_url)
  if(!media || !video(await approvedAssets(db,[media]),media))return null
  return {name,embed:null,url:assetUrl(media)}
}

export async function campus(db:DB,section:"news"|"talk"|"housing",id?:string){
  if(section==="housing"){
    let q=db.from("accommodations").select("id,name,type,location,min_price,max_price,description,image_url,image_urls,video_url,campus,amenities,rooms_available")
      .eq("is_available",true).order("created_at",{ascending:false}).limit(id?1:40)
    if(id)q=q.eq("id",id)
    const {data,error}=await q
    if(error)throw error
    const records=(data??[]).map(x=>{
      const photos=[x.image_url,...(Array.isArray(x.image_urls)?x.image_urls:[])].map(assetId)
        .filter((i):i is string=>i!==null).slice(0,8)
      return {x,photos,videoId:assetId(x.video_url)}
    })
    const assets=await approvedAssets(db,[...new Set(records.flatMap(r=>[...r.photos,...(r.videoId?[r.videoId]:[])]))])
    const values=records.map(({x,photos,videoId})=>{
      const priceFrom=naira(x.min_price), priceTo=naira(x.max_price)
      const price=priceFrom?"₦"+priceFrom.toLocaleString("en-NG")+(priceTo&&priceTo>priceFrom?" – ₦"+priceTo.toLocaleString("en-NG"):" and up"):""
      const area=text(x.location,200), roomType=text(x.type,100)
      const summary=[area,price].filter(Boolean).join(" · ")||"See full listing on TobixFuoye."
      const campus=x.campus==="oye"||x.campus==="ikole"?x.campus:undefined
      const amenities=Array.isArray(x.amenities)?[...new Set(x.amenities.slice(0,16).map(v=>text(v,60)).filter(Boolean))]:[]
      const availableRooms=typeof x.rooms_available==="number"&&Number.isInteger(x.rooms_available)&&x.rooms_available>=0&&x.rooms_available<=10000?x.rooms_available:undefined
      const photoUrls=[...new Set(photos.filter(i=>image(assets,i)))].slice(0,id?8:1).map(assetUrl)
      return {id:x.id,title:text(x.name,220)||"Campus accommodation",summary,label:roomType,roomType,area,campus,amenities,availableRooms,priceFrom,priceTo,
        imageUrl:photoUrls[0],hasVideo:Boolean(roomEmbed(x.video_url)||(videoId&&video(assets,videoId))),
        ...(id?{body:text(x.description,29000)||summary,photoUrls}:{})}
    })
    return id?values[0]??null:values
  }
  let q=db.from("talk_posts").select("id,title,body,category").eq("is_published",true)
    .order("created_at",{ascending:false}).limit(id?1:40)
  if(section==="news")q=q.in("category",["admission","admissions","campus"])
  if(id)q=q.eq("id",id)
  const {data,error}=await q
  if(error)throw error
  const values=(data??[]).map(x=>({id:x.id,title:text(x.title,245)||"Campus update",label:text(x.category,100),
    summary:text(x.body,260)||"Read the campus post.",...(id?{body:text(x.body,29000)||"See this post on TobixFuoye."}:{})}))
  return id?values[0]??null:values
}

