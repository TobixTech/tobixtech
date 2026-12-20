const {PGlite}=require('@electric-sql/pglite'),fs=require('fs')
;(async()=>{
const db=new PGlite()
try{
await db.exec("create role anon; create role authenticated; create role service_role bypassrls;create schema auth;create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,deleted_at timestamptz,raw_app_meta_data jsonb,is_anonymous boolean default false,banned_until timestamptz);grant usage on schema auth to service_role;grant select on auth.users to service_role;")
for(const path of ['scripts/332_unibix_anonymous_talk','scripts/unibix_marketplace_batch','scripts/unibix_marketplace_move_out','scripts/unibix_weekly_cbt_pilot','scripts/unibix_weekly_cbt_leaderboard','scripts/tests/unibix_campus_batch_permissions.test','scripts/tests/unibix_weekly_cbt_pilot.test','supabase/migrations/20261204160000_drops','scripts/unibix_weekly_cbt_airtime_rewards','scripts/tests/unibix_weekly_cbt_airtime_rewards.test']){
try{await db.exec(fs.readFileSync(path+'.sql','utf8'));console.log('PASS',path)}
catch(e){console.log('FAIL',path,e.message,e.where?.slice(0,170));await db.exec("ROLLBACK");process.exitCode=1}
}
}finally{await db.close()}
})()
