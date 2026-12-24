
-- Add safe, reversible lifecycle management; no round or feature switch is changed by deployment.
alter table public.unibix_cbt_rounds add column archived_at timestamptz;
alter table public.unibix_cbt_rounds add constraint unibix_archived_only_draft check(archived_at is null or state='draft');

create function public.unibix_cbt_round_has_history(p_round uuid) returns boolean
language sql stable security invoker set search_path='' as $$
 select exists(select from public.unibix_cbt_round_attempts where round_id=p_round)
 or exists(select from public.unibix_cbt_builder_attempts a join public.unibix_cbt_builder_tracks t on t.id=a.track_id where t.round_id=p_round)
 or exists(select from public.unibix_cbt_leaderboard_releases where round_id=p_round)
 or exists(select from public.unibix_cbt_airtime_rewards where round_id=p_round)
$$;
revoke all on function public.unibix_cbt_round_has_history(uuid) from public,anon,authenticated;
grant execute on function public.unibix_cbt_round_has_history(uuid) to service_role;

-- Deliberately SECURITY DEFINER only here: the service role cannot DELETE locked builder pools.
-- Fixed search path, explicit service-only grant, locked selector then round, exact revision and lifecycle checks.
create function public.unibix_cbt_manage_round(p_round uuid,p_revision integer,p_action text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare r public.unibix_cbt_rounds%rowtype; selected uuid;
begin
 if p_action is null or p_action not in('unschedule','archive','restore') then raise exception 'invalid_round_action';end if;
 select active_round_id into selected from public.unibix_launch_controls where feature='weeklyCbt' for update;
 if not found then raise exception 'round_not_found';end if;
 select * into r from public.unibix_cbt_rounds where id=p_round for update;
 if not found then raise exception 'round_not_found';end if;
 if p_revision is distinct from r.draft_revision then raise exception 'stale_round_revision';end if;
 if public.unibix_cbt_round_has_history(r.id) then raise exception 'round_has_attempts';end if;
 if p_action='unschedule' then
  if r.state<>'open' or r.archived_at is not null or r.opens_at<=clock_timestamp() or selected is distinct from r.id
  then raise exception 'round_not_unschedulable';end if;
  -- All attempt-creation routines acquire a round share lock. No attempt can cross this lock.
  delete from public.unibix_cbt_builder_pool p using public.unibix_cbt_builder_tracks t where t.id=p.track_id and t.round_id=r.id;
  update public.unibix_cbt_rounds set state='draft',draft_revision=draft_revision+1 where id=r.id returning * into r;
  update public.unibix_launch_controls set active_round_id=null where feature='weeklyCbt' and active_round_id=r.id;
  if not found then raise exception 'round_not_unschedulable';end if;
 elsif p_action='archive' then
  if r.state<>'draft' or r.archived_at is not null or selected is not distinct from r.id
  then raise exception 'round_not_archivable';end if;
  update public.unibix_cbt_rounds set archived_at=clock_timestamp(),draft_revision=draft_revision+1 where id=r.id returning * into r;
 else
  if r.state<>'draft' or r.archived_at is null or selected is not distinct from r.id then raise exception 'round_not_restorable';end if;
  update public.unibix_cbt_rounds set archived_at=null,draft_revision=draft_revision+1 where id=r.id returning * into r;
 end if;
 return jsonb_build_object('id',r.id,'state',r.state,'draft_revision',r.draft_revision,'archived_at',r.archived_at);
end $$;
revoke all on function public.unibix_cbt_manage_round(uuid,integer,text) from public,anon,authenticated;
grant execute on function public.unibix_cbt_manage_round(uuid,integer,text) to service_role;

create or replace function public.unibix_cbt_guard_round() returns trigger
language plpgsql security invoker set search_path='' as $$
declare a uuid; privileged boolean; selected uuid;
begin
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
 if old.state='draft' then
  if new.state='closed' then raise exception 'invalid_round_transition';end if;
  if new.state='open' then
   if old.builder_version=1 then perform public.unibix_cbt_builder_snapshot(old.id);
   elsif (select count(*) from public.unibix_cbt_round_questions q where q.round_id=old.id)<15 then raise exception 'round_question_bank_incomplete';end if;
  end if;
 elsif old.builder_version=1 and new.state='closed' then
  if clock_timestamp()<old.closes_at then raise exception 'round_not_ended';end if;
  for a in select x.id from public.unibix_cbt_builder_attempts x join public.unibix_cbt_builder_tracks t on t.id=x.track_id
    where t.round_id=old.id and x.submitted_at is null order by x.id
  loop perform public.unibix_cbt_builder_seal(a,clock_timestamp());end loop;
 end if;
 return new;
end $$;

create or replace function public.unibix_cbt_guard_bank() returns trigger
language plpgsql security invoker set search_path='' as $$
declare k uuid;s text;
begin
 if tg_op='UPDATE' and old.round_id<>new.round_id then raise exception 'round_change_not_allowed';end if;
 if tg_op='DELETE' then k:=old.round_id;else k:=new.round_id;end if;
 select state into s from public.unibix_cbt_rounds where id=k and archived_at is null for update;
 if s is distinct from 'draft' then raise exception 'bank_locked';end if;
 if tg_op='DELETE' then return old;end if;return new;
end $$;

create or replace function public.unibix_select_weekly_round(p_round uuid)
returns boolean language plpgsql security invoker set search_path='' as $$
declare v_current uuid;
begin
 select active_round_id into v_current from public.unibix_launch_controls where feature='weeklyCbt' for update;
 if not found then return false;end if;
 if v_current=p_round then return exists(select from public.unibix_cbt_rounds where id=p_round and state='open' and archived_at is null);end if;
 if exists(select from public.unibix_cbt_rounds where id=v_current and state='open' and closes_at>clock_timestamp()) then return false;end if;
 update public.unibix_cbt_rounds set state='open',draft_revision=draft_revision+1 where id=p_round and state='draft' and archived_at is null
   and opens_at>clock_timestamp() and closes_at>opens_at;
 if not found then return false;end if;
 update public.unibix_launch_controls set active_round_id=p_round where feature='weeklyCbt';
 return true;
end $$;

create function public.unibix_cbt_schedule_round(p_round uuid,p_revision integer)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare r public.unibix_cbt_rounds%rowtype;
begin
 perform 1 from public.unibix_launch_controls where feature='weeklyCbt' for update;
 if not found then raise exception 'round_not_found';end if;
 select * into r from public.unibix_cbt_rounds where id=p_round for update;
 if not found then raise exception 'round_not_found';end if;
 if p_revision is distinct from r.draft_revision then raise exception 'stale_round_revision';end if;
 if r.state<>'draft' or r.archived_at is not null or r.opens_at<=clock_timestamp() or not public.unibix_select_weekly_round(r.id) then raise exception 'round_not_schedulable';end if;
 select * into r from public.unibix_cbt_rounds where id=p_round;
 return jsonb_build_object('id',r.id,'state',r.state,'draft_revision',r.draft_revision,'archived_at',r.archived_at);
end $$;
revoke all on function public.unibix_cbt_schedule_round(uuid,integer) from public,anon,authenticated;
grant execute on function public.unibix_cbt_schedule_round(uuid,integer) to service_role;

create or replace function public.unibix_update_weekly_draft(
  p_round uuid, p_revision integer, p_title text, p_opens timestamptz, p_closes timestamptz,
  p_duration integer, p_questions jsonb
) returns boolean language plpgsql security invoker set search_path = '' as $$
begin
  if p_title is null or char_length(btrim(p_title)) not between 3 and 120
     or p_revision is null or p_revision < 1
     or p_opens is null or p_opens <= now() or p_closes is null
     or p_duration is null or p_duration not between 60 and 3600
     or p_closes < p_opens + make_interval(secs=>p_duration)
     or p_questions is null or jsonb_typeof(p_questions) <> 'array'
     or jsonb_array_length(p_questions) not between 15 and 30 then
    return false;
  end if;
  update public.unibix_cbt_rounds
    set title=btrim(p_title), opens_at=p_opens, closes_at=p_closes, duration_seconds=p_duration, draft_revision=p_revision+1
    where id=p_round and state='draft' and archived_at is null and builder_version=0 and draft_revision=p_revision;
  if not found then return false; end if;
  delete from public.unibix_cbt_round_questions where round_id=p_round;
  insert into public.unibix_cbt_round_questions(round_id,position,prompt,options,correct_option)
    select p_round, n, v->>'prompt', array(select jsonb_array_elements_text(v->'options')),
      (v->>'correctOption')::integer from jsonb_array_elements(p_questions) with ordinality as items(v,n);
  return true;
end;
$$;


create or replace function public.unibix_cbt_builder_read(p_round uuid) returns jsonb
language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('id',r.id,'title',r.title,'opens_at',r.opens_at,'closes_at',r.closes_at,'draft_revision',r.draft_revision,'tracks',
 (select jsonb_agg(jsonb_build_object('title',t.title,'kind',t.kind,'prizeEligible',t.prize_eligible,'durationSeconds',t.duration_seconds,'groups',t.groups) order by t.kind,t.title)
 from public.unibix_cbt_builder_tracks t where t.round_id=r.id))
 from public.unibix_cbt_rounds r where id=p_round and state='draft' and builder_version=1 and archived_at is null
$$;


create or replace function public.unibix_cbt_builder_update(p_round uuid,p_revision integer,p_title text,p_opens timestamptz,p_closes timestamptz,p_tracks jsonb)
returns boolean language plpgsql security invoker set search_path='' as $$
declare d integer;
begin
 perform 1 from public.unibix_cbt_rounds where id=p_round and state='draft' and archived_at is null and builder_version=1 and draft_revision=p_revision for update;
 if not found then return false;end if;
 if coalesce(char_length(btrim(p_title)),0) not between 3 and 120 then raise exception 'invalid_builder_title';end if;
 d:=public.unibix_cbt_builder_config(p_tracks,p_opens,p_closes);
 update public.unibix_cbt_rounds set title=btrim(p_title),opens_at=p_opens,closes_at=p_closes,duration_seconds=d,draft_revision=p_revision+1 where id=p_round;
 delete from public.unibix_cbt_builder_tracks where round_id=p_round;
 perform public.unibix_cbt_builder_put_tracks(p_round,p_tracks);
 return true;
end $$;

create or replace function public.unibix_cbt_builder_lock_track() returns trigger
language plpgsql security invoker set search_path='' as $$
declare r uuid; st text;
begin
 if tg_op='UPDATE' and new.round_id<>old.round_id then raise exception 'round_change_not_allowed';end if;
 if tg_op='DELETE' then r:=old.round_id;else r:=new.round_id;end if;
 select state into st from public.unibix_cbt_rounds where id=r and builder_version=1 and archived_at is null for update;
 if st is distinct from 'draft' then raise exception 'builder_locked';end if;
 if tg_op='DELETE' then return old;end if;return new;
end $$;

create or replace function public.unibix_cbt_builder_snapshot(p_round uuid) returns void
language plpgsql security invoker set search_path='' as $$
declare t public.unibix_cbt_builder_tracks%rowtype; g jsonb; i integer; b uuid[]; d text; config jsonb; r public.unibix_cbt_rounds%rowtype;
begin
 select * into r from public.unibix_cbt_rounds where id=p_round and builder_version=1 and state='draft' and archived_at is null for update;
 if not found then raise exception 'builder_locked';end if;
 config:=public.unibix_cbt_builder_read(p_round)->'tracks';
 perform public.unibix_cbt_builder_config(config,r.opens_at,r.closes_at);
 for t in select * from public.unibix_cbt_builder_tracks where round_id=p_round loop
  i:=0;
  for g in select value from jsonb_array_elements(t.groups) loop
   i:=i+1;
   select array_agg(value::uuid) into b from jsonb_array_elements_text(g->'bankIds');
   if (select count(distinct bank_id) from public.unibix_cbt_builder_candidates(b))<>cardinality(b) then raise exception 'ineligible_builder_bank';end if;
   insert into public.unibix_cbt_builder_pool(track_id,group_no,difficulty,source_id,prompt,normalized,options,correct_option)
    select t.id,i,c.difficulty,c.source_id,c.prompt,c.normalized,c.options,c.correct_option
    from public.unibix_cbt_builder_candidates(b) c order by c.source_id on conflict do nothing;
   foreach d in array array['easy','medium','hard','unknown'] loop
    if (select count(*) from public.unibix_cbt_builder_pool p where p.track_id=t.id and p.group_no=i and p.difficulty=d)<(g->'quotas'->>d)::integer
    then raise exception 'insufficient_unique_builder_pool';end if;
   end loop;
  end loop;
 end loop;
end $$;

create or replace function public.unibix_cbt_builder_guard_pool_insert() returns trigger
language plpgsql security invoker set search_path='' as $$
declare st text;
begin
 select r.state into st from public.unibix_cbt_rounds r join public.unibix_cbt_builder_tracks t on t.round_id=r.id where t.id=new.track_id and r.archived_at is null for update of r;
 if st is distinct from 'draft' then raise exception 'builder_pool_locked';end if;
 return new;
end $$;