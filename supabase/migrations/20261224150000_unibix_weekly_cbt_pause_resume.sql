-- Explicit pause/resume/reopen. Deployment changes no round or student attempt.
alter table public.unibix_cbt_rounds add column paused_at timestamptz,add column effective_closes_at timestamptz,
 add constraint unibix_cbt_pause_only_open check(paused_at is null or state='open'),
 add constraint unibix_cbt_effective_close_valid check(effective_closes_at is null or effective_closes_at>=closes_at);
alter table public.unibix_cbt_rounds drop constraint unibix_cbt_early_end_valid,
 add constraint unibix_cbt_early_end_valid check(ended_at is null or (state='closed' and ended_at between opens_at and coalesce(effective_closes_at,closes_at)));
alter table public.unibix_cbt_round_attempts add column initial_deadline timestamptz,add column paused_duration interval not null default interval '0' check(paused_duration>=interval '0');
alter table public.unibix_cbt_builder_attempts add column initial_deadline timestamptz,add column paused_duration interval not null default interval '0' check(paused_duration>=interval '0');
create table public.unibix_cbt_pause_events(
 id uuid primary key default gen_random_uuid(),round_id uuid not null references public.unibix_cbt_rounds(id),actor uuid not null,
 action text not null check(action in('pause','resume','reopen')),event_at timestamptz not null,
 previous_close timestamptz not null,new_close timestamptz not null,previous_revision integer not null,new_revision integer not null
);
alter table public.unibix_cbt_pause_events enable row level security;
revoke all on public.unibix_cbt_pause_events from public,anon,authenticated,service_role;
grant select on public.unibix_cbt_pause_events to service_role;

create function public.unibix_cbt_pause_manage(p_actor uuid,p_round uuid,p_revision integer,p_action text,p_minutes integer default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare r public.unibix_cbt_rounds%rowtype; selected uuid; event_time timestamptz; close_time timestamptz; next_close timestamptz; elapsed interval; a uuid; prev_rev integer;
begin
 if p_actor is null or p_action not in('pause','resume','reopen') or p_action is null then raise exception 'invalid_pause_action';end if;
 select active_round_id into selected from public.unibix_launch_controls where feature='weeklyCbt' for update;
 if not found then raise exception 'round_not_found';end if;
 select * into r from public.unibix_cbt_rounds where id=p_round for update;
 if not found then raise exception 'round_not_found';end if;
 if p_revision is distinct from r.draft_revision then raise exception 'stale_round_revision';end if;
 if selected is distinct from r.id or r.state<>'open' or r.archived_at is not null or r.ended_at is not null then raise exception 'round_pause_not_allowed';end if;
 event_time:=clock_timestamp();close_time:=coalesce(r.effective_closes_at,r.closes_at);next_close:=close_time;prev_rev:=r.draft_revision;
 if exists(select 1 from public.unibix_cbt_leaderboard_releases where round_id=r.id)
 or exists(select 1 from public.unibix_cbt_airtime_rewards where round_id=r.id)
 or exists(select 1 from public.unibix_cbt_ai_awards where round_id=r.id) then raise exception 'round_review_locked';end if;
 if p_action='pause' then
  if r.paused_at is not null or event_time<r.opens_at or event_time>=close_time then raise exception 'round_pause_not_allowed';end if;
  -- Expired attempts are sealed before the freeze. They can never receive a second attempt.
  for a in select x.id from public.unibix_cbt_builder_attempts x join public.unibix_cbt_builder_tracks t on t.id=x.track_id
    where t.round_id=r.id and x.submitted_at is null and x.deadline<=event_time order by x.id
  loop perform public.unibix_cbt_builder_seal(a,event_time);end loop;
  update public.unibix_cbt_round_attempts set submitted_at=deadline,score=0 where round_id=r.id and submitted_at is null and deadline<=event_time;
  update public.unibix_cbt_rounds set paused_at=event_time,draft_revision=draft_revision+1 where id=r.id returning * into r;
 elsif p_action='resume' then
  if r.paused_at is null then raise exception 'round_resume_not_allowed';end if;
  elapsed:=event_time-r.paused_at;next_close:=close_time+elapsed;
  update public.unibix_cbt_builder_attempts x set initial_deadline=coalesce(x.initial_deadline,x.deadline),deadline=x.deadline+elapsed,paused_duration=x.paused_duration+elapsed
    from public.unibix_cbt_builder_tracks t where t.id=x.track_id and t.round_id=r.id and x.submitted_at is null and x.deadline>r.paused_at;
  update public.unibix_cbt_round_attempts set initial_deadline=coalesce(initial_deadline,deadline),deadline=deadline+elapsed,paused_duration=paused_duration+elapsed
    where round_id=r.id and submitted_at is null and deadline>r.paused_at;
  update public.unibix_cbt_rounds set paused_at=null,effective_closes_at=next_close,draft_revision=draft_revision+1 where id=r.id returning * into r;
 else
  if r.paused_at is not null or event_time<close_time or p_minutes is null or p_minutes not between 1 and 60 or p_minutes*60<r.duration_seconds then raise exception 'round_reopen_not_allowed';end if;
  -- After expiry, seal any unfinished old attempts (no revival), then allow only never-attempted users.
  for a in select x.id from public.unibix_cbt_builder_attempts x join public.unibix_cbt_builder_tracks t on t.id=x.track_id
   where t.round_id=r.id and x.submitted_at is null order by x.id
  loop perform public.unibix_cbt_builder_seal(a,close_time);end loop;
  update public.unibix_cbt_round_attempts set submitted_at=least(deadline,close_time),score=0 where round_id=r.id and submitted_at is null;
  next_close:=event_time+make_interval(mins=>p_minutes);
  update public.unibix_cbt_rounds set effective_closes_at=next_close,draft_revision=draft_revision+1 where id=r.id returning * into r;
 end if;
 insert into public.unibix_cbt_pause_events(round_id,actor,action,event_at,previous_close,new_close,previous_revision,new_revision)
 values(r.id,p_actor,p_action,event_time,close_time,next_close,prev_rev,r.draft_revision);
 return jsonb_build_object('id',r.id,'state',r.state,'draft_revision',r.draft_revision,'archived_at',r.archived_at,'ended_at',r.ended_at,'paused_at',r.paused_at,'effective_closes_at',r.effective_closes_at);
end $$;
revoke all on function public.unibix_cbt_pause_manage(uuid,uuid,integer,text,integer) from public,anon,authenticated;
grant execute on function public.unibix_cbt_pause_manage(uuid,uuid,integer,text,integer) to service_role;

create or replace function public.unibix_cbt_guard_round() returns trigger
language plpgsql security invoker set search_path='' as $$
declare a uuid; privileged boolean; selected uuid;
begin
 if old.ended_at is not distinct from new.ended_at and (old.paused_at is distinct from new.paused_at or old.effective_closes_at is distinct from new.effective_closes_at) then
  select current_user=pg_get_userbyid(proowner) into privileged from pg_proc where oid='public.unibix_cbt_pause_manage(uuid,uuid,integer,text,integer)'::regprocedure;
  select active_round_id into selected from public.unibix_launch_controls where feature='weeklyCbt';
  if privileged is distinct from true or old.state<>'open' or new.state<>'open' or selected is distinct from old.id or new.draft_revision<>old.draft_revision+1
  or (new.id,new.slug,new.title,new.opens_at,new.closes_at,new.duration_seconds,new.builder_version,new.archived_at)
    is distinct from (old.id,old.slug,old.title,old.opens_at,old.closes_at,old.duration_seconds,old.builder_version,old.archived_at) then raise exception 'round_pause_locked';end if;
  return new;
 end if;
 if old.ended_at is distinct from new.ended_at then
  select current_user=pg_get_userbyid(proowner) into privileged from pg_proc where oid='public.unibix_cbt_end_round(uuid,integer)'::regprocedure;
  select active_round_id into selected from public.unibix_launch_controls where feature='weeklyCbt';
  if privileged is distinct from true or old.state<>'open' or new.state<>'closed' or old.ended_at is not null
    or new.ended_at is null or new.ended_at<old.opens_at or new.ended_at>least(coalesce(old.paused_at,clock_timestamp()),coalesce(old.effective_closes_at,old.closes_at))
    or new.paused_at is not null or new.effective_closes_at is distinct from old.effective_closes_at or selected is distinct from old.id or old.archived_at is distinct from new.archived_at or new.draft_revision<>old.draft_revision+1
    or (new.id,new.slug,new.title,new.opens_at,new.closes_at,new.duration_seconds,new.builder_version)
       is distinct from (old.id,old.slug,old.title,old.opens_at,old.closes_at,old.duration_seconds,old.builder_version)
  then raise exception 'round_not_endable';end if;
  for a in select x.id from public.unibix_cbt_builder_attempts x join public.unibix_cbt_builder_tracks t on t.id=x.track_id
    where t.round_id=old.id and x.submitted_at is null order by x.id
  loop perform public.unibix_cbt_builder_seal(a,new.ended_at);end loop;
  update public.unibix_cbt_round_attempts set submitted_at=least(deadline,new.ended_at),score=0 where round_id=old.id and submitted_at is null;
  return new;
 end if;
 if old.builder_version<>new.builder_version then raise exception 'round_version_locked';end if;
 if old.state='closed' then raise exception 'round_closed';end if;
 -- For privileged lifecycle transitions only, confirm owner of the narrowly scoped definer RPC.
 -- This uses the database role, not a forgeable request header or custom GUC.
 if old.archived_at is distinct from new.archived_at or (old.state='open' and new.state='draft') then
  select current_user=pg_get_userbyid(proowner) into privileged from pg_proc where oid='public.unibix_cbt_manage_round(uuid,integer,text)'::regprocedure;
  if privileged is distinct from true or new.draft_revision<>old.draft_revision+1 or
    (new.id,new.slug,new.title,new.opens_at,new.closes_at,new.duration_seconds) is distinct from (old.id,old.slug,old.title,old.opens_at,old.closes_at,old.duration_seconds)
    or public.unibix_cbt_round_has_history(old.id) then raise exception 'round_lifecycle_locked';end if;
  select active_round_id into selected from public.unibix_launch_controls where feature='weeklyCbt';
  if old.state='open' and new.state='draft' then
   if old.archived_at is not null or new.archived_at is not null or old.opens_at<=clock_timestamp() or selected is distinct from old.id
   or exists(select 1 from public.unibix_cbt_builder_pool p join public.unibix_cbt_builder_tracks t on t.id=p.track_id where t.round_id=old.id)
   then raise exception 'round_not_unschedulable';end if;
  elsif old.state<>'draft' or new.state<>'draft' or selected is not distinct from old.id
   then raise exception 'round_lifecycle_locked';
  end if;
  return new;
 end if;
 if old.archived_at is not null then raise exception 'round_archived';end if;
 if old.state='open' and (new.state<>'closed' or
   (new.id,new.slug,new.title,new.opens_at,new.closes_at,new.duration_seconds) is distinct from
   (old.id,old.slug,old.title,old.opens_at,old.closes_at,old.duration_seconds)) then raise exception 'round_locked';end if;
 if old.state='open' and new.state='closed' and (old.paused_at is not null or clock_timestamp()<coalesce(old.effective_closes_at,old.closes_at)) then raise exception 'round_not_ended';end if;
 if old.state='draft' then
  if new.state='closed' then raise exception 'invalid_round_transition';end if;
  if new.state='open' then
   if old.builder_version=1 then perform public.unibix_cbt_builder_snapshot(old.id);
   elsif (select count(*) from public.unibix_cbt_round_questions q where q.round_id=old.id)<15 then raise exception 'round_question_bank_incomplete';end if;
  end if;
 elsif old.builder_version=1 and new.state='closed' then
  if (old.paused_at is not null or clock_timestamp()<coalesce(old.effective_closes_at,old.closes_at)) then raise exception 'round_not_ended';end if;
  for a in select x.id from public.unibix_cbt_builder_attempts x join public.unibix_cbt_builder_tracks t on t.id=x.track_id
    where t.round_id=old.id and x.submitted_at is null order by x.id
  loop perform public.unibix_cbt_builder_seal(a,clock_timestamp());end loop;
 end if;
 return new;
end $$;

create or replace function public.unibix_cbt_end_round(p_round uuid,p_revision integer)
returns jsonb language plpgsql security definer set search_path='' as $$
declare r public.unibix_cbt_rounds%rowtype; selected uuid; ended timestamptz;
begin
 select active_round_id into selected from public.unibix_launch_controls where feature='weeklyCbt' for update;
 if not found then raise exception 'round_not_found';end if;
 select * into r from public.unibix_cbt_rounds where id=p_round for update;
 if not found then raise exception 'round_not_found';end if;
 if p_revision is distinct from r.draft_revision then raise exception 'stale_round_revision';end if;
 ended:=least(coalesce(r.paused_at,clock_timestamp()),coalesce(r.effective_closes_at,r.closes_at));
 if selected is distinct from r.id or r.state<>'open' or r.archived_at is not null or ended<r.opens_at
 then raise exception 'round_not_endable';end if;
 update public.unibix_cbt_rounds set ended_at=ended,paused_at=null,state='closed',draft_revision=draft_revision+1 where id=r.id returning * into r;
 return jsonb_build_object('id',r.id,'state',r.state,'draft_revision',r.draft_revision,'archived_at',r.archived_at,'ended_at',r.ended_at,'paused_at',r.paused_at,'effective_closes_at',r.effective_closes_at);
end $$;

create or replace function public.unibix_cbt_submit(p_round uuid,p_user uuid,p_attempt uuid,p_answers jsonb) returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare
  r public.unibix_cbt_rounds%rowtype;
  a public.unibix_cbt_round_attempts%rowtype;
  t timestamptz;
  n integer;
begin
  select * into r from public.unibix_cbt_rounds where id = p_round for share;
  select * into a from public.unibix_cbt_round_attempts
  where id = p_attempt and user_id = p_user and round_id = p_round for update;
  if a.id is null then raise exception 'attempt_not_found'; end if;
  if a.submitted_at is not null then return jsonb_build_object('submittedAt',a.submitted_at); end if;
  if r.paused_at is not null then raise exception 'round_paused';end if;
  t := clock_timestamp();
  if r.state <> 'open' or t > a.deadline or t > coalesce(r.effective_closes_at,r.closes_at) then raise exception 'attempt_closed'; end if;
  if p_answers is null or jsonb_typeof(p_answers) <> 'object' then raise exception 'invalid_answers'; end if;
  if exists (
    select 1 from jsonb_each(p_answers) e(key,value)
    left join public.unibix_cbt_round_questions q on q.round_id = p_round and q.position::text = e.key
    where q.position is null or e.value not in ('1'::jsonb,'2'::jsonb,'3'::jsonb,'4'::jsonb)
  ) then raise exception 'invalid_answers'; end if;
  select count(*)::integer into n from public.unibix_cbt_round_questions q
  where q.round_id = p_round and p_answers -> (q.position::text) = to_jsonb(q.correct_option);
  update public.unibix_cbt_round_attempts set score = n, submitted_at = t, answers = p_answers where id = a.id;
  return jsonb_build_object('submittedAt',t);
end;
$$;

CREATE OR REPLACE FUNCTION public.unibix_cbt_builder_status(p_round uuid, p_user uuid, p_track uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare r public.unibix_cbt_rounds%rowtype; tr public.unibix_cbt_builder_tracks%rowtype; a public.unibix_cbt_builder_attempts%rowtype; idd uuid; released boolean; choices jsonb; n timestamptz:=clock_timestamp();
begin
 if p_user is null then raise exception 'identity_required';end if;
 select * into r from public.unibix_cbt_rounds where id=p_round and builder_version=1 for share;
 if not found or r.state='draft' then raise exception 'round_not_open';end if;
 tr:=public.unibix_cbt_builder_pick(p_round,p_track);
 for idd in select x.id from public.unibix_cbt_builder_attempts x join public.unibix_cbt_builder_tracks t on t.id=x.track_id
 where t.round_id=p_round and x.user_id=p_user and x.submitted_at is null and x.deadline<=coalesce(r.paused_at,n) order by x.id
 loop perform public.unibix_cbt_builder_seal(idd,coalesce(r.paused_at,n));end loop;
 released:=r.state='closed' and coalesce(r.ended_at,r.effective_closes_at,r.closes_at)<=n and exists(select 1 from public.unibix_cbt_leaderboard_releases where round_id=p_round and released_at<=n);
 select * into a from public.unibix_cbt_builder_attempts where track_id=tr.id and user_id=p_user;
 select jsonb_agg(jsonb_build_object('id',t.id,'title',t.title,'kind',t.kind,'prizeEligible',t.prize_eligible,'questionCount',t.question_count,'duration_seconds',t.duration_seconds,
 'attempt',case when x.id is not null then jsonb_build_object('deadline',x.deadline+case when r.paused_at is not null and x.submitted_at is null then n-r.paused_at else interval '0' end,'submitted_at',x.submitted_at) end,
 'result',case when released and x.submitted_at is not null then jsonb_build_object('score',x.score,'total',t.question_count) end)
 order by t.kind,t.title,t.id) into choices
 from public.unibix_cbt_builder_tracks t left join public.unibix_cbt_builder_attempts x on x.track_id=t.id and x.user_id=p_user where t.round_id=p_round;
 return jsonb_build_object('round',jsonb_build_object('id',r.id,'title',r.title,'state',case when r.paused_at is not null then 'paused' else r.state end,'opens_at',r.opens_at,'closes_at',coalesce(r.effective_closes_at,r.closes_at)+case when r.paused_at is not null then n-r.paused_at else interval '0' end,'scheduled_closes_at',r.closes_at,'paused_at',r.paused_at,'ended_at',r.ended_at,'duration_seconds',tr.duration_seconds,'questionCount',tr.question_count),
 'trackId',tr.id,'tracks',choices,'attempt',case when a.id is not null then jsonb_build_object('deadline',a.deadline+case when r.paused_at is not null and a.submitted_at is null then n-r.paused_at else interval '0' end,'submitted_at',a.submitted_at) end,
 'leaderboardReleased',released,'result',case when released and a.submitted_at is not null then jsonb_build_object('score',a.score,'total',tr.question_count) end,'serverNow',n);
end $function$;

create or replace function public.unibix_cbt_builder_start(p_round uuid,p_user uuid,p_track uuid,p_session text default null) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare r public.unibix_cbt_rounds%rowtype; tr public.unibix_cbt_builder_tracks%rowtype; a public.unibix_cbt_builder_attempts%rowtype; t timestamptz; g jsonb; i integer:=0; d text; picked uuid[]:=array[]::uuid[]; batch uuid[]; qs jsonb;
begin
 if p_user is null then raise exception 'identity_required';end if;
 select * into r from public.unibix_cbt_rounds where id=p_round and builder_version=1 for share;
 if not found or r.state='draft' then raise exception 'round_not_open';end if;
 if r.paused_at is not null then raise exception 'round_paused';end if;
 tr:=public.unibix_cbt_builder_pick(p_round,p_track);
 -- Advisory lock serializes concurrent starts before checking for an existing attempt.
 perform pg_advisory_xact_lock(hashtextextended(tr.id::text||p_user::text,0));
 select * into a from public.unibix_cbt_builder_attempts where track_id=tr.id and user_id=p_user for update;
 t:=clock_timestamp();
 if a.id is null then
  if r.state<>'open' or t<r.opens_at or t>=coalesce(r.effective_closes_at,r.closes_at) then raise exception 'round_not_open';end if;
  if t+make_interval(secs=>tr.duration_seconds)>coalesce(r.effective_closes_at,r.closes_at) then raise exception 'entry_closed';end if;
  insert into public.unibix_cbt_builder_attempts(track_id,user_id,started_at,deadline)
  values(tr.id,p_user,t,t+make_interval(secs=>tr.duration_seconds)) returning * into a;
  for g in select value from jsonb_array_elements(tr.groups) loop
   i:=i+1;
   foreach d in array array['easy','medium','hard','unknown'] loop
    select coalesce(array_agg(source_id),array[]::uuid[]) into batch from (
     select p.source_id from public.unibix_cbt_builder_pool p where p.track_id=tr.id and p.group_no=i and p.difficulty=d
     order by random() limit (g->'quotas'->>d)::integer
    ) x;
    if cardinality(batch)<>(g->'quotas'->>d)::integer then raise exception 'insufficient_builder_pool';end if;
    picked:=picked||batch;
   end loop;
  end loop;
  if cardinality(picked)<>tr.question_count then raise exception 'invalid_builder_count';end if;
  insert into public.unibix_cbt_builder_questions(attempt_id,position,source_id,prompt,options,correct_option)
  select a.id,row_number() over(order by random()),p.source_id,p.prompt,o.choices,array_position(o.permutation,p.correct_option)
  from public.unibix_cbt_builder_pool p cross join lateral (
    select array_agg(p.options[k] order by rn) choices,array_agg(k order by rn) permutation
    from (select k,random() rn from generate_series(1,4) k where p.source_id is not null) s
  ) o where p.track_id=tr.id and p.source_id=any(picked);
 end if;
 if a.submitted_at is not null or t>=a.deadline then
  return jsonb_build_object('submittedAt',public.unibix_cbt_builder_seal(a.id,t),'trackId',tr.id);
 end if;
 perform public.unibix_cbt_builder_session(a.id,p_session);
 select jsonb_agg(jsonb_build_object('position',position,'prompt',prompt,'options',options) order by position) into qs
 from public.unibix_cbt_builder_questions where attempt_id=a.id;
 return jsonb_build_object('attemptId',a.id,'deadline',a.deadline,'questions',qs,'answers',a.answers,'trackId',tr.id);
end $$;

create or replace function public.unibix_cbt_builder_save_or_submit(p_round uuid,p_user uuid,p_track uuid,p_attempt uuid,p_answers jsonb,p_session text,p_submit boolean)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare r public.unibix_cbt_rounds%rowtype; tr public.unibix_cbt_builder_tracks%rowtype; a public.unibix_cbt_builder_attempts%rowtype; t timestamptz;
begin
 select * into r from public.unibix_cbt_rounds where id=p_round and builder_version=1 for share;
 if not found or r.state='draft' then raise exception 'round_not_open';end if;
 if r.paused_at is not null then raise exception 'round_paused';end if;
 tr:=public.unibix_cbt_builder_pick(p_round,p_track);
 select * into a from public.unibix_cbt_builder_attempts where id=p_attempt and track_id=tr.id and user_id=p_user for update;
 if not found then raise exception 'attempt_not_found';end if;
 t:=clock_timestamp();
 if a.submitted_at is not null or t>=a.deadline or r.state='closed' then
  return jsonb_build_object('submittedAt',public.unibix_cbt_builder_seal(a.id,t),'trackId',tr.id,'deadline',a.deadline,'answers',a.answers);
 end if;
 if p_answers is null or jsonb_typeof(p_answers)<>'object' then raise exception 'invalid_answers';end if;
 if exists(select 1 from jsonb_each(p_answers) e left join public.unibix_cbt_builder_questions q on q.attempt_id=a.id and q.position::text=e.key
 where q.position is null or e.value not in ('1'::jsonb,'2'::jsonb,'3'::jsonb,'4'::jsonb)) then raise exception 'invalid_answers';end if;
 perform public.unibix_cbt_builder_session(a.id,p_session);
 -- Merge position updates; a delayed retry cannot erase other saved positions.
 update public.unibix_cbt_builder_attempts set answers=answers||p_answers where id=a.id returning * into a;
 if p_submit then a.submitted_at:=public.unibix_cbt_builder_seal(a.id,t);end if;
 return jsonb_build_object('submittedAt',a.submitted_at,'trackId',tr.id,'deadline',a.deadline,'answers',a.answers);
end $$;

create or replace function public.unibix_cbt_builder_signal(p_round uuid,p_user uuid,p_track uuid,p_attempt uuid,p_kind text,p_session text default null)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare tr public.unibix_cbt_builder_tracks%rowtype; a public.unibix_cbt_builder_attempts%rowtype;
begin
 perform 1 from public.unibix_cbt_rounds where id=p_round and builder_version=1 and state<>'draft' and paused_at is null for share;
 if not found then raise exception 'round_not_open';end if;
 tr:=public.unibix_cbt_builder_pick(p_round,p_track);
 select * into a from public.unibix_cbt_builder_attempts where id=p_attempt and track_id=tr.id and user_id=p_user for update;
 if not found then raise exception 'attempt_not_found';end if;
 if p_kind not in('background','foreground','copy') or p_kind is null then raise exception 'invalid_signal';end if;
 perform public.unibix_cbt_builder_session(a.id,p_session,p_kind);return jsonb_build_object('recorded',true);
end $$;

create or replace function public.unibix_cbt_builder_review(p_round uuid) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare a uuid;n timestamptz:=clock_timestamp();
begin
 select coalesce(paused_at,n) into n from public.unibix_cbt_rounds where id=p_round and builder_version=1 for share;
 if not found then return null;end if;
 for a in select x.id from public.unibix_cbt_builder_attempts x join public.unibix_cbt_builder_tracks t on t.id=x.track_id where t.round_id=p_round and x.submitted_at is null and x.deadline<=n order by x.id
 loop perform public.unibix_cbt_builder_seal(a,n);end loop;
 return jsonb_build_object('submissions',(select count(*) from public.unibix_cbt_builder_attempts x join public.unibix_cbt_builder_tracks t on t.id=x.track_id where t.round_id=p_round and t.prize_eligible and x.submitted_at is not null),
 'signals',(select coalesce(jsonb_agg(to_jsonb(z)),'[]'::jsonb) from (select x.id "attemptId",t.id "trackId",s.kind,s.count from public.unibix_cbt_builder_signals s join public.unibix_cbt_builder_attempts x on x.id=s.attempt_id join public.unibix_cbt_builder_tracks t on t.id=x.track_id where t.round_id=p_round order by x.id,s.kind limit 300) z));
end $$;

create or replace function public.unibix_cbt_start(p_round uuid, p_user uuid) returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare
  r public.unibix_cbt_rounds%rowtype;
  a public.unibix_cbt_round_attempts%rowtype;
  t timestamptz;
  questions jsonb;
begin
  if p_user is null then raise exception 'identity_required'; end if;
  select * into r from public.unibix_cbt_rounds where id = p_round for share;
  if r.paused_at is not null then raise exception 'round_paused';end if;
  t := clock_timestamp();
  if r.state is distinct from 'open' or t < r.opens_at or t >= coalesce(r.effective_closes_at,r.closes_at) then
    raise exception 'round_not_open';
  end if;
  if t + make_interval(secs => r.duration_seconds) <= coalesce(r.effective_closes_at,r.closes_at) then
    insert into public.unibix_cbt_round_attempts(round_id,user_id,started_at,deadline)
    values (p_round,p_user,t,t + make_interval(secs => r.duration_seconds))
    on conflict(round_id,user_id) do nothing;
  end if;
  select * into a from public.unibix_cbt_round_attempts where round_id = p_round and user_id = p_user for share;
  if a.id is null then raise exception 'entry_closed'; end if;
  if a.submitted_at is not null or clock_timestamp() > a.deadline then raise exception 'attempt_finished'; end if;
  select jsonb_agg(jsonb_build_object('position',position,'prompt',prompt,'options',options) order by position)
  into questions from public.unibix_cbt_round_questions where round_id = p_round;
  return jsonb_build_object('attemptId',a.id,'deadline',a.deadline,'questions',questions);
end;
$$;

create or replace function public.unibix_select_weekly_round(p_round uuid)
returns boolean language plpgsql security invoker set search_path='' as $$
declare v_current uuid;
begin
 select active_round_id into v_current from public.unibix_launch_controls where feature='weeklyCbt' for update;
 if not found then return false;end if;
 if v_current=p_round then return exists(select from public.unibix_cbt_rounds where id=p_round and state='open' and archived_at is null);end if;
 if exists(select from public.unibix_cbt_rounds where id=v_current and state='open' and (paused_at is not null or coalesce(effective_closes_at,closes_at)>clock_timestamp())) then return false;end if;
 update public.unibix_cbt_rounds set state='open',draft_revision=draft_revision+1 where id=p_round and state='draft' and archived_at is null
   and opens_at>clock_timestamp() and closes_at>opens_at;
 if not found then return false;end if;
 update public.unibix_launch_controls set active_round_id=p_round where feature='weeklyCbt';
 return true;
end $$;

create or replace function public.unibix_cbt_admin_rows(p_round uuid)
returns table("attemptId" uuid,label text,track text,"trackKind" text,"prizeEligible" boolean,"startedAt" timestamptz,deadline timestamptz,"submittedAt" timestamptz,score integer,total integer,status text,rank integer,"elapsedSeconds" integer,"signalCount" integer)
language sql stable security invoker set search_path='' as $$
 with base as (select a.id as "attemptId",coalesce((select case when count(*)=1 then nullif(left(btrim(min(up.name)),64),'') end from public.user_profiles up where up.auth_user_id=a.user_id),'Student')||' · '||substr(replace(a.id::text,'-',''),1,10) label,'Legacy challenge'::text track,'legacy'::text "trackKind",true "prizeEligible",a.started_at "startedAt",a.deadline,a.submitted_at "submittedAt",a.score,
 (select count(*)::integer from public.unibix_cbt_round_questions q where q.round_id=a.round_id) total,
 case when a.submitted_at is not null then 'submitted' when a.deadline<=coalesce((select paused_at from public.unibix_cbt_rounds where id=p_round),now()) then 'expired' else 'ongoing' end status,a.round_id lane,0 "signalCount",a.paused_duration
 from public.unibix_cbt_round_attempts a where a.round_id=p_round
 union all
 select a.id,coalesce((select case when count(*)=1 then nullif(left(btrim(min(up.name)),64),'') end from public.user_profiles up where up.auth_user_id=a.user_id),'Student')||' · '||substr(replace(a.id::text,'-',''),1,10),t.title,t.kind,t.prize_eligible,a.started_at,a.deadline,a.submitted_at,a.score,t.question_count,
 case when a.submitted_at is not null then 'submitted' when a.deadline<=coalesce((select paused_at from public.unibix_cbt_rounds where id=p_round),now()) then 'expired' else 'ongoing' end,a.track_id,(select coalesce(sum(s.count),0)::integer from public.unibix_cbt_builder_signals s where s.attempt_id=a.id),a.paused_duration
 from public.unibix_cbt_builder_attempts a join public.unibix_cbt_builder_tracks t on t.id=a.track_id where t.round_id=p_round)
 select b."attemptId",b.label,b.track,b."trackKind",b."prizeEligible",b."startedAt",b.deadline,b."submittedAt",b.score,b.total,b.status,
 case when b."submittedAt" is not null then dense_rank() over(partition by b.lane order by b.score desc nulls last)::integer end,
 case when b."submittedAt" is not null then greatest(0,floor(extract(epoch from (b."submittedAt"-b."startedAt"-b.paused_duration)))::integer) end,b."signalCount" from base b
$$;

create or replace function public.unibix_cbt_admin_report(p_round uuid,p_offset integer,p_limit integer)
returns jsonb language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('round',jsonb_build_object('id',r.id,'title',r.title,'state',r.state,'opens_at',r.opens_at,'closes_at',r.closes_at,'ended_at',r.ended_at,'paused_at',r.paused_at,'effective_closes_at',r.effective_closes_at,'archived_at',r.archived_at,'draft_revision',r.draft_revision,'builder_version',r.builder_version),
 'summary',(select jsonb_build_object('attempts',count(*),'submitted',count(*) filter(where status='submitted'),'ongoing',count(*) filter(where status='ongoing'),'expired',count(*) filter(where status='expired')) from public.unibix_cbt_admin_rows(r.id)),
 'leaderboardPublished',exists(select 1 from public.unibix_cbt_leaderboard_releases where round_id=r.id),
 'rewardCount',coalesce((select awarded_count from public.unibix_cbt_airtime_rewards where round_id=r.id),0),
 'total',(select count(*) from public.unibix_cbt_admin_rows(r.id)),
 'rows',(select coalesce(jsonb_agg(to_jsonb(x) order by x."prizeEligible" desc,x.rank nulls last,x.score desc nulls last,x."startedAt" desc,x."attemptId"),'[]'::jsonb) from (select * from public.unibix_cbt_admin_rows(r.id) order by "prizeEligible" desc,rank nulls last,score desc nulls last,"startedAt" desc,"attemptId" limit greatest(1,least(coalesce(p_limit,30),100)) offset greatest(0,least(coalesce(p_offset,0),100000))) x))
 from public.unibix_cbt_rounds r where r.id=p_round
$$;

create or replace function public.unibix_cbt_award_ai(p_actor uuid,p_round uuid,p_attempt uuid,p_units integer)
returns jsonb language plpgsql security definer set search_path='' as $$
declare r public.unibix_cbt_rounds%rowtype; winner record; recipient_id uuid; prior public.unibix_cbt_ai_awards%rowtype;
begin
 if p_actor is null or p_round is null or p_attempt is null or p_units is null or p_units not between 1 and 20 then raise exception 'invalid_ai_award';end if;
 select * into r from public.unibix_cbt_rounds where id=p_round and state='closed' and coalesce(ended_at,effective_closes_at,closes_at)<=clock_timestamp() for share;
 if not found then raise exception 'award_round_not_closed';end if;
 select * into winner from public.unibix_cbt_admin_rows(p_round) where "attemptId"=p_attempt;
 if not found or not winner."prizeEligible" or winner.rank is distinct from 1 or winner."submittedAt" is null or coalesce(winner.score,0)<=0 then raise exception 'award_not_winner';end if;
 if r.builder_version=1 then
  select a.user_id into recipient_id from public.unibix_cbt_builder_attempts a join public.unibix_cbt_builder_tracks t on t.id=a.track_id
  where a.id=p_attempt and t.round_id=p_round and t.kind='mixed' and t.prize_eligible;
 else select a.user_id into recipient_id from public.unibix_cbt_round_attempts a where a.id=p_attempt and a.round_id=p_round;end if;
 if recipient_id is null then raise exception 'award_not_winner';end if;
 -- Serialize with the existing global AI reservation lock. This protects concurrent award retries and consumption.
 perform pg_advisory_xact_lock(413327,10);
 select * into prior from public.unibix_cbt_ai_awards where round_id=p_round and recipient=recipient_id and award_type='ai_credits';
 if found then
  if prior.attempt_id<>p_attempt or prior.units<>p_units then raise exception 'award_already_granted';end if;
  return jsonb_build_object('attemptId',prior.attempt_id,'units',prior.units,'awardedAt',prior.awarded_at,'alreadyAwarded',true);
 end if;
 if (public.plus_access(recipient_id)->>'ai') is null then raise exception 'award_meter_inactive';end if;
 insert into public.unibix_cbt_ai_awards(round_id,attempt_id,recipient,units,awarded_by) values(p_round,p_attempt,recipient_id,p_units,p_actor) returning * into prior;
 return jsonb_build_object('attemptId',prior.attempt_id,'units',prior.units,'awardedAt',prior.awarded_at,'alreadyAwarded',false);
end $$;

CREATE OR REPLACE FUNCTION public.unibix_cbt_builder_leaderboard(p_round uuid, p_track uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
AS $function$
declare tr public.unibix_cbt_builder_tracks%rowtype; standings jsonb;
begin
 if not exists(select 1 from public.unibix_cbt_rounds r join public.unibix_cbt_leaderboard_releases l on l.round_id=r.id where r.id=p_round and r.builder_version=1 and r.state='closed' and coalesce(r.ended_at,r.effective_closes_at,r.closes_at)<=now() and l.released_at<=now()) then return null;end if;
 tr:=public.unibix_cbt_builder_pick(p_round,p_track);
 select coalesce(jsonb_agg(jsonb_build_object('place',placement,'score',score,'label',label) order by placement,label),'[]'::jsonb) into standings from (
   select * from (select dense_rank() over(order by score desc) placement,score,'Student '||substr(replace(id::text,'-',''),1,10) label
   from public.unibix_cbt_builder_attempts where track_id=tr.id and submitted_at is not null) ranked where placement<=10 order by placement,label limit 100
 ) top_scores;
 return standings;
end $function$;

CREATE OR REPLACE FUNCTION public.unibix_cbt_leaderboard(p_round uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
  select case when exists (
    select 1 from public.unibix_cbt_rounds r
    join public.unibix_cbt_leaderboard_releases l on l.round_id = r.id
    where r.id = p_round and r.state = 'closed' and coalesce(r.ended_at,r.effective_closes_at,r.closes_at) <= now() and l.released_at <= now()
  ) then coalesce((
    with ranked as (
      select dense_rank() over(order by a.score desc) as placement, a.score,
        ('Student ' || substr(replace(a.id::text, '-', ''),1,10)) as label
      from public.unibix_cbt_round_attempts a where a.round_id = p_round and a.submitted_at is not null
    )
    select jsonb_agg(jsonb_build_object('place',placement,'score',score,'label',label) order by placement,label)
    from (select * from ranked where placement <= 10 order by placement,label limit 100) top_scores
  ), '[]'::jsonb) else null end;
$function$;