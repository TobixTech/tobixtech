const {PGlite}=require("@electric-sql/pglite")
const fs=require("node:fs"),assert=require("node:assert/strict")
const {randomUUID}=require("node:crypto")
async function test(){
 const db=new PGlite()
 await db.exec('create role anon;create role authenticated;create role service_role bypassrls;')
 await db.exec(fs.readFileSync("supabase/migrations/20261221000100_unibix_campus_requests.sql","utf8"))
 const submit=async(ticket=randomUUID(),name="Test Academy")=>(await db.query("select public.request_unibix_campus($1,'Lagos',$2,'test') ok",[name,ticket])).rows[0].ok
 for(const role of ["anon","authenticated"]){
   await db.exec("set role "+role)
   await assert.rejects(submit(),/permission denied/)
   await assert.rejects(db.query("select * from unibix_campus_requests"),/permission denied/)
   await db.exec("reset role")
 }
 await db.exec("set role service_role")
 const id=randomUUID()
 assert(await submit(id));assert(await submit(id))
 await db.exec("update unibix_campus_requests set reviewed=true")
 assert(await submit(randomUUID(),"test academy"))
 assert.deepEqual((await db.query("select reviewed,requests from unibix_campus_requests")).rows,[{reviewed:false,requests:2}])
 for(let n=2;n<20;n++)assert(await submit())
 assert.equal(await submit(),false)
 console.log("Passed privacy, grouping, retry, reopening and rate-limit checks")
 await db.close()
}
test().catch(e=>{console.error(e);process.exitCode=1})
