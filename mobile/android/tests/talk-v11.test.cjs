const assert=require("node:assert/strict")
const {test}=require("node:test")
const fs=require("node:fs")
const vm=require("node:vm")
const ts=require("typescript")

const uuid=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i
const uid="aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa",other="bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb"
const pid="cccccccc-cccc-4ccc-cccc-cccccccccccc",cid="dddddddd-dddd-4ddd-dddd-dddddddddddd",request="eeeeeeee-eeee-4eee-eeee-eeeeeeeeeeee"
const actor={userId:uid,email:"member@local.test"},owner={id:uid,auth_user_id:uid,name:"Campus Member"}
const src=fs.readFileSync("website/lib/unibix/talk-v11.ts","utf8")
function load(enabled){
  const js=ts.transpileModule(src,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText
  const mod={exports:{}}
  vm.runInNewContext(js,{exports:mod.exports,require(id){if(id==="server-only")return{};if(id==="./identity")return{uidPattern:uuid};throw Error(id)},Response,process:{env:{UNIBIX_TALK_NATIVE_WRITES:enabled?"1":""}}})
  return mod.exports
}
function fixture(){
  const rows={
    talk_posts:[{id:pid,slug:"welcome",title:"Welcome",body:"<p>Hello</p>",category:"general",created_at:"2026-12-01",is_pinned:false,is_published:true,like_count:0,comment_count:1}],
    talk_comments:[{id:cid,post_id:pid,parent_comment_id:null,body:"Moderated",display_name:"Member",is_tobix_reply:false,is_hidden:true,like_count:0,created_at:"2026-12-01"}],
    talk_likes:[]
  }
  const writes=[]
  const db={async rpc(name,params){
    assert.equal(name,"unibix_talk_take")
    assert.equal(params.p_owner,uid)
    return {data:true,error:null}
  },from(t){
    let checks=[],fields=null,action="select",insert=null,range
    const q={
      select(x){fields=x.split(",");return q},
      eq(k,v){checks.push(row=>row[k]===v);return q},
      in(k,v){checks.push(row=>v.includes(row[k]));return q},
      order(){return q},
      range(a,b){range=[a,b+1];return q},
      insert(x){action="insert";insert=x;return q},
      delete(){action="delete";return q},
      then(resolve,reject){return Promise.resolve(run(false)).then(resolve,reject)},
      maybeSingle(){return Promise.resolve(run(true))}
    }
    function run(single){
      if(action==="insert"){
        const dupe=t==="talk_likes"
          ?rows[t].some(x=>x.user_id===insert.user_id&&x.post_id===insert.post_id&&x.comment_id===insert.comment_id)
          :rows[t].some(x=>x.id===insert.id)
        if(dupe)return{error:{code:"23505"}}
        writes.push({table:t,...insert})
        rows[t].push({id:request,is_hidden:false,is_tobix_reply:false,like_count:0,...insert})
        if(t==="talk_likes"&&insert.post_id)rows.talk_posts[0].like_count++
        return{error:null}
      }
      let matches=rows[t].filter(x=>checks.every(check=>check(x)))
      if(action==="delete"){
        for(const row of matches){
          rows[t].splice(rows[t].indexOf(row),1)
          if(t==="talk_likes"&&row.post_id)rows.talk_posts[0].like_count--
        }
        return{error:null}
      }
      if(range)matches=matches.slice(...range)
      if(fields)matches=matches.map(m=>Object.fromEntries(fields.map(k=>[k,m[k]])))
      return {data:single?matches[0]??null:matches,error:null}
    }
    return q
  }}
  return{db,writes,rows}
}
test("defaults to native read-only; hides moderated comments and internal identifiers",async()=>{
  const {db,writes}=fixture(),{talkApi}=load(false)
  const f=await talkApi(db,actor,owner,"talk-feed",{})
  assert.equal(f.headers.get("cache-control"),"private, no-store")
  assert.deepEqual((await f.json()).items.map(p=>[p.title,p.body,p.liked]),[["Welcome","Hello",false]])
  const th=await (await talkApi(db,actor,owner,"talk-thread",{p_post:pid})).json()
  assert.equal(th.writes,false); assert.deepEqual(th.items,[])
  assert.equal((await talkApi(db,actor,owner,"talk-like",{p_post:pid,p_liked:true})).status,403)
  assert.equal(writes.length,0)
})
test("rejects unowned profile and likes/replies to hidden or unpublished targets",async()=>{
  const {db,writes,rows}=fixture(),{talkApi}=load(true)
  assert.equal((await talkApi(db,actor,{...owner,auth_user_id:other},"talk-feed",{})).status,403)
  assert.equal((await talkApi(db,actor,owner,"talk-like",{p_post:pid,p_comment:cid,p_liked:true})).status,404)
  assert.equal((await talkApi(db,actor,owner,"talk-comment",{p_post:pid,p_parent:cid,p_body:"Hi",p_request:request})).status,404)
  rows.talk_posts[0].is_published=false
  assert.equal((await talkApi(db,actor,owner,"talk-like",{p_post:pid,p_liked:true})).status,404)
  assert.equal(writes.length,0)
})
test("native likes are idempotent and unlike only removes caller's like",async()=>{
  const {db,writes,rows}=fixture(),{talkApi}=load(true)
  rows.talk_likes.push({id:other,user_id:other,post_id:pid})
  rows.talk_posts[0].like_count=1
  for(let i=0;i<2;i++){
    const response=await talkApi(db,actor,owner,"talk-like",{p_post:pid,p_liked:true,user_id:other})
    assert.deepEqual(await response.json(),{likeCount:2,liked:true})
  }
  assert.equal(writes.length,1);assert.equal(writes[0].user_id,uid)
  assert.deepEqual(await (await talkApi(db,actor,owner,"talk-like",{p_post:pid,p_liked:false})).json(),{likeCount:1,liked:false})
  assert.equal(rows.talk_likes[0].user_id,other)
})
test("native reply uses server display name and does not duplicate a retried comment",async()=>{
  const {db,writes,rows}=fixture(),{talkApi}=load(true)
  rows.talk_comments[0].is_hidden=false
  const payload={p_post:pid,p_parent:cid,p_body:" Hello ",p_request:request,user_id:other,is_tobix_reply:true,display_name:"Fake staff"}
  const first=await talkApi(db,actor,owner,"talk-comment",payload)
  const again=await talkApi(db,actor,owner,"talk-comment",payload)
  assert.equal(first.status,201);assert.equal(again.status,200);assert.equal(writes.length,1)
  const comment=(await first.json()).comment
  assert.equal(comment.name,owner.name);assert.equal(comment.parent,cid);assert.equal(comment.body,"Hello")
  assert.equal(comment.staff,false);assert.equal(comment.user_id,undefined)
  assert.equal((await talkApi(db,actor,owner,"talk-comment",{...payload,p_body:"Changed"})).status,409)
})
test("native editorial title links resolve published posts by slug only",async()=>{
  const {db,rows,writes}=fixture(),{talkApi}=load(true)
  const found=await talkApi(db,actor,owner,"talk-thread",{p_slug:"welcome"})
  assert.equal(found.status,200)
  assert.equal((await found.json()).post.id,pid)
  assert.equal((await talkApi(db,actor,owner,"talk-like",{p_slug:"welcome",p_liked:true})).status,400)
  rows.talk_posts[0].is_published=false
  assert.equal((await talkApi(db,actor,owner,"talk-thread",{p_slug:"welcome"})).status,404)
  assert.equal(writes.length,0)
})
