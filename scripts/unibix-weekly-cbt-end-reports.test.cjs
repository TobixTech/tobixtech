// Isolated PostgreSQL lifecycle regression. Synthetic questions only.
const fs=require('node:fs');const path=require('node:path');const {PGlite}=require(process.env.PGLITE_PATH||'@electric-sql/pglite');const assert=require('node:assert/strict');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
(async()=>{const db=new PGlite();await db.exec("create role anon;create role authenticated;create role service_role bypassrls;\ncreate table public.practice_exams(id uuid primary key,published boolean,is_frozen boolean,school text,title text,course_code text,department text,level text);\ncreate table public.practice_questions(id uuid primary key,exam_id uuid,question_text text,option_a text,option_b text,option_c text,option_d text,correct_option text,difficulty text);\ncreate table public.academic_course_catalog(id uuid primary key,verification_status text,school text);\ncreate table public.academic_practice_links(catalog_course_id uuid,exam_id uuid);\ncreate table public.practice_question_visuals(question_id uuid);\ngrant select on all tables in schema public to service_role;\n");
for(const p of ['scripts/unibix_weekly_cbt_pilot.sql','supabase/migrations/20261211000001_unibix_launch_controls.sql','supabase/migrations/20261212000002_unibix_weekly_draft_edit.sql','scripts/unibix_weekly_cbt_leaderboard.sql','supabase/migrations/20261224090000_unibix_weekly_cbt_builder.sql'])await db.exec(read(p));
await db.exec("create table public.unibix_cbt_airtime_rewards(round_id uuid primary key references public.unibix_cbt_rounds(id),awarded_count integer);grant select on public.unibix_cbt_airtime_rewards to service_role");
await db.exec(read('supabase/migrations/20261224110000_unibix_weekly_cbt_lifecycle.sql'));await db.exec('create table public.user_profiles(auth_user_id uuid,name text);grant select on public.user_profiles to service_role');await db.exec(read('supabase/migrations/20261224130000_unibix_weekly_cbt_end_reports.sql'));
const q=async(sql,params=[]) => (await db.query(sql,params)).rows;
const b=["00000000-0000-4000-8000-000000000001","00000000-0000-4000-8000-000000000002"];
const user="00000000-0000-4000-8000-000000000010";
for(let i=0;i<2;i++){await q("insert into practice_exams values($1,true,false,'Federal University Oye-Ekiti (FUOYE)','Fixture bank','GST 10'||$2::text,'General','100')",[b[i],i]);await q("insert into academic_course_catalog values($1,'verified','Federal University Oye-Ekiti (FUOYE)')",[b[i]]);await q("insert into academic_practice_links values($1,$1)",[b[i]]);
await q("insert into practice_questions select gen_random_uuid(),$1,'Synthetic prompt '||$2::text||' item '||n,'correct','wrong A','wrong B','wrong C','a',case when n<=14 then 'easy' else 'medium' end from generate_series(1,28) n",[b[i],i]);}
const groups=b.map((id,i)=>({bankIds:[id],subject:'Subject '+i,quotas:{easy:5,medium:5,hard:0,unknown:0}}));
const tracks=[{title:'Mixed fixture',kind:'mixed',prizeEligible:true,durationSeconds:60,groups}, {title:'Subject fixture',kind:'subject',prizeEligible:false,durationSeconds:60,groups:[{...groups[0],quotas:{easy:10,medium:10,hard:0,unknown:0}}]}];


await q("insert into user_profiles values($1,'Fixture Student')",[user]);
const r=(await q("select public.unibix_cbt_builder_create('End fixture',clock_timestamp()+interval '2 minutes',clock_timestamp()+interval '10 minutes',$1) as id",[JSON.stringify(tracks)]))[0].id;
await q("select public.unibix_cbt_schedule_round($1,1)",[r]);await assert.rejects(q("select public.unibix_cbt_end_round($1,2)",[r]),/round_not_endable/);
await q("alter table public.unibix_cbt_rounds disable trigger unibix_cbt_guard_round");await q("update public.unibix_cbt_rounds set opens_at=clock_timestamp()-interval '1 second' where id=$1",[r]);await q("alter table public.unibix_cbt_rounds enable trigger unibix_cbt_guard_round");
const s=(await q("select public.unibix_cbt_builder_start($1,$2,null,'session-a') as v",[r,user]))[0].v;
await q("select public.unibix_cbt_builder_save($1,$2,null,$3,$4,'session-a')",[r,user,s.attemptId,JSON.stringify({1:s.questions[0].options.indexOf('correct')+1})]);
await db.exec("set role service_role");
const pre=(await q("select public.unibix_cbt_admin_attempt($1,$2) as v",[r,s.attemptId]))[0].v;assert.equal(pre.questions[0].correctOption,null);assert.equal(pre.answersAvailable,true);assert.ok(pre.label.startsWith('Fixture Student'));assert.equal(pre.user_id,undefined);
await assert.rejects(q("update public.unibix_cbt_rounds set state='closed',ended_at=clock_timestamp(),draft_revision=3 where id=$1",[r]),/round_not_endable/);
await assert.rejects(q("select public.unibix_cbt_end_round($1,1)",[r]),/stale_round_revision/);
await db.exec('begin');await q("select public.unibix_cbt_end_round($1,2)",[r]);await db.exec('rollback');assert.equal((await q("select state from public.unibix_cbt_rounds where id=$1",[r]))[0].state,'open');assert.equal((await q("select submitted_at from public.unibix_cbt_builder_attempts where id=$1",[s.attemptId]))[0].submitted_at,null);
const ended=(await q("select public.unibix_cbt_end_round($1,2) as v",[r]))[0].v;assert.equal(ended.state,'closed');assert.ok(ended.ended_at);
const report=(await q("select public.unibix_cbt_admin_report($1,0,1) as v",[r]))[0].v;assert.equal(report.summary.submitted,1);assert.equal(report.rows[0].score,1);assert.equal(report.total,1);assert.equal(report.rows[0].rank,1);assert.ok(report.rows[0].elapsedSeconds>=0);assert.equal(report.rewardCount,0);assert.equal(report.leaderboardPublished,false);
const post=(await q("select public.unibix_cbt_admin_attempt($1,$2) as v",[r,s.attemptId]))[0].v;assert.equal(post.questions[0].isCorrect,true);assert.equal(post.questions[1].isCorrect,false);
assert.equal((await q("select public.unibix_cbt_builder_leaderboard($1,null) as v",[r]))[0].v,null);
assert.equal((await q("select public.unibix_cbt_builder_status($1,$2,null) as v",[r,user]))[0].v.result,null);
assert.ok((await q("select closes_at>clock_timestamp() future from public.unibix_cbt_rounds where id=$1",[r]))[0].future);
await q("insert into public.unibix_cbt_leaderboard_releases(round_id) values($1)",[r]);
assert.equal((await q("select public.unibix_cbt_builder_leaderboard($1,null) as v",[r]))[0].v[0].score,1);
assert.deepEqual((await q("select public.unibix_cbt_builder_status($1,$2,null) as v",[r,user]))[0].v.result,{score:1,total:20});
await assert.rejects(q("select public.unibix_cbt_builder_start($1,gen_random_uuid(),null,'session-b')",[r]),/round_not_open/);
const legacy=(await q("select public.unibix_create_weekly_draft('Legacy fixture',clock_timestamp()+interval '3 minutes',clock_timestamp()+interval '10 minutes',60,$1) as id",[JSON.stringify(Array.from({length:15},(_,i)=>({prompt:'Legacy fixture '+i,options:['One','Two','Three','Four'],correctOption:1})))]))[0].id;
await q("select public.unibix_cbt_schedule_round($1,1)",[legacy]);await db.exec("reset role");await q("alter table public.unibix_cbt_rounds disable trigger unibix_cbt_guard_round");await q("update public.unibix_cbt_rounds set opens_at=clock_timestamp()-interval '1 second' where id=$1",[legacy]);await q("alter table public.unibix_cbt_rounds enable trigger unibix_cbt_guard_round");await db.exec("set role service_role");
const old=(await q("select public.unibix_cbt_start($1,$2) as v",[legacy,user]))[0].v;
const incomplete=(await q("select public.unibix_cbt_start($1,gen_random_uuid()) as v",[legacy]))[0].v;
await assert.rejects(q("update public.unibix_cbt_rounds set state='closed' where id=$1",[legacy]),/round_not_ended/);
await q("select public.unibix_cbt_submit($1,$2,$3,$4)",[legacy,user,old.attemptId,JSON.stringify({1:1,2:2})]);await q("select public.unibix_cbt_end_round($1,2)",[legacy]);
await assert.rejects(q("select public.unibix_cbt_start($1,gen_random_uuid())",[legacy]),/round_not_open/);
assert.equal((await q("select public.unibix_cbt_admin_attempt($1,$2) as v",[legacy,s.attemptId]))[0].v,null);
const saved=(await q("select public.unibix_cbt_admin_attempt($1,$2) as v",[legacy,old.attemptId]))[0].v;assert.equal(saved.answersAvailable,true);assert.equal(saved.score,1);assert.equal(saved.questions[1].selectedOption,2);assert.equal(saved.questions[0].isCorrect,true);assert.equal(saved.rank,1);
assert.equal((await q("select public.unibix_cbt_leaderboard($1) as v",[legacy]))[0].v,null);
assert.ok((await q("select closes_at>clock_timestamp() future from public.unibix_cbt_rounds where id=$1",[legacy]))[0].future);
await q("insert into public.unibix_cbt_leaderboard_releases(round_id) values($1)",[legacy]);
assert.equal((await q("select public.unibix_cbt_leaderboard($1) as v",[legacy]))[0].v[0].score,1);
const missing=(await q("select public.unibix_cbt_admin_attempt($1,$2) as v",[legacy,incomplete.attemptId]))[0].v;assert.equal(missing.answersAvailable,false);assert.equal(missing.score,0);assert.equal(missing.questions[0].isCorrect,null);
assert.equal((await q("select has_function_privilege('anon','public.unibix_cbt_admin_report(uuid,integer,integer)','EXECUTE') as v"))[0].v,false);
assert.equal((await q("select has_function_privilege('authenticated','public.unibix_cbt_end_round(uuid,integer)','EXECUTE') as v"))[0].v,false);

const passed=(await q("select public.unibix_create_weekly_draft('Clock-ended fixture',clock_timestamp()+interval '3 minutes',clock_timestamp()+interval '10 minutes',60,$1) as id",[JSON.stringify(Array.from({length:15},(_,i)=>({prompt:'Clock fixture '+i,options:['One','Two','Three','Four'],correctOption:1})))]))[0].id;
await q("select public.unibix_cbt_schedule_round($1,1)",[passed]);await db.exec("reset role");await q("alter table public.unibix_cbt_rounds disable trigger unibix_cbt_guard_round");await q("update public.unibix_cbt_rounds set opens_at=clock_timestamp()-interval '3 minutes',closes_at=clock_timestamp()-interval '1 second' where id=$1",[passed]);await q("alter table public.unibix_cbt_rounds enable trigger unibix_cbt_guard_round");await db.exec("set role service_role");
const fin=(await q("select public.unibix_cbt_end_round($1,2) as v",[passed]))[0].v;assert.equal(fin.state,'closed');assert.equal(Date.parse(fin.ended_at),(await q("select closes_at from public.unibix_cbt_rounds where id=$1",[passed]))[0].closes_at.getTime());
assert.equal((await q("select public.unibix_cbt_leaderboard($1) as v",[passed]))[0].v,null);await q("insert into public.unibix_cbt_leaderboard_releases(round_id) values($1)",[passed]);assert.deepEqual((await q("select public.unibix_cbt_leaderboard($1) as v",[passed]))[0].v,[]);
console.log('End reports and explicit early release OK');await db.close()})().catch(e=>{console.error(e);process.exit(1)})
