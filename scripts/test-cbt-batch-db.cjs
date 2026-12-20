// Run with @electric-sql/pglite in an isolated test environment. No network or production credentials.
const {PGlite}=require("@electric-sql/pglite")
const assert=require("node:assert/strict")
const fs=require("node:fs")
const id=i=>"00000000-0000-4000-8000-"+String(i).padStart(12,"0")
async function run(){
 const db=new PGlite()
 await db.exec(`
 create role anon; create role authenticated; create role service_role;
 create table practice_exams(id uuid primary key,published boolean,duration_minutes int);
 create table exam_attempts(id uuid primary key,exam_id uuid,profile_id uuid,status text,started_at timestamptz);
 create table practice_questions(id uuid primary key,exam_id uuid,correct_option text);
 create table exam_answers(attempt_id uuid,question_id uuid,selected_option text,is_correct boolean,unique(attempt_id,question_id));
 insert into practice_exams values ('${id(1)}',true,60),('${id(2)}',true,60);
 insert into exam_attempts values ('${id(3)}','${id(1)}','${id(4)}','in_progress',now());
 insert into practice_questions values ('${id(5)}','${id(1)}','a');`)
 await db.exec(fs.readFileSync("scripts/20261220_cbt_batch.sql","utf8"))
 const count=async()=> (await db.query("select catalog_question_count as n from practice_exams order by id")).rows.map(r=>r.n)
 assert.deepEqual(await count(),[1,0])
 await db.exec(`insert into practice_questions values ('${id(6)}','${id(2)}','b');update practice_questions set exam_id='${id(1)}' where id='${id(6)}'`)
 assert.deepEqual(await count(),[2,0])
 const save=async(changes,profile=4)=>(await db.query("select cbt_save_changes($1,$2,$3,$4) r",[id(profile),id(1),id(3),JSON.stringify(changes)])).rows[0].r
 const a={[id(5)]:"a"}, b={[id(6)]:"b"}
 assert.equal((await save(a,7)).code,"MISSING")
 assert.deepEqual((await save(a)).answers,a)
 assert.deepEqual((await save(b)).answers,{...a,...b})
 assert.deepEqual((await save(b)).answers,{...a,...b})
 assert.equal((await save({[id(5)]:null,[id(9)]:"d"})).code,"INVALID")
 assert.deepEqual((await save({[id(6)]:null})).answers,a)
 await db.exec("delete from practice_questions where correct_option='b';update exam_attempts set started_at=now()-interval '2 hours'")
 assert.deepEqual(await count(),[1,0])
 assert.equal((await save(a)).code,"EXPIRED")
 await db.exec("update exam_attempts set status='submitted'")
 assert.equal((await save(a)).code,"CLOSED")
 await db.exec("set role authenticated")
 await assert.rejects(save(a),/permission denied/)
 await db.close()
 console.log("PASS isolated SQL batch, ownership, expiry, clears, retries, counts, grants")
}
run().catch(e=>{console.error(e.message);process.exitCode=1})
