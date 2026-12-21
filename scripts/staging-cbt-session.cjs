// Isolated sign-ins using the Supabase SSR client, a local Auth test double,
// production route code and an in-memory PostgreSQL database. No live credentials.
const {PGlite}=require('@electric-sql/pglite')
const {createBrowserClient}=require('@supabase/ssr')
const {randomUUID}=require('node:crypto')
const ts=require('typescript'),fs=require('node:fs'),http=require('node:http'),assert=require('node:assert/strict')
const users=['admin','student','other'].map(name=>({id:randomUUID(),email:name+'@example.test',email_confirmed_at:new Date().toISOString(),app_metadata:{role:name},password:randomUUID()}))
const sessions=new Map(),jar=new Map()
const srv=http.createServer(async(req,res)=>{
 let raw=''
 for await(const chunk of req)raw+=chunk
 const input=JSON.parse(raw||'{}')
 res.setHeader('content-type','application/json')
 if(req.url.startsWith('/auth/v1/token?grant_type=password')){
   const u=users.find(u=>u.email===input.email&&u.password===input.password)
   if(u){
     const {password,...user}=u
     const token=randomUUID()
     sessions.set(token,user)
     return res.end(JSON.stringify({access_token:token,refresh_token:randomUUID(),expires_in:3600,token_type:"bearer",user}))
   }
 }
 const user=sessions.get(req.headers.authorization?.slice(7))
 if(req.url==='/auth/v1/user'&&user)return res.end(JSON.stringify(user))
 res.writeHead(401);res.end('{"message":"Unauthorized"}')
})
const cookies={getAll:()=>Array.from(jar,([name,value])=>({name,value})),setAll:rows=>rows.forEach(r=>jar.set(r.name,r.value))}
const db=new PGlite()
const mock={
 from(name){
   assert.equal(name,'user_profiles')
   const filters={}
   return {select(){return this},eq(k,v){filters[k]=v;return this},order(){return this},limit(){return this},
    async maybeSingle(){return {data:(await db.query("select id,email from user_profiles where email=$1 and auth_user_id=$2",[filters.email,filters.auth_user_id])).rows[0]}}}
 },
 async rpc(name,args){
   assert.equal(name,'cbt_save_changes')
   return {data:(await db.query('select cbt_save_changes($1,$2,$3,$4) as value',Object.values(args))).rows[0].value}
 }
}
function load(file){
 if(file==='server-only'||file==='@/lib/notifications/queue')return {}
 if(file==='next/headers')return {cookies:async()=>({...cookies,set:(name,value)=>jar.set(name,value)})}
 if(file==='@/lib/supabase/service')return {createServiceClient:()=>mock}
 if(file==='@/lib/unibix/identity')return {mobileClassicStudent:()=>null}
 if(file.startsWith('./')&&['./core','./payments','./service'].includes(file))return load('@/lib/revenue/'+file.slice(2))
 if(!file.startsWith('@/'))return require(file)
 const src=fs.readFileSync(file.slice(2)+'.ts','utf8')
 const exports={}
 new Function('exports','require',ts.transpileModule(src,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(exports,load)
 return exports
}
async function test(){
 await new Promise(resolve=>srv.listen(0,'127.0.0.1',resolve))
 const url='http://127.0.0.1:'+srv.address().port
 process.env.NEXT_PUBLIC_SUPABASE_URL=url;process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY='staging'
 const auth=load('@/lib/supabase/server')
 async function login(user){
  jar.clear()
  const client=createBrowserClient(url,'staging',{cookies,isSingleton:false,auth:{autoRefreshToken:false}})
  const result=await client.auth.signInWithPassword({email:user.email,password:user.password})
  assert.ifError(result.error)
  const verified=await (await auth.createClient()).auth.getUser()
  assert.equal(verified.data.user.id,user.id)
  return verified.data.user
 }
 const fixture=fs.readFileSync('scripts/test-cbt-batch-db.cjs','utf8').split('await db.exec(`')[1].split(' `')[0].split('`)')[0].split(' insert into')[0]
 await db.exec(fixture+'create table user_profiles(id uuid,email text,auth_user_id uuid);create table learning_publication_pairs(slug text,reader jsonb);')
 for(const name of ['scripts/20261220_cbt_batch.sql','supabase/migrations/20261220000300_canonical_study_urls.sql'])await db.exec(fs.readFileSync(name,'utf8'))
 await db.exec(`insert into learning_publication_pairs values('faq','{"url":"https://tobixfuoye.com.ng/study-resources/guides/faq"}'),('bio','{"url":"https://other.test/study-resources/guides/bio"}');`)
 assert.deepEqual((await db.query('select reader from learning_publication_pairs order by slug')).rows.map(r=>r.reader.url),['https://other.test/study-resources/guides/bio','/study-resources/guides/faq'])
 const exam=randomUUID(),attempt=randomUUID(),q=randomUUID()
 for(const u of users)await db.query('insert into user_profiles values($1,$2,$1)',[u.id,u.email])
 await db.query('insert into practice_exams values($1,true,60,0)',[exam])
 await db.query("insert into exam_attempts values($1,$2,$3,'in_progress',now())",[attempt,exam,users[1].id])
 await db.query("insert into practice_questions values($1,$2,'a')",[q,exam])
 const {PUT}=load('@/app/api/exam-practice/[id]/attempt/route')
 const save=()=>PUT(new Request(url,{method:'PUT',body:JSON.stringify({attemptId:attempt,changes:{[q]:'a'}})}),{params:Promise.resolve({id:exam})})
 process.env.UNIBIX_FREE_PREVIEW="1"
 process.env.UNIBIX_CENTRE_ENABLED="0"
 const plus=load('@/app/api/plus/route')
 const post=(op,origin=url)=>plus.POST(new Request(url+'/api/plus',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({op})}))
 assert.equal((await post('access')).status,401)
 assert.equal((await save()).status,401)
 const role=load('@/lib/admin-role').hasTrustedAdminRole
 assert.equal(role(await login(users[0])),true)
 assert.equal(role(await login(users[1])),false)
 const response=await post('access')
 assert.equal(response.status,200)
 assert.equal(response.headers.get('cache-control'),'private, no-store')
 const pass=await response.json()
 assert.equal(pass.level,'Preview');assert.equal(pass.sales,false);assert.equal(pass.sets,null)
 assert.equal((await post('access','https://other.test')).status,403)
 for(const op of ['checkout','verify','visit','step','join','reward-intent'])assert.equal((await post(op)).status,403)
 console.log('PASS signed-in complimentary preview, guest denial, cross-origin denial and disabled financial actions')
 assert.equal((await save()).status,200)
 await login(users[2])
 assert.equal((await save()).status,404)
 console.log("PASS local password sessions, SSR cookie verification, staff role, student autosave, wrong owner, guest, canonical guide URLs")
}
test().catch(e=>{console.error(e.message,e.stack?.slice(0,320));process.exitCode=1}).finally(async()=>{srv.close();await db.close()})
