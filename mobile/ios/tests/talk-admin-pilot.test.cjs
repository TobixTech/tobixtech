const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('fs')
const vm=require('vm')
const ts=require('typescript')
const hostname='https://tobixfuoye.com.ng'
const source=fs.readFileSync('website/app/api/admin/talk/manage/route.ts','utf8')
const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText
function fixture(user) {
 const out={};const writes=[]
 vm.runInNewContext(js,{exports:out,Response,Buffer,URL,require(name){
  if(name.endsWith('/admin-role'))return{hasTrustedAdminRole:u=>u.app_metadata?.is_admin===true}
  if(name.endsWith('/server'))return{createClient:async()=>({auth:{getUser:async()=>({data:{user},error:null})}})}
  if(name.endsWith('/service'))return{createServiceClient:()=>({from:t=>({update:row=>({eq:(k,id)=>({select:()=>({maybeSingle:async()=>{writes.push({t,row,k,id});return{data:{id},error:null}}})})})})})}
  throw Error(name)
 }})
 return {out,writes}
}
const id='33f29389-11d7-4772-bd4c-849ebef0fa22'
const req=(payload,origin=hostname)=>new Request(hostname+'/api/admin/talk/manage',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(payload)})
test('ordinary, anonymous, and spoofed-metadata users cannot moderate',async()=>{
 for(const user of [null,{user_metadata:{is_admin:true}},{is_anonymous:true,app_metadata:{is_admin:true}}]){
  const {out,writes}=fixture(user)
  assert.equal((await out.GET()).status,403)
  assert.equal((await out.POST(req({action:'hide-comment',id,value:true}))).status,403)
  assert.equal(writes.length,0)
 }
})
test('trusted admin is rejected cross-origin and can only set the allowed moderation field',async()=>{
 const {out,writes}=fixture({app_metadata:{is_admin:true}})
 assert.equal((await out.POST(req({action:'hide-comment',id,value:true},'https://example.com'))).status,403)
 assert.equal((await out.POST(req({action:'unexpected',id,value:true}))).status,400)
 assert.equal((await out.POST(req({action:'hide-comment',id,value:true,is_tobix_reply:true}))).status,200)
 assert.equal(writes.length,1)
 assert.equal(writes[0].t,'talk_comments')
 assert.equal(writes[0].row.is_hidden,true)
 assert.equal(writes[0].row.is_tobix_reply,undefined)
})
test('Talk UI has a native composer and no browser link',()=>{
 const app=fs.readFileSync('src/campus/talk-v11.tsx','utf8')
 assert.match(app,/thread\?\.writes/)
 assert.match(app,/Post comment/)
 assert.doesNotMatch(app,/Linking|openURL|https:\/\//)
})
