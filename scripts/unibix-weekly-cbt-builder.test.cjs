// Local isolated PostgreSQL; only synthetic questions. Run with PGLite installed.
const fs=require('node:fs');const path=require('node:path');
const {PGlite}=require(process.env.PGLITE_PATH||'@electric-sql/pglite');const assert=require('node:assert/strict');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
(async()=>{const db=new PGlite();await db.exec("create role anon;create role authenticated;create role service_role bypassrls;\ncreate table public.practice_exams(id uuid primary key,published boolean,is_frozen boolean,school text,title text,course_code text,department text,level text);\ncreate table public.practice_questions(id uuid primary key,exam_id uuid,question_text text,option_a text,option_b text,option_c text,option_d text,correct_option text,difficulty text);\ncreate table public.academic_course_catalog(id uuid primary key,verification_status text,school text);\ncreate table public.academic_practice_links(catalog_course_id uuid,exam_id uuid);\ncreate table public.practice_question_visuals(question_id uuid);\ngrant select on all tables in schema public to service_role;\n");
for(const p of ['scripts/unibix_weekly_cbt_pilot.sql','supabase/migrations/20261211000001_unibix_launch_controls.sql','supabase/migrations/20261212000002_unibix_weekly_draft_edit.sql','scripts/unibix_weekly_cbt_leaderboard.sql','supabase/migrations/20261224090000_unibix_weekly_cbt_builder.sql'])await db.exec(read(p));
const q=async(sql,params=[]) => (await db.query(sql,params)).rows;
const b=["00000000-0000-4000-8000-000000000001","00000000-0000-4000-8000-000000000002"];
const user="00000000-0000-4000-8000-000000000010";
for(let i=0;i<2;i++){await q("insert into practice_exams values($1,true,false,'Federal University Oye-Ekiti (FUOYE)','Fixture bank','GST 10'||$2::text,'General','100')",[b[i],i]);await q("insert into academic_course_catalog values($1,'verified','Federal University Oye-Ekiti (FUOYE)')",[b[i]]);await q("insert into academic_practice_links values($1,$1)",[b[i]]);
await q("insert into practice_questions select gen_random_uuid(),$1,'Synthetic prompt '||$2::text||' item '||n,'correct','wrong A','wrong B','wrong C','a',case when n<=14 then 'easy' else 'medium' end from generate_series(1,28) n",[b[i],i]);}
const groups=b.map((id,i)=>({bankIds:[id],subject:'Subject '+i,quotas:{easy:5,medium:5,hard:0,unknown:0}}));
const tracks=[{title:'Mixed fixture',kind:'mixed',prizeEligible:true,durationSeconds:60,groups}, {title:'Subject fixture',kind:'subject',prizeEligible:false,durationSeconds:60,groups:[{...groups[0],quotas:{easy:10,medium:10,hard:0,unknown:0}}]}];
const r=(await q("select public.unibix_cbt_builder_create('Fixture round',clock_timestamp()+interval '10 seconds',clock_timestamp()+interval '3 minutes',$1) as id",[JSON.stringify(tracks)]))[0].id;
assert.equal((await q("select public.unibix_cbt_builder_read($1) as v",[r]))[0].v.tracks.length,2);
assert.equal((await q("select public.unibix_select_weekly_round($1) as v",[r]))[0].v,true);
assert.equal((await q("select count(*)::int n from public.unibix_cbt_builder_pool"))[0].n,84);
await q("alter table public.unibix_cbt_rounds disable trigger unibix_cbt_guard_round");await q("update public.unibix_cbt_rounds set opens_at=clock_timestamp()-interval '1 second' where id=$1",[r]);await q("alter table public.unibix_cbt_rounds enable trigger unibix_cbt_guard_round");
let s=(await q("select public.unibix_cbt_builder_start($1,$2,null,'session-a') as v",[r,user]))[0].v;assert.equal(s.questions.length,20);assert.equal(s.questions.some(x=>x.correct_option),false);
let s2=(await q("select public.unibix_cbt_builder_start($1,$2,null,'session-b') as v",[r,user]))[0].v;assert.deepEqual(s.questions,s2.questions);assert.equal(s.attemptId,s2.attemptId);
let answers=Object.fromEntries(s.questions.map(x=>[x.position,x.options.indexOf('correct')+1]));
await q("select public.unibix_cbt_builder_save($1,$2,null,$3,$4,'session-b')",[r,user,s.attemptId,JSON.stringify(answers)]);
let submit=(await q("select public.unibix_cbt_builder_submit($1,$2,null,$3,$4,'session-b') as v",[r,user,s.attemptId,JSON.stringify(answers)]))[0].v;assert.ok(submit.submittedAt);
assert.equal((await q("select score from public.unibix_cbt_builder_attempts where id=$1",[s.attemptId]))[0].score,20);
assert.equal((await q("select public.unibix_cbt_builder_status($1,$2,null) as v",[r,user]))[0].v.result,null);

const tr=(await q("select id from public.unibix_cbt_builder_tracks where round_id=$1 and kind='subject'",[r]))[0].id;
const st=(await q("select public.unibix_cbt_builder_start($1,$2,$3,'session-b') as v",[r,user,tr]))[0].v;
assert.notEqual(st.attemptId,s.attemptId);assert.equal(st.questions.length,20);
await assert.rejects(q("select public.unibix_cbt_builder_save($1,$2,$3,$4,'{}','session-b')",[r,"00000000-0000-4000-8000-000000000011",tr,st.attemptId]),/attempt_not_found/);
await assert.rejects(q("select public.unibix_cbt_builder_save($1,$2,$3,$4,'{\"999\":1}','session-b')",[r,user,tr,st.attemptId]),/invalid_answers/);
await q("select public.unibix_cbt_builder_save($1,$2,$3,$4,$5,'session-b')",[r,user,tr,st.attemptId,JSON.stringify({1:st.questions[0].options.indexOf('correct')+1})]);
await q("update public.unibix_cbt_builder_attempts set started_at=clock_timestamp()-interval '2 minutes',deadline=clock_timestamp()-interval '1 second' where id=$1",[st.attemptId]);
const expired=(await q("select public.unibix_cbt_builder_submit($1,$2,$3,$4,$5,'session-b') as v",[r,user,tr,st.attemptId,JSON.stringify({2:st.questions[1].options.indexOf('correct')+1})]))[0].v;
assert.ok(expired.submittedAt);assert.equal((await q("select score from public.unibix_cbt_builder_attempts where id=$1",[st.attemptId]))[0].score,1);
assert.equal((await q("select public.unibix_cbt_builder_review($1) as v",[r]))[0].v.submissions,1);
assert.ok((await q("select public.unibix_cbt_builder_review($1) as v",[r]))[0].v.signals.some(s=>s.kind==='concurrent_session'));
assert.equal((await q("select public.unibix_cbt_builder_leaderboard($1,null) as v",[r]))[0].v,null);
await assert.rejects(q("update public.unibix_cbt_builder_tracks set title='Changed' where id=$1",[tr]),/builder_locked/);
assert.equal((await q("select has_table_privilege('authenticated','public.unibix_cbt_builder_questions','SELECT') as v"))[0].v,false);
assert.equal((await q("select has_function_privilege('anon','public.unibix_cbt_builder_start(uuid,uuid,uuid,text)','EXECUTE') as v"))[0].v,false);
await q("alter table public.unibix_cbt_rounds disable trigger unibix_cbt_guard_round");await q("update public.unibix_cbt_rounds set opens_at=clock_timestamp()-interval '3 minutes',closes_at=clock_timestamp()-interval '1 second' where id=$1",[r]);await q("alter table public.unibix_cbt_rounds enable trigger unibix_cbt_guard_round");
await q("update public.unibix_cbt_rounds set state='closed' where id=$1",[r]);await q("insert into unibix_cbt_leaderboard_releases(round_id) values($1)",[r]);
assert.equal((await q("select public.unibix_cbt_builder_leaderboard($1,null) as v",[r]))[0].v[0].score,20);
assert.equal((await q("select public.unibix_cbt_builder_leaderboard($1,$2) as v",[r,tr]))[0].v[0].score,1);
const prev=(await q("select public.unibix_create_weekly_draft('Legacy fixture',clock_timestamp()+interval '10 seconds',clock_timestamp()+interval '3 minutes',60,$1) as v",[JSON.stringify(Array.from({length:15},(_,i)=>({prompt:'Legacy fixture '+i,options:['One','Two','Three','Four'],correctOption:1})))]))[0].v;
assert.equal((await q("select public.unibix_select_weekly_round($1) as v",[prev]))[0].v,true);
assert.equal((await q("select public.unibix_cbt_builder_review($1) as v",[prev]))[0].v,null);
console.log('OK');await db.close()})().catch(e=>{console.error(e);process.exit(1)})
