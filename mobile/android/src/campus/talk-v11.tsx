import { newRequestId as requestId } from "./request-id"
import {Share} from "react-native"
import {shareUrl} from "../share/model"
import { useEffect, useRef, useState, type ComponentRef } from "react"
import { openBrowserAsync } from "expo-web-browser"
import { BackHandler, Keyboard, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native"
import { colors } from "../theme"
import { Icon } from "../ui"
import { RichText } from "../ui-rich-text"
import { UnibixLoader } from "../unibix-loader"
import { ScreenHeading } from "./dashboard"
import { talkBlocks, talkExcerpt, type TalkInline } from "./talk-format"

export type TalkAction="talk-feed"|"talk-thread"|"talk-like"|"talk-comment"
export type TalkRequest=(action:TalkAction,payload:Record<string,unknown>,signal?:AbortSignal)=>Promise<unknown>
type Count={liked:boolean;likeCount:number}
type Post=Count&{id:string;slug:string;title:string;body:string;category:string;pinned:boolean;createdAt:string;commentCount:number}
type Comment=Count&{id:string;parent:string|null;body:string;name:string;staff:boolean;createdAt:string}
type List={items:Post[];nextOffset:number|null;writes:boolean}
type Thread={post:Post;items:Comment[];nextOffset:number|null;writes:boolean}
const merge=<T extends {id:string}>(last:T[],next:T[])=>[...new Map([...last,...next].map(x=>[x.id,x])).values()]
function stamp(value:string){
  const d=new Date(value)
  return Number.isFinite(d.getTime())?d.toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric"}):""
}

import {useSavedItems} from "./saved-items"
import {studyTap as tapLike} from "../study-progress/haptics"
export function TalkScreen({request,onBackSection,initialSlug}:{request:TalkRequest;onBackSection?:()=>void;initialSlug?:string}){
  const saved=useSavedItems("posts")
  const [list,setList]=useState<List>()
  const [thread,setThread]=useState<Thread>()
  const [selected,setSelected]=useState<{id?:string;slug:string;title:string}|undefined>(()=>initialSlug?{slug:initialSlug,title:"Shared discussion"}:undefined)
  const [status,setStatus]=useState<"loading"|"ready"|"error">("loading")
  const [retry,setRetry]=useState(0)
  const [notice,setNotice]=useState("")
  const [busy,setBusy]=useState(false)
  const [body,setBody]=useState("")
  const [parent,setParent]=useState<Comment>()
  const [added,setAdded]=useState<Comment[]>([])
  const [composerOpen,setComposerOpen]=useState(false)
  const composer=useRef<ComponentRef<typeof TextInput>>(null)
  const scroll=useRef<ComponentRef<typeof ScrollView>>(null)
  const pending=useRef<{id:string;post:string;body:string;parent:string|null}|undefined>(undefined)
  const controller=useRef<AbortController|null>(null)
  const epoch=useRef(0)
  const lock=useRef(false)
  const selectedId=selected?.id,selectedSlug=selected?.slug
  const postId=selectedId??selectedSlug
  useEffect(()=>{
    const c=new AbortController(),epochAt=++epoch.current
    controller.current=c
    lock.current=false
    setBusy(false);setNotice("");setStatus("loading");setBody("");setParent(undefined);setComposerOpen(false);setAdded([]);pending.current=undefined
    if(postId)setThread(undefined)
    const action=postId?"talk-thread":"talk-feed"
    void request(action,selectedId?{p_post:selectedId}:selectedSlug?{p_slug:selectedSlug}:{},c.signal).then(value=>{
      if(c.signal.aborted||epochAt!==epoch.current)return
      if(postId)setThread(value as Thread)
      else {setThread(undefined);setList(value as List)}
      setStatus("ready")
    },()=>{
      if(!c.signal.aborted&&epochAt===epoch.current)setStatus("error")
    })
    return()=>c.abort()
  },[postId,selectedId,selectedSlug,request,retry])
  useEffect(()=>{
    if(!postId)return
    const e=BackHandler.addEventListener("hardwareBackPress",()=>{setSelected(undefined);return true})
    return()=>e.remove()
  },[postId])
  const live=postId?thread?.writes===true:list?.writes===true
  const draftLength=body.trim().length
  const canPost=live&&draftLength>0&&draftLength<=2000&&!busy

  function openEditorialLink(part:Extract<TalkInline,{kind:"link"}>){
    if(part.talkSlug){
      if(part.talkSlug!==thread?.post.slug){setSelected({slug:part.talkSlug,title:part.label});scroll.current?.scrollTo({y:0,animated:false})}
      return
    }
    void openBrowserAsync(part.url).catch(()=>setNotice("Couldn’t open that link."))
  }

  async function run(fn:(signal:AbortSignal|undefined,current:()=>boolean)=>Promise<void>,error:string){
    if(lock.current)return
    lock.current=true
    const scope=epoch.current,signal=controller.current?.signal
    const current=()=>epoch.current===scope&&!signal?.aborted
    setBusy(true);setNotice("")
    try{await fn(signal,current)}catch{if(current())setNotice(error)}
    finally{if(current()){lock.current=false;setBusy(false)}}
  }
  function like(post:Post,comment?:Comment){
    if(!live)return
    const target=comment??post
    const url=shareUrl("/talk/"+post.slug)
    void run(async(signal,current)=>{
      const result=await request("talk-like",{p_post:post.id,p_comment:comment?.id,p_liked:!target.liked},signal) as Count
      if(!current())return
      if(comment){
        setThread(t=>t?{...t,items:t.items.map(x=>x.id===target.id?{...x,...result}:x)}:t)
        setAdded(t=>t.map(x=>x.id===target.id?{...x,...result}:x))
      }else{
        setList(t=>t?{...t,items:t.items.map(x=>x.id===target.id?{...x,...result}:x)}:t)
        setThread(t=>t?{...t,post:{...t.post,...result}}:t)
      }
    },"Couldn’t update that like. Try again.")
  }
  function more(){
    const page=postId?thread:list
    if(!page||page.nextOffset===null)return
    void run(async(signal,current)=>{
      const next=await request(postId?"talk-thread":"talk-feed",{p_post:thread?.post.id,p_offset:page.nextOffset},signal)
      if(!current())return
      if(postId){
        const m=next as Thread
        setThread(t=>t?{...m,items:merge(t.items,m.items)}:t)
      }else{
        const m=next as List
        setList(t=>t?{...m,items:merge(t.items,m.items)}:t)
      }
    },"Couldn’t load more. Try again.")
  }
  function submit(){
    const post=thread?.post
    const message=body.trim(),parentId=parent?.id??null
    if(!post||!canPost||!message)return
    const old=pending.current
    const draft=old&&old.post===post.id&&old.body===message&&old.parent===parentId?old:{id:requestId(),post:post.id,body:message,parent:parentId}
    pending.current=draft
    void run(async(signal,current)=>{
      const r=await request("talk-comment",{p_post:post.id,p_body:message,p_parent:parentId,p_request:draft.id},signal) as {comment:Comment}
      if(!current())return
      setAdded(c=>merge(c,[r.comment]));setBody("");setParent(undefined);pending.current=undefined
      Keyboard.dismiss();setComposerOpen(false)
      setList(l=>l?{...l,items:l.items.map(p=>p.id===post.id?{...p,commentCount:p.commentCount+1}:p)}:l)
      setThread(t=>t?{...t,post:{...t.post,commentCount:t.post.commentCount+1}}:t)
      setNotice(parentId?"Reply posted.":"Comment posted.")
    },"Couldn’t confirm your comment. Tap Post again to retry.")
  }
  function focusComposer(comment?: Comment){
    if(!live||busy)return
    setParent(comment)
    setNotice("")
    setComposerOpen(true)
  }
  function hideComposer(){
    Keyboard.dismiss()
    setComposerOpen(false)
  }
  function resumeDraft(){
    if(!live||busy)return
    setComposerOpen(true)
  }
  function actions(post:Post,comment?:Comment){
    const target=comment??post
    const url=shareUrl("/talk/"+post.slug)
    return <View style={s.row}>
      <Pressable disabled={!live||busy} accessibilityRole="button" accessibilityLabel={target.liked?(comment?"Unlike comment":"Unlike post"):(comment?"Like comment":"Like post")} accessibilityState={{disabled:!live||busy,selected:target.liked}} onPress={()=>{tapLike();like(post,comment)}} style={[s.chip,target.liked&&s.active]}>
        <Icon name={target.liked?"heart":"heart-outline"} size={17} color={target.liked?colors.cyan:colors.muted}/><Text style={s.action}>{target.likeCount} {target.likeCount===1?"like":"likes"}</Text>
      </Pressable>
      {!comment&&!postId&&<Pressable accessibilityRole="button" accessibilityLabel={`Open comments on ${post.title}`} style={s.chip} onPress={()=>setSelected(post)}><Icon name="comment-outline" size={17} color={colors.muted}/><Text style={s.action}>{post.commentCount} {post.commentCount===1?"comment":"comments"}</Text></Pressable>}
      {!comment&&!!postId&&live&&<Pressable accessibilityRole="button" accessibilityLabel="Write a comment" disabled={busy} style={s.chip} onPress={()=>focusComposer()}><Icon name="comment-outline" size={17} color={colors.cyan}/><Text style={s.action}>Comment</Text></Pressable>}
      {!comment&&saved.ready&&<Pressable style={s.chip} accessibilityRole="button" onPress={()=>void saved.toggle(post.id)}><Text style={s.action}>{saved.has(post.id)?"Unsave":"Save post"}</Text></Pressable>}
      {!comment&&url&&<Pressable accessibilityRole="button" accessibilityLabel="Share discussion" style={s.chip} onPress={()=>void Share.share({message:url}).catch(()=>setNotice("Couldn’t open the share menu."))}><Icon name="share-variant-outline" size={17} color={colors.muted}/><Text style={s.action}>Share</Text></Pressable>}
      {comment&&live&&<Pressable accessibilityRole="button" accessibilityLabel={`Reply to ${comment.name}`} disabled={busy} style={s.chip} onPress={()=>focusComposer(comment)}><Text style={s.action}>Reply</Text></Pressable>}
    </View>
  }
  const comments=thread?merge(thread.items,added):[]
  const back=postId?()=>setSelected(undefined):onBackSection
  return <>
  <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={s.content}>
    {back&&<Pressable accessibilityRole="button" style={s.back} onPress={back}><Icon name="arrow-left" size={17} color={colors.cyan}/><Text style={s.link}>{postId?"Talk to Tobix":"Around campus"}</Text></Pressable>}
    {selected?<ScreenHeading overline="COMMUNITY" title={thread?.post.title??selected.title}/>:<Text style={{color:colors.muted}}>Campus conversations, questions and updates.</Text>}
    {status==="loading"&&<UnibixLoader compact label={postId?"Loading discussion…":"Loading conversations…"}/>}
    {status==="error"&&<View style={s.card}><Text style={s.muted}>Couldn’t load this discussion. Check your connection.</Text><Pressable accessibilityRole="button" style={s.back} onPress={()=>setRetry(n=>n+1)}><Text style={s.link}>Try again</Text></Pressable></View>}
    {!!notice&&<Text accessibilityLiveRegion="polite" style={s.muted}>{notice}</Text>}
    {status==="ready"&&!postId&&saved.ready&&<Pressable style={s.chip} accessibilityRole="button" onPress={()=>saved.filter(!saved.only)}><Text style={s.link}>{saved.only?"All discussions":"Saved posts ("+saved.count+")"}</Text></Pressable>}
    {status==="ready"&&!postId&&saved.only&&!list?.items.some(p=>saved.has(p.id))&&<Text style={s.muted}>No saved posts in these discussions. Load more to find older posts.</Text>}
    {status==="ready"&&!postId&&list?.items.filter(p=>!saved.only||saved.has(p.id)).map(post=><View key={post.id} style={s.card}>
      <Text style={s.kicker}>{post.pinned?"PINNED · ":""}{post.category.toUpperCase()} · {stamp(post.createdAt)}</Text>
      <Pressable accessibilityRole="button" onPress={()=>setSelected(post)} style={s.postOpen}><Text style={s.title}>{post.title}</Text><Text numberOfLines={3} style={s.muted}>{talkExcerpt(post.body)}</Text></Pressable>
      {actions(post)}
    </View>)}
    {status==="ready"&&!postId&&!list?.items.length&&<Text style={s.muted}>No conversations yet.</Text>}
    {status==="ready"&&postId&&thread&&<>
      <View style={s.card}><Text style={s.kicker}>{thread.post.category.toUpperCase()} · {stamp(thread.post.createdAt)}</Text><TalkBody body={thread.post.body} open={openEditorialLink}/>{actions(thread.post)}</View>
      <Text style={s.title}>Comments</Text>
      {thread.writes?<View style={s.card}>
        <Text style={s.kicker}>JOIN THE DISCUSSION</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={body?"Continue discussion draft":"Open comment editor"} disabled={busy}
          style={s.chip} onPress={body?resumeDraft:()=>focusComposer()}>
          <Icon name="comment-outline" size={17} color={colors.cyan}/><Text style={s.action}>{body?"Continue draft":"Write a comment"}</Text>
        </Pressable>
      </View>:<View style={s.card}><Text style={s.kicker}>READ-ONLY</Text><Text style={s.muted}>Comments and likes aren’t available in UniBix right now.</Text></View>}
      {!comments.length&&<Text style={s.muted}>{live?"No comments yet. Start the conversation.":"No comments yet."}</Text>}
      {comments.map(c=><View key={c.id} style={[s.card,c.parent&&s.reply]}>
        {c.parent&&<Text style={s.kicker}>REPLY</Text>}
        <Text style={s.title}>{c.name}{c.staff?" · Tobix":""}</Text>
        <Text style={s.muted}>{stamp(c.createdAt)}</Text><RichText text={c.body} style={s.text} selectable/>
        {actions(thread.post,c)}
      </View>)}
    </>}
    {status==="ready"&&(postId?thread?.nextOffset:list?.nextOffset)!=null&&<Pressable accessibilityRole="button" disabled={busy} style={s.back} onPress={more}><Text style={s.link}>{busy?"Working…":postId?"Load more comments":"Load more discussions"}</Text></Pressable>}

  </ScrollView>
  {postId&&thread?.writes&&composerOpen&&<Modal visible animationType="none" onRequestClose={hideComposer}
    onShow={()=>{requestAnimationFrame(()=>composer.current?.focus())}}>
    <KeyboardAvoidingView style={s.composerPage} behavior={Platform.OS==="ios"?"padding":undefined}>
      <ScrollView style={s.composerScroll} contentContainerStyle={s.composerContent} keyboardShouldPersistTaps="always">
        <Pressable accessibilityRole="button" accessibilityLabel="Close comment editor" style={s.back} onPress={hideComposer}>
          <Icon name="arrow-left" size={17} color={colors.cyan}/><Text style={s.link}>Back to discussion</Text>
        </Pressable>
        <Text style={s.title} accessibilityRole="header">{parent?"Write a reply":"Write a comment"}</Text>
        <Text style={s.muted}>{parent?`Replying to ${parent.name}`:thread.post.title}</Text>
        {parent&&<Pressable style={[s.chip,s.composerButton]} accessibilityRole="button" onPress={()=>setParent(undefined)} disabled={busy}>
          <Text style={s.link}>Switch to a comment</Text>
        </Pressable>}
        <TextInput ref={composer} value={body} onChangeText={setBody} editable={!busy} accessibilityLabel={parent?"Write a reply":"Write a comment"}
          placeholder={parent?"Write a reply…":"Write a comment…"} placeholderTextColor={colors.muted}
          maxLength={2000} multiline style={s.input}/>
        <Text style={s.muted}>{body.length>0?`${body.length}/2000`:""}</Text>
      </ScrollView>
      <View style={s.composerFooter}>
        {!!notice&&<Text accessibilityLiveRegion="polite" style={s.muted}>{notice}</Text>}
        <Pressable accessibilityRole="button" accessibilityState={{disabled:!canPost,busy}} style={[s.submit,!canPost&&s.disabled]}
          disabled={!canPost} onPress={submit}>
          <Text style={s.submitText}>{busy?"Working…":parent?"Post reply":"Post comment"}</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  </Modal>}
  </>
}
function TalkBody({body,open}:{body:string;open:(part:Extract<TalkInline,{kind:"link"}>)=>void}){
  return <View style={s.editorial}>{talkBlocks(body).map((block,i)=>{
    if(block.kind==="rule")return <View key={i} style={s.rule}/>
    return <Text key={i} accessibilityRole={block.kind==="heading"?"header":undefined}
      style={[s.text,block.kind==="heading"&&s.heading,block.kind==="heading"&&block.level===3&&s.headingSmall,block.kind==="quote"&&s.quote]}>
      {block.marker?block.marker+"  ":""}
      {block.value.map((part,k)=>{
        if(part.kind==="link")return <Text key={k} accessibilityRole="link" style={s.editorialLink} onPress={()=>open(part)}>{part.label}</Text>
        return <Text key={k} style={part.kind==="bold"?s.bold:part.kind==="italic"?s.italic:part.kind==="code"?s.code:undefined}>{part.label}</Text>
      })}
    </Text>
  })}</View>
}
const s=StyleSheet.create({
 editorial:{gap:10},heading:{fontSize:21,fontWeight:"900",lineHeight:29},headingSmall:{fontSize:17,lineHeight:25},
 quote:{borderLeftWidth:3,borderLeftColor:colors.cyan,paddingLeft:10,color:colors.muted,fontStyle:"italic"},rule:{height:1,backgroundColor:colors.line},
 editorialLink:{color:colors.cyan,textDecorationLine:"underline"},bold:{fontWeight:"900"},italic:{fontStyle:"italic"},code:{fontFamily:"monospace",color:colors.cyan},
 content:{padding:18,paddingBottom:30,alignSelf:"center",width:"100%",maxWidth:620,gap:12},
 card:{borderRadius:24,borderWidth:1,borderColor:colors.line,backgroundColor:colors.panel,padding:16,gap:8},
 reply:{marginLeft:16},
 back:{flexDirection:"row",alignItems:"center",alignSelf:"flex-start",minHeight:44,gap:7},
 row:{flexDirection:"row",alignItems:"center",flexWrap:"wrap",gap:8},
 postOpen:{minHeight:44,gap:7},
 chip:{minHeight:44,paddingHorizontal:12,flexDirection:"row",alignItems:"center",gap:7,borderRadius:23,backgroundColor:colors.panelUp},
 active:{backgroundColor:colors.cyanDim},action:{fontWeight:"700",color:colors.ink},
 kicker:{fontSize:11,letterSpacing:1.1,color:colors.cyan,fontWeight:"800"},link:{color:colors.cyan,fontWeight:"800"},
 title:{fontSize:17,color:colors.ink,fontWeight:"800"},text:{color:colors.ink,fontSize:15,lineHeight:24},muted:{color:colors.muted,lineHeight:21},
 composerPage:{flex:1,backgroundColor:colors.bg},composerScroll:{flex:1},
 composerContent:{width:"100%",maxWidth:620,alignSelf:"center",padding:16,gap:10,paddingBottom:30},
 composerFooter:{width:"100%",maxWidth:652,alignSelf:"center",borderTopWidth:1,borderTopColor:colors.line,padding:12,gap:6},
 composerButton:{alignSelf:"flex-start",maxWidth:"100%",paddingVertical:8},
 input:{minHeight:64,maxHeight:128,padding:12,borderRadius:18,borderColor:colors.line,borderWidth:1,backgroundColor:colors.panel,color:colors.ink,textAlignVertical:"top",fontSize:16},
 submit:{minHeight:48,paddingHorizontal:18,paddingVertical:8,borderRadius:24,backgroundColor:colors.cyan,alignSelf:"stretch",justifyContent:"center",alignItems:"center"},disabled:{opacity:.55},
 submitText:{color:colors.darkInk,fontWeight:"900",textAlign:"center"},
})
