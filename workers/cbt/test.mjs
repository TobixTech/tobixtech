import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {stripTypeScriptTypes} from 'node:module'
import {tick,validate,promptFor} from './worker.mjs'
const job={id:'test',lease:'one',failures:0,code:'TEST',brief:{topics:Array.from({length:10},(_,i)=>({name:'chapter'+i,url:'https://example.org',evidence:'public'}))},parts:[]}
const sample=i=>({prompt:'Private test question number '+i,choices:['a','b','c','d'],answer:0,explanation:'An explanation of the synthetic testing fixture.'})
const chapter={lesson:'x'.repeat(810),example:'x'.repeat(160),online:Array.from({length:10},(_,i)=>sample(i)),offline:[sample(10),sample(11)]}
const env={FREE_ONLY_CONFIRMED:'yes',DAILY_CALLS:'1'}
test('blocked when disabled or quota exhausted',async()=>{
 await tick({},assert.fail,assert.fail)
 await tick(env,assert.fail,async()=>Response.json([]))
})
test('dedup and key validation',()=>{
 assert.throws(()=>validate(job,{...chapter,offline:[sample(1),sample(11)]}))
 assert.throws(()=>validate(job,{...chapter,offline:[sample(10),{...sample(11),answer:4}]}))
 const part=validate(job,chapter)
 assert.throws(()=>validate({...job,parts:[part]},chapter))
 assert.ok(!promptFor({...job,parts:[part]}).includes('Private test'))
 assert.ok(!('online' in part.detail))
})
test('lease fenced checkpoints and bounded retries',async()=>{
 let row=job,patch
 const db=async(url,opts)=>{
   if(opts.method==='POST')return Response.json([row])
   assert.match(url,/lease=eq.one&status=eq.working/)
   patch=JSON.parse(opts.body)
   return Response.json([{...row,...patch}])
 }
 await tick(env,async()=>chapter,db)
 assert.equal(patch.parts.length,1)
 row={...job,failures:4}
 await tick(env,async()=>{throw Error('secret')},db)
 assert.equal(patch.status,'blocked')
 assert.ok(!JSON.stringify(patch).includes('secret'))
 await assert.rejects(tick(env,async()=>chapter,async(_,o)=>Response.json(o.method==='POST'?[job]:[])),/lease/)
})
test('ten checkpoints stop for review',async()=>{
 let row=job
 for(let n=0;n<10;n++){
   const part=JSON.parse(JSON.stringify(chapter))
   for(const x of [...part.online,...part.offline])x.prompt+=' chapter '+n
   await tick(env,async()=>part,async(_,o)=>{
     if(o.method==='PATCH')row={...row,...JSON.parse(o.body)}
     return Response.json([row])
   })
 }
 assert.equal(row.status,'review')
 assert.equal(row.parts.flatMap(p=>p.online).length,100)
 assert.equal(row.parts.flatMap(p=>p.offline).length,20)
})
test('actual offline API preserves legacy array and opt-in page 2',async()=>{
 const source=readFileSync('lib/unibix/offline-cbt-v12.ts','utf8').replace(/^import .*$/gm,'')
 const {offlineCbtApi}=await import('data:text/javascript,'+encodeURIComponent(stripTypeScriptTypes(source)))
 process.env.UNIBIX_OFFLINE_CBT_ENABLED='1'
 const uid='11111111-1111-4111-8111-111111111111'
 const rows=Array.from({length:81},(_,i)=>({id:'id'+i,version:1,title:'Title',course_code:'TEST 101',summary:'',question_count:20}))
 const db={from(){return this},select(){return this},eq(){return this},lte(k,n){assert.equal(k,"question_count");assert.equal(n,60);return this},order(){return this},limit(n){return {data:rows.slice(0,n)}},range(a,b){return {data:rows.slice(a,b+1)}}}
 const list=async input=>offlineCbtApi(db,{userId:uid},{auth_user_id:uid},'offline-cbt-list',input)
 assert.equal((await (await list({})).json()).length,80)
 const a=await (await list({p_page:0})).json(),b=await (await list({p_page:a.nextPage})).json()
 assert.equal(new Set([...a.items,...b.items].map(x=>x.id)).size,81)
 assert.equal(b.nextPage,null)
 assert.equal(b.rows.length,30)
 assert.equal(b.nextCursor,rows[29].id)
 const mobile=await (await list({p_page:1,p_search:"",p_max:100})).json()
 assert.deepEqual(mobile.rows,b.rows)
 assert.equal(mobile.items,undefined)
 assert.equal(mobile.nextCursor,b.nextCursor)
 assert.equal((await list({p_page:-1})).status,400)
})
import {plan} from './plan.mjs'
test('two lanes respect gaps, canonical scopes and allocations',()=>{
 const courses=[100,200,300,400].flatMap(level=>Array.from({length:86},(_,i)=>({level,verified:true,scope:level+'-'+i,department:'d'+i,coverage:i/86})))
 const {result,missing,departmentGap}=plan([...courses,...courses],[])
 assert.equal(missing.length+departmentGap,0)
 assert.equal(new Set(result.map(x=>x.scope)).size,60)
 for(const [lane,counts] of [['0900',[6,3,1]],['0920',[30,15,5]]]){
  const rows=result.filter(x=>x.lane===lane)
  assert.deepEqual([100,200,300].map(n=>rows.filter(x=>Math.min(300,x.level)===n).length),counts)
 }
 assert.equal(plan([],result).missing.length,0)
 assert.equal(plan([],[]).missing.length,60)
})
import {verifyLive} from './verify.mjs'
test('live verification checks both links and contextual reader',async()=>{
 const exam='12345678-1234-1234-1234-123456789abc',route='/study-resources/guides/test'
 const html=s=>new Response(s,{headers:{'content-type':'text/html'}})
 const mock=url=>html(url.includes('study-resources')?'<a href="/exam-practice/exams/'+exam+'">Exam</a>':'<a href="'+route+'?exam='+exam+'">Read</a> Start CBT')
 assert.ok(await verifyLive({exam,route,frozen:false},mock))
 assert.equal(await verifyLive({exam,route,frozen:true},mock),false)
 assert.equal(await verifyLive({exam,route,frozen:false},()=>html('404')),false)
})
import {reconcile} from './verify.mjs'
test('short persisted banks cannot be counted live',async()=>{
 const receipt={digest:'test',day:'2026-12-15',lane:'0900',exam:'a',resource:'b'}
 const db={from(table){return {select(){return this},eq(){return this},count:99,single(){return {data:table==='cbt_jobs'?{receipt}:{} }}}}}
 await assert.rejects(reconcile(db,receipt,assert.fail),/Database mismatch/)
})
