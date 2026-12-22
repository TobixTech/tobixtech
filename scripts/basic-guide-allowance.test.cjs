const {test}=require("node:test")
const assert=require("node:assert/strict")
const {readFileSync}=require("node:fs")
const {stripTypeScriptTypes}=require("node:module")

function compile(source,modules,env){
 const functions=[]
 const src=stripTypeScriptTypes(source,{mode:"transform"})
 .replace(/^import "server-only";?$/gm,"")
 .replace(/^import \{([^}]+)\} from "([^"]+)";?/gm,'const {$1}=require("$2");')
 .replace(/import\("@\/lib\/revenue\/core"\)/g,'Promise.resolve(require("@/lib/revenue/core"))')
 .replace(/export const ([a-zA-Z0-9_]+)\s*=/g,"const $1=exports.$1=")
 .replace(/export async function ([a-zA-Z0-9_]+)/g,(_,name)=>{functions.push(name);return "async function "+name})
 const mod={exports:{}}
 new Function("exports","require","process",src+"\n"+functions.map(n=>"exports."+n+"="+n).join(";"))(mod.exports,n=>{assert.ok(n in modules,n);return modules[n]},{env})
 return mod.exports
}
test("actual online guide API honors current Basic allowance, paid/Trial and offline remain full",async()=>{
 const env={UNIBIX_CENTRE_ENABLED:"1"},id="b7d37e90-a1d5-4cae-9a53-abc123456789"
 let policy={sales:true,basic_chapters:2},level="Basic",bonus=0
 const db={
  from(table){
   if(table==="plus_policy")return {select(){return this},eq(){return this},single:async()=>({data:policy})}
   return {select(){return this},eq(){return this},order(){return this},limit(){return this},maybeSingle:async()=>({data:{id,title:"Guide",course_code:"TEST",description:"",resource_url:"/study-resources/guides/test"}})}
  },rpc(name){assert.equal(name,"plus_access");return {data:{chapters:level==="Basic"?policy.basic_chapters+bonus:null}}}
 }
 const core=compile(readFileSync("lib/revenue/core.ts","utf8"),{"@/lib/supabase/service":{createServiceClient:()=>db},"@/lib/supabase/server":{},"react":{cache:fn=>fn}},env)
 const sections=Array.from({length:10},(_,i)=>({topic:"Chapter "+(i+1),lesson:"Lesson",example:"Example"}))
 const {guideApi}=compile(readFileSync("lib/unibix/study-v11.ts","utf8"),{"@/lib/cbt/bundled-study-guides":{findBundledStudyGuide:()=>null},"@/lib/cbt/published-study-pairs":{loadManagedStudyGuide:async()=>({registered:true,guide:{sections}})},"./catalogue-search":{},"./identity":{officialSchool:"FUOYE",uidPattern:/^[0-9a-f-]{36}$/},"@/lib/revenue/core":core},env)
 const read=async(owner="student",onlinePreview=true)=> (await guideApi(db,"guide",{p_id:id,onlinePreview},owner)).json()
 assert.equal((await read()).chapters.length,2)
 assert.equal(await core.chapters(),2)
 policy.basic_chapters=4
 let v=await read();assert.equal(v.chapters.length,4);assert.equal(v.limited,true)
 assert.equal(await core.chapters(),4)
 bonus=2;assert.equal((await read()).chapters.length,6)
 assert.equal((await read("student",false)).chapters.length,10)
 level="Plus";assert.equal((await read()).chapters.length,10)
 level="Trial";assert.equal((await read()).chapters.length,10)
 level="Basic";policy.sales=false;assert.equal((await read()).chapters.length,10)
 policy.sales=true;env.UNIBIX_FREE_PREVIEW="1";assert.equal((await read()).chapters.length,10)
})
test("database policy default, active Basic edit, reward bonus and full Plus/Trial",async()=>{
 const {PGlite}=require("@electric-sql/pglite")
 const db=new PGlite(),id=crypto.randomUUID(),paid=crypto.randomUUID(),trial=crypto.randomUUID()
 try{
 await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;
 create schema auth;create table auth.users(id uuid,email_confirmed_at timestamptz,deleted_at timestamptz,is_anonymous boolean default false);
 create table auth.sessions(id uuid,user_id uuid,created_at timestamptz);
 create table unibix_owned_booking_requests(owner_uid uuid,listing_id uuid,accepted_rent int,state text);create table accommodations(id uuid primary key);
 create table user_profiles(id uuid primary key,auth_user_id uuid);
 create table exam_attempts(id uuid primary key default gen_random_uuid(),profile_id uuid,exam_id uuid,status text);
 insert into auth.users values('${id}',now()-interval '1 year'),('${paid}',now()-interval '1 year'),('${trial}',now());`)
 await db.exec(readFileSync("supabase/migrations/20261221000200_semester_centre.sql","utf8"))
 await db.exec(readFileSync("supabase/migrations/20261222144500_basic_online_guide_allowance.sql","utf8"))
 await db.exec("update public.plus_policy set activated=now()-interval '20 days',sales=true")
 const access=async(account=id)=> (await db.query("select public.plus_access($1) as a",[account])).rows[0].a
 const manage=async(v)=>db.query("select public.plus_manage($1,'policy',$2::jsonb)",[id,JSON.stringify({basic_chapters:v})])
 assert.equal((await access()).chapters,2)
 assert.equal((await access(trial)).chapters,null)
 await db.query("insert into public.plus_ledger(ref,owner_id,amount,months,kind,status,paid_at,expires) values('test', $1,2500,6,'standard','paid',now(),now()+interval '6 months')",[paid])
 assert.equal((await access(paid)).chapters,null)
 for(const v of [0,101,2.5,null,"4"])await assert.rejects(manage(v))
 await manage(4)
 assert.equal((await access()).chapters,4)
 assert.equal((await access(paid)).chapters,null)
 await db.query("insert into public.plus_usage(ticket,subject,kind) values('bonus',$1,'bonus_guide')",[id])
 assert.equal((await access()).chapters,6)
 await db.exec("set role authenticated");await assert.rejects(manage(7),/permission denied/);await db.exec("reset role")
 await db.exec("update public.plus_policy set sales=false")
 assert.equal((await access()).chapters,null)
 }finally{await db.close()}
})
