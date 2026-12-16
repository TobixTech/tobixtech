import { PGlite } from '@electric-sql/pglite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const db=new PGlite()
try {
await db.exec(`
create role anon; create role authenticated; create role service_role bypassrls;
create table academic_course_catalog(id uuid primary key,verification_status text,course_code text,department text,course_title text,level int,semester text,school text,source_url text);
create table academic_practice_links(catalog_course_id uuid,exam_id uuid,match_method text);
create table practice_exams(id uuid,school text,department text,course_code text,subject text,title text,level text,semester text,duration_minutes int,total_questions int,published bool,is_frozen bool);
create table practice_questions(exam_id uuid,question_text text,option_a text,option_b text,option_c text,option_d text,correct_option text,explanation text,topic text,difficulty text);
create table student_resources(id uuid,school text,department text,course_code text,level text,title text,category text,file_type text,resource_url text,is_published bool);
create table learning_publication_pairs(exam_id uuid,resource_id uuid,slug text,reader jsonb);
create table unibix_offline_practice_packs(id text,version int,course_code text,title text,summary text,provenance text,question_count int,questions jsonb,is_published bool);
`)
await db.exec(`create function publish_learning_pairs(kind text, ids uuid[]) returns table(exam_id uuid,published boolean) language plpgsql as $$
begin
 update practice_exams set published=true where id=any(ids);
 update student_resources set is_published=true where id in (select resource_id from learning_publication_pairs p where p.exam_id=any(ids));
 return query select unnest(ids),true;
end $$`)
await db.exec(readFileSync('scripts/20261216_cbt_production.sql','utf8').replace("clock_timestamp() at time zone 'Africa/Lagos'","current_date + time '09:05'"))
const query=async sql=>(await db.query(sql)).rows
await db.exec(`insert into academic_course_catalog values(gen_random_uuid(),'verified','TEST 101','demo','Example',100,'first','school','example');
insert into cbt_jobs(day,lane,slot,course,scope,code,department,brief)
select current_date,'0900',1,id,'test 101|example|100|first',course_code,department,'{}' from academic_course_catalog`)
assert.equal((await query('select * from cbt_take(1)')).length,1)
assert.equal((await query('select * from cbt_take(2)')).length,0)
await db.exec("update cbt_jobs set due=now()-interval '1 minute'")
assert.equal((await query('select * from cbt_take(1)')).length,0)
assert.equal((await query('select * from cbt_take(2)')).length,1)
const parts=Array.from({length:10},(_,i)=>{
 const items=Array.from({length:12},(_,n)=>({prompt:'Synthetic test only '+(12*i+n),answer:0,choices:['A','B','C','D'],explanation:'x'.repeat(50)}))
 return {topic:'topic'+i,detail:['https://example.org'],lesson:'x'.repeat(801),example:'x'.repeat(151),online:items.slice(0,10),offline:items.slice(10)}
})
await db.query("update cbt_jobs set status='review',parts=$1,brief=$2",[JSON.stringify(parts),JSON.stringify({topics:parts.map(p=>({name:p.topic,url:p.detail[0]}))})])
await assert.rejects(query("select cbt_stage(id,'stale',gen_random_uuid(),false) from cbt_jobs"),/Review required/)
const stage='select cbt_stage(id,md5(parts::text),gen_random_uuid(),true) as receipt from cbt_jobs'
const [row]=await query(stage)
assert.equal(row.receipt.questions,100)
assert.equal((await query('select * from practice_questions')).length,100)
assert.equal((await query('select * from practice_exams where not published and is_frozen')).length,1)
assert.equal((await query('select * from student_resources where not is_published')).length,1)
assert.equal((await query('select * from unibix_offline_practice_packs where not is_published and jsonb_array_length(questions)=20')).length,1)
await assert.rejects(query(stage),/Review required/)
const release="select cbt_release(current_date,'0900',jsonb_build_array(receipt)) from cbt_jobs"
await assert.rejects(query(release.replace('0900','0920')),/Outside window/)
await db.exec("update practice_exams set is_frozen=false")
await assert.rejects(query(release),/Approval or pair changed/)
await db.exec("update practice_exams set is_frozen=true")
await query(release)
await assert.rejects(query(release),/Receipt mismatch/)
console.log('Isolated SQL migration, budget, leases, review digest, private staging and replay passed')
} catch(e){console.error(e.message,e.where);process.exitCode=1} finally {await db.close()}
