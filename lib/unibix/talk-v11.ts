import "server-only"
import type { createServiceClient } from "@/lib/supabase/service"
import { uidPattern, type MobileIdentity } from "./identity"

type Db=ReturnType<typeof createServiceClient>
type Owner={id:string;name:string|null;auth_user_id:string|null}
export type TalkAction="talk-feed"|"talk-thread"|"talk-like"|"talk-comment"
export const isTalkAction=(a:string):a is TalkAction=>["talk-feed","talk-thread","talk-like","talk-comment"].includes(a)
type Post={id:string;slug:string;title:string;body:string;category:string;is_pinned:boolean;created_at:string;like_count:number;comment_count:number}
type Comment={id:string;post_id:string;parent_comment_id:string|null;body:string;display_name:string;is_tobix_reply:boolean;created_at:string;like_count:number}
const postFields="id,slug,title,body,category,is_pinned,created_at,like_count,comment_count"
const commentFields="id,post_id,parent_comment_id,body,display_name,is_tobix_reply,created_at,like_count"
const size=20,headers={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}
const send=(v:unknown,status=200)=>Response.json(v,{status,headers})
const invalid=()=>send({error:"Invalid discussion request."},400)
const missing=()=>send({error:"This discussion is no longer available."},404)
const unavailable=()=>send({error:"Could not update the discussion. Try again."},503)
const uuid=(v:unknown):v is string=>typeof v==="string"&&uidPattern.test(v)
const strip=(v:string)=>v.replace(/<\/?(?:p|br|div|li|h[1-6])\b[^>]*>/gi,"\n").replace(/<[^>]*>/g,"").replace(/&(amp|nbsp|lt|gt|quot|#39);/g,(_,k:string)=>({"amp":"&","nbsp":" ","lt":"<","gt":">","quot":"\"","#39":"'"}[k]??"")).replace(/\n{3,}/g,"\n\n").trim()
const page=(rows:unknown[],offset:number)=>rows.length>size?offset+size:null
const postCard=(r:Post,liked:boolean,full=false)=>({id:r.id,slug:r.slug,title:r.title,body:strip(r.body).slice(0,full?12000:240),category:r.category,pinned:r.is_pinned,createdAt:r.created_at,likeCount:r.like_count,commentCount:r.comment_count,liked})
const commentCard=(r:Comment,liked:boolean)=>({id:r.id,parent:r.parent_comment_id,body:r.body,name:r.display_name,staff:r.is_tobix_reply,createdAt:r.created_at,likeCount:r.like_count,liked})
async function takeTalkWrite(db:Db,uid:string){
  const quota=await db.rpc("unibix_talk_take",{p_owner:uid})
  if(quota.error||typeof quota.data!=="boolean")return unavailable()
  if(!quota.data)return send({error:"You’ve made several discussion updates. Wait a minute and try again."},429)
  return null
}
export async function talkApi(db:Db,identity:MobileIdentity,owner:Owner,action:TalkAction,payload:Record<string,unknown>):Promise<Response>{
  if(!uuid(identity.userId)||owner.auth_user_id!==identity.userId)return send({error:"Sign in to your campus account."},403)
  const uid=identity.userId,writes=process.env.UNIBIX_TALK_NATIVE_WRITES==="1"
  const offset=payload.p_offset??0
  if(typeof offset!=="number"||!Number.isSafeInteger(offset)||offset<0||offset>20_000)return invalid()
  if((action==="talk-comment"||action==="talk-like")&&!writes)return send({error:"Comments and likes are temporarily read-only in UniBix."},403)
  if(action==="talk-feed"){
    const q=await db.from("talk_posts").select(postFields).eq("is_published",true).order("is_pinned",{ascending:false}).order("created_at",{ascending:false}).order("id",{ascending:false}).range(offset,offset+size)
    if(q.error)return unavailable()
    const rows=(q.data??[]) as Post[]
    const active=new Set<string>()
    if(rows.length&&writes){
      const votes=await db.from("talk_likes").select("post_id").eq("user_id",uid).in("post_id",rows.map(p=>p.id))
      if(votes.error)return unavailable()
      for(const r of votes.data??[])active.add(r.post_id)
    }
    return send({items:rows.slice(0,size).map(r=>postCard(r,active.has(r.id))),nextOffset:page(rows,offset),writes})
  }
  const postId=payload.p_post,slug=payload.p_slug
  const bySlug=action==="talk-thread"&&postId==null&&typeof slug==="string"&&/^[a-z0-9][a-z0-9-]{0,119}$/.test(slug)
  if(!uuid(postId)&&!bySlug)return invalid()
  const post=await db.from("talk_posts").select(postFields).eq(bySlug?"slug":"id",bySlug?slug:postId).eq("is_published",true).maybeSingle()
  if(post.error)return unavailable()
  if(!post.data)return missing()
  const pid=post.data.id
  if(action==="talk-thread"){
    const q=await db.from("talk_comments").select(commentFields).eq("post_id",pid).eq("is_hidden",false).order("created_at",{ascending:true}).order("id",{ascending:true}).range(offset,offset+size)
    if(q.error)return unavailable()
    const rows=(q.data??[]) as Comment[]
    const active=new Set<string>()
    let postLiked=false
    if(writes){
      const vote=await db.from("talk_likes").select("id").eq("user_id",uid).eq("post_id",pid).maybeSingle()
      if(vote.error)return unavailable()
      postLiked=Boolean(vote.data)
      if(rows.length){
        const votes=await db.from("talk_likes").select("comment_id").eq("user_id",uid).in("comment_id",rows.map(c=>c.id))
        if(votes.error)return unavailable()
        for(const r of votes.data??[])active.add(r.comment_id)
      }
    }
    return send({post:postCard(post.data,postLiked,true),items:rows.slice(0,size).map(c=>commentCard(c,active.has(c.id))),nextOffset:page(rows,offset),writes})
  }
  const target=action==="talk-like"?payload.p_comment:payload.p_parent
  if(target!=null){
    if(!uuid(target))return invalid()
    const hit=await db.from("talk_comments").select("id").eq("post_id",pid).eq("id",target).eq("is_hidden",false).maybeSingle()
    if(hit.error)return unavailable()
    if(!hit.data)return missing()
  }
  if(action==="talk-like"){
    if(typeof payload.p_liked!=="boolean")return invalid()
    const limited=await takeTalkWrite(db,uid)
    if(limited)return limited
    const key=target!=null?"comment_id":"post_id",value=target??pid
    if(payload.p_liked){
      const q=await db.from("talk_likes").insert({user_id:uid,[key]:value})
      if(q.error&&q.error.code!=="23505")return unavailable()
    }else{
      const q=await db.from("talk_likes").delete().eq("user_id",uid).eq(key,value)
      if(q.error)return unavailable()
    }
    const q=target!=null
      ?await db.from("talk_comments").select("like_count").eq("id",target).eq("post_id",pid).eq("is_hidden",false).maybeSingle()
      :await db.from("talk_posts").select("like_count").eq("id",pid).eq("is_published",true).maybeSingle()
    if(q.error)return unavailable()
    if(!q.data)return missing()
    return send({liked:payload.p_liked,likeCount:q.data.like_count})
  }
  const body=typeof payload.p_body==="string"?payload.p_body.trim():"",request=payload.p_request
  if(!body||body.length>2000||!uuid(request))return invalid()
  const limited=await takeTalkWrite(db,uid)
  if(limited)return limited
  const display=(owner.name??"").replace(/[\u0000-\u001f\u007f]/g,"").trim().slice(0,70)||"Campus member"
  const insert=await db.from("talk_comments").insert({id:request,post_id:pid,parent_comment_id:target??null,user_id:uid,display_name:display,body})
  if(insert.error&&insert.error.code!=="23505")return unavailable()
  const stored=await db.from("talk_comments").select(commentFields).eq("id",request).eq("user_id",uid).eq("post_id",pid).eq("is_hidden",false).maybeSingle()
  if(stored.error)return unavailable()
  if(!stored.data||stored.data.body!==body||stored.data.parent_comment_id!==(target??null))return send({error:"This message could not be shown in the discussion."},409)
  return send({comment:commentCard(stored.data,false)},insert.error?200:201)
}
