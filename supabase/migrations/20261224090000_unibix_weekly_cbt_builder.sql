
-- Builder v1; additive, no activation or seed. Existing rounds remain version 0.
alter table public.unibix_cbt_rounds add column builder_version integer not null default 0 check(builder_version in(0,1));
create table public.unibix_cbt_builder_tracks(
 id uuid primary key default gen_random_uuid(), round_id uuid not null references public.unibix_cbt_rounds(id),
 title text not null, kind text not null check(kind in('mixed','subject')), prize_eligible boolean not null check(prize_eligible=(kind='mixed')),
 duration_seconds integer not null check(duration_seconds between 60 and 3600), groups jsonb not null,
 question_count integer not null check(question_count between 15 and 30), unique(round_id,id)
);
create unique index unibix_builder_one_mixed on public.unibix_cbt_builder_tracks(round_id) where kind='mixed';
create table public.unibix_cbt_builder_pool(
 track_id uuid not null references public.unibix_cbt_builder_tracks(id), group_no integer not null, difficulty text not null,
 source_id uuid not null, prompt text not null, normalized text not null, options text[] not null,
 correct_option integer not null check(correct_option between 1 and 4),
 primary key(track_id,source_id), unique(track_id,normalized)
);
create index unibix_builder_pool_stratum on public.unibix_cbt_builder_pool(track_id,group_no,difficulty);
create table public.unibix_cbt_builder_attempts(
 id uuid primary key default gen_random_uuid(), track_id uuid not null references public.unibix_cbt_builder_tracks(id), user_id uuid not null,
 started_at timestamptz not null, deadline timestamptz not null check(deadline>started_at),
 submitted_at timestamptz, score integer check(score between 0 and 30), answers jsonb not null default '{}'::jsonb,
 last_session text, last_seen timestamptz, unique(track_id,user_id),
 check((submitted_at is null)=(score is null)), check(submitted_at is null or submitted_at between started_at and deadline)
);
create table public.unibix_cbt_builder_questions(
 attempt_id uuid not null references public.unibix_cbt_builder_attempts(id), position integer not null check(position between 1 and 30),
 source_id uuid not null, prompt text not null, options text[] not null, correct_option integer not null check(correct_option between 1 and 4),
 primary key(attempt_id,position), unique(attempt_id,source_id)
);
create table public.unibix_cbt_builder_signals(
 attempt_id uuid not null references public.unibix_cbt_builder_attempts(id), kind text not null check(kind in('background','foreground','copy','fast_submission','concurrent_session')),
 count integer not null default 1 check(count between 1 and 100), primary key(attempt_id,kind)
);
alter table public.unibix_cbt_builder_tracks enable row level security;
alter table public.unibix_cbt_builder_pool enable row level security;
alter table public.unibix_cbt_builder_attempts enable row level security;
alter table public.unibix_cbt_builder_questions enable row level security;
alter table public.unibix_cbt_builder_signals enable row level security;
revoke all on public.unibix_cbt_builder_tracks,public.unibix_cbt_builder_pool,public.unibix_cbt_builder_attempts,public.unibix_cbt_builder_questions,public.unibix_cbt_builder_signals from public,anon,authenticated;
grant select,insert,update,delete on public.unibix_cbt_builder_tracks to service_role;
grant select,insert on public.unibix_cbt_builder_pool,public.unibix_cbt_builder_questions to service_role;
grant select,insert,update on public.unibix_cbt_builder_attempts,public.unibix_cbt_builder_signals to service_role;

create function public.unibix_cbt_builder_candidates(p_banks uuid[])
returns table(bank_id uuid,source_id uuid,prompt text,normalized text,options text[],correct_option integer,difficulty text)
language sql stable security invoker set search_path='' as $$
 select e.id,q.id,btrim(q.question_text),regexp_replace(lower(q.question_text),'[^[:alnum:]]','','g'),
 array[btrim(q.option_a),btrim(q.option_b),btrim(q.option_c),btrim(q.option_d)],
 case lower(q.correct_option) when 'a' then 1 when 'b' then 2 when 'c' then 3 when 'd' then 4 end,
 case lower(q.difficulty) when 'easy' then 'easy' when 'medium' then 'medium' when 'hard' then 'hard' else 'unknown' end
 from public.practice_exams e join public.practice_questions q on q.exam_id=e.id
 where (p_banks is null or e.id=any(p_banks)) and e.published and not coalesce(e.is_frozen,true)
 and e.school='Federal University Oye-Ekiti (FUOYE)'
 and exists(select 1 from public.academic_practice_links l join public.academic_course_catalog c on c.id=l.catalog_course_id
 where l.exam_id=e.id and c.verification_status='verified' and c.school=e.school)
 and not exists(select 1 from public.practice_question_visuals v where v.question_id=q.id)
 and char_length(btrim(q.question_text)) between 8 and 800
 and regexp_replace(lower(q.question_text),'[^[:alnum:]]','','g')<>''
 and lower(q.correct_option) in('a','b','c','d')
 and 4=(select count(distinct lower(btrim(o))) from unnest(array[q.option_a,q.option_b,q.option_c,q.option_d]) o
   where char_length(btrim(o)) between 1 and 240)
$$;

create function public.unibix_cbt_builder_banks(p_search text,p_limit integer,p_offset integer)
returns jsonb language sql stable security invoker set search_path='' as $$
 select coalesce(jsonb_agg(to_jsonb(b)),'[]'::jsonb) from (
 select e.id,e.title,e.course_code,e.department,e.level,jsonb_build_object(
 'easy',count(*) filter(where c.difficulty='easy'),'medium',count(*) filter(where c.difficulty='medium'),
 'hard',count(*) filter(where c.difficulty='hard'),'unknown',count(*) filter(where c.difficulty='unknown')) counts
 from public.practice_exams e join public.unibix_cbt_builder_candidates(null) c on c.bank_id=e.id
 where coalesce(p_search,'')='' or concat_ws(' ',e.title,e.course_code,e.department) ilike '%'||left(p_search,100)||'%'
 group by e.id,e.title,e.course_code,e.department,e.level order by e.course_code,e.id
 limit greatest(1,least(coalesce(p_limit,30),100)) offset greatest(0,least(coalesce(p_offset,0),10000))
 ) b
$$;

create function public.unibix_cbt_builder_config(p_tracks jsonb,p_opens timestamptz,p_closes timestamptz)
returns integer language plpgsql security invoker set search_path='' as $$
declare t jsonb; g jsonb; q jsonb; b uuid[]; seen uuid[]; d text; n integer; total integer; mixed integer:=0; max_duration integer:=0; duration integer; subjects text[];
begin
 if p_tracks is null or jsonb_typeof(p_tracks)<>'array' or jsonb_array_length(p_tracks) not between 1 and 10
 or p_opens is null or p_closes is null or p_opens<=clock_timestamp() then raise exception 'invalid_builder_config'; end if;
 for t in select value from jsonb_array_elements(p_tracks) loop
  duration := (t->>'durationSeconds')::integer;
  if coalesce(char_length(btrim(t->>'title')),0) not between 3 and 120 or duration is null or duration not between 60 and 3600
  or duration%60<>0 or p_closes<p_opens+make_interval(secs=>duration)
  or not coalesce(t->>'kind' in('mixed','subject'),false) or jsonb_typeof(t->'prizeEligible') is distinct from 'boolean'
  or (t->>'prizeEligible')::boolean<>(t->>'kind'='mixed')
  or jsonb_typeof(t->'groups') is distinct from 'array' or jsonb_array_length(t->'groups') not between 1 and 10
  or (t->>'kind'='mixed' and jsonb_array_length(t->'groups')<2)
  or (t->>'kind'='subject' and jsonb_array_length(t->'groups')<>1) then raise exception 'invalid_builder_config'; end if;
  if t->>'kind'='mixed' then mixed:=mixed+1; end if;
  max_duration:=greatest(max_duration,duration);total:=0;seen:=array[]::uuid[];subjects:=array[]::text[];
  for g in select value from jsonb_array_elements(t->'groups') loop
   if coalesce(char_length(btrim(g->>'subject')),0) not between 1 and 100 or lower(btrim(g->>'subject'))=any(subjects)
   or jsonb_typeof(g->'bankIds') is distinct from 'array' or jsonb_array_length(g->'bankIds') not between 1 and 20
   or jsonb_typeof(g->'quotas') is distinct from 'object' then raise exception 'invalid_builder_config'; end if;
   select array_agg(value::uuid) into b from jsonb_array_elements_text(g->'bankIds');
   if b&&seen or cardinality(b)<>(select count(distinct x) from unnest(b) x) then raise exception 'invalid_builder_duplicate_bank'; end if;
   if (select count(distinct bank_id) from public.unibix_cbt_builder_candidates(b))<>cardinality(b) then raise exception 'ineligible_builder_bank'; end if;
   seen:=seen||b;subjects:=array_append(subjects,lower(btrim(g->>'subject')));n:=0;q:=g->'quotas';
   foreach d in array array['easy','medium','hard','unknown'] loop
    if not coalesce((q->>d)~'^(0|[1-9][0-9]?)$',false) or (q->>d)::integer>30 then raise exception 'invalid_builder_quota'; end if;
    n:=n+(q->>d)::integer;
    if (select count(distinct normalized) from public.unibix_cbt_builder_candidates(b) c where c.difficulty=d)<(q->>d)::integer
    then raise exception 'insufficient_builder_pool'; end if;
   end loop;
   if n=0 then raise exception 'invalid_builder_quota'; end if;
   total:=total+n;
  end loop;
  if total not between 15 and 30 then raise exception 'invalid_builder_count'; end if;
 end loop;
 if mixed<>1 then raise exception 'invalid_builder_mixed_lane'; end if;
 return max_duration;
end $$;

create function public.unibix_cbt_builder_put_tracks(p_round uuid,p_tracks jsonb) returns void
language sql security invoker set search_path='' as $$
 insert into public.unibix_cbt_builder_tracks(round_id,title,kind,prize_eligible,duration_seconds,groups,question_count)
 select p_round,btrim(t->>'title'),t->>'kind',(t->>'prizeEligible')::boolean,(t->>'durationSeconds')::integer,t->'groups',
 (select sum((g->'quotas'->>'easy')::integer+(g->'quotas'->>'medium')::integer+(g->'quotas'->>'hard')::integer+(g->'quotas'->>'unknown')::integer) from jsonb_array_elements(t->'groups') g)
 from jsonb_array_elements(p_tracks) t
$$;
create function public.unibix_cbt_builder_create(p_title text,p_opens timestamptz,p_closes timestamptz,p_tracks jsonb)
returns uuid language plpgsql security invoker set search_path='' as $$
declare r uuid; d integer;
begin
 if coalesce(char_length(btrim(p_title)),0) not between 3 and 120 then raise exception 'invalid_builder_title'; end if;
 d:=public.unibix_cbt_builder_config(p_tracks,p_opens,p_closes);
 insert into public.unibix_cbt_rounds(slug,title,opens_at,closes_at,duration_seconds,builder_version)
 values('weekly-'||gen_random_uuid(),btrim(p_title),p_opens,p_closes,d,1) returning id into r;
 perform public.unibix_cbt_builder_put_tracks(r,p_tracks);
 return r;
end $$;
create function public.unibix_cbt_builder_read(p_round uuid) returns jsonb
language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('id',r.id,'title',r.title,'opens_at',r.opens_at,'closes_at',r.closes_at,'draft_revision',r.draft_revision,'tracks',
 (select jsonb_agg(jsonb_build_object('title',t.title,'kind',t.kind,'prizeEligible',t.prize_eligible,'durationSeconds',t.duration_seconds,'groups',t.groups) order by t.kind,t.title)
 from public.unibix_cbt_builder_tracks t where t.round_id=r.id))
 from public.unibix_cbt_rounds r where id=p_round and state='draft' and builder_version=1
$$;
create function public.unibix_cbt_builder_update(p_round uuid,p_revision integer,p_title text,p_opens timestamptz,p_closes timestamptz,p_tracks jsonb)
returns boolean language plpgsql security invoker set search_path='' as $$
declare d integer;
begin
 perform 1 from public.unibix_cbt_rounds where id=p_round and state='draft' and builder_version=1 and draft_revision=p_revision for update;
 if not found then return false;end if;
 if coalesce(char_length(btrim(p_title)),0) not between 3 and 120 then raise exception 'invalid_builder_title';end if;
 d:=public.unibix_cbt_builder_config(p_tracks,p_opens,p_closes);
 update public.unibix_cbt_rounds set title=btrim(p_title),opens_at=p_opens,closes_at=p_closes,duration_seconds=d,draft_revision=p_revision+1 where id=p_round;
 delete from public.unibix_cbt_builder_tracks where round_id=p_round;
 perform public.unibix_cbt_builder_put_tracks(p_round,p_tracks);
 return true;
end $$;

create function public.unibix_cbt_builder_lock_track() returns trigger
language plpgsql security invoker set search_path='' as $$
declare r uuid; st text;
begin
 if tg_op='UPDATE' and new.round_id<>old.round_id then raise exception 'round_change_not_allowed';end if;
 if tg_op='DELETE' then r:=old.round_id;else r:=new.round_id;end if;
 select state into st from public.unibix_cbt_rounds where id=r and builder_version=1 for update;
 if st is distinct from 'draft' then raise exception 'builder_locked';end if;
 if tg_op='DELETE' then return old;end if;return new;
end $$;
create trigger unibix_builder_track_guard before insert or update or delete on public.unibix_cbt_builder_tracks for each row execute function public.unibix_cbt_builder_lock_track();

create function public.unibix_cbt_builder_snapshot(p_round uuid) returns void
language plpgsql security invoker set search_path='' as $$
declare t public.unibix_cbt_builder_tracks%rowtype; g jsonb; i integer; b uuid[]; d text; config jsonb; r public.unibix_cbt_rounds%rowtype;
begin
 select * into r from public.unibix_cbt_rounds where id=p_round and builder_version=1 and state='draft' for update;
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

create function public.unibix_cbt_builder_seal(p_attempt uuid,p_time timestamptz) returns timestamptz
language plpgsql security invoker set search_path='' as $$
declare a public.unibix_cbt_builder_attempts%rowtype; n integer; t timestamptz;
begin
 select * into a from public.unibix_cbt_builder_attempts where id=p_attempt for update;
 if not found then raise exception 'attempt_not_found';end if;
 if a.submitted_at is not null then return a.submitted_at;end if;
 t:=least(a.deadline,greatest(a.started_at,p_time));
 select count(*) into n from public.unibix_cbt_builder_questions q where q.attempt_id=a.id and a.answers->q.position::text=to_jsonb(q.correct_option);
 if t<a.started_at+interval '1 second' * (select count(*) from public.unibix_cbt_builder_questions where attempt_id=a.id)
 then insert into public.unibix_cbt_builder_signals(attempt_id,kind) values(a.id,'fast_submission') on conflict do nothing;end if;
 update public.unibix_cbt_builder_attempts set submitted_at=t,score=n where id=a.id;
 return t;
end $$;

-- Preserve exact legacy transition checks while adding builder-only snapshot/seal behavior.
create or replace function public.unibix_cbt_guard_round() returns trigger
language plpgsql security invoker set search_path='' as $$
declare a uuid;
begin
 if old.builder_version<>new.builder_version then raise exception 'round_version_locked';end if;
 if old.state='closed' then raise exception 'round_closed';end if;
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

create function public.unibix_cbt_builder_pick(p_round uuid,p_track uuid) returns public.unibix_cbt_builder_tracks
language plpgsql stable security invoker set search_path='' as $$
declare t public.unibix_cbt_builder_tracks%rowtype;
begin
 select * into t from public.unibix_cbt_builder_tracks where round_id=p_round and (id=p_track or (p_track is null and kind='mixed'));
 if not found then raise exception 'round_not_open';end if;return t;
end $$;
create function public.unibix_cbt_builder_session(p_attempt uuid,p_session text,p_kind text default null) returns void
language plpgsql security invoker set search_path='' as $$
declare a public.unibix_cbt_builder_attempts%rowtype;
begin
 select * into a from public.unibix_cbt_builder_attempts where id=p_attempt for update;
 if a.submitted_at is not null or clock_timestamp()>=a.deadline then return;end if;
 if p_session is not null and length(p_session) between 8 and 128 then
  if a.last_session is distinct from p_session and a.last_session is not null and a.last_seen>clock_timestamp()-interval '30 seconds' then
   insert into public.unibix_cbt_builder_signals(attempt_id,kind) values(a.id,'concurrent_session') on conflict(attempt_id,kind) do update set count=least(100,unibix_cbt_builder_signals.count+1);
  end if;
  update public.unibix_cbt_builder_attempts set last_session=p_session,last_seen=clock_timestamp() where id=a.id;
 end if;
 if p_kind in('background','foreground','copy') then
 insert into public.unibix_cbt_builder_signals(attempt_id,kind) values(a.id,p_kind) on conflict(attempt_id,kind) do update set count=least(100,unibix_cbt_builder_signals.count+1);
 end if;
end $$;

create function public.unibix_cbt_builder_start(p_round uuid,p_user uuid,p_track uuid,p_session text default null) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare r public.unibix_cbt_rounds%rowtype; tr public.unibix_cbt_builder_tracks%rowtype; a public.unibix_cbt_builder_attempts%rowtype; t timestamptz; g jsonb; i integer:=0; d text; picked uuid[]:=array[]::uuid[]; batch uuid[]; qs jsonb;
begin
 if p_user is null then raise exception 'identity_required';end if;
 select * into r from public.unibix_cbt_rounds where id=p_round and builder_version=1 for share;
 if not found or r.state='draft' then raise exception 'round_not_open';end if;
 tr:=public.unibix_cbt_builder_pick(p_round,p_track);
 -- Advisory lock serializes concurrent starts before checking for an existing attempt.
 perform pg_advisory_xact_lock(hashtextextended(tr.id::text||p_user::text,0));
 select * into a from public.unibix_cbt_builder_attempts where track_id=tr.id and user_id=p_user for update;
 t:=clock_timestamp();
 if a.id is null then
  if r.state<>'open' or t<r.opens_at or t>=r.closes_at then raise exception 'round_not_open';end if;
  if t+make_interval(secs=>tr.duration_seconds)>r.closes_at then raise exception 'entry_closed';end if;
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

create function public.unibix_cbt_builder_save_or_submit(p_round uuid,p_user uuid,p_track uuid,p_attempt uuid,p_answers jsonb,p_session text,p_submit boolean)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare r public.unibix_cbt_rounds%rowtype; tr public.unibix_cbt_builder_tracks%rowtype; a public.unibix_cbt_builder_attempts%rowtype; t timestamptz;
begin
 select * into r from public.unibix_cbt_rounds where id=p_round and builder_version=1 for share;
 if not found or r.state='draft' then raise exception 'round_not_open';end if;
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
create function public.unibix_cbt_builder_save(p_round uuid,p_user uuid,p_track uuid,p_attempt uuid,p_answers jsonb,p_session text default null)
returns jsonb language sql security invoker set search_path='' as $$
 select public.unibix_cbt_builder_save_or_submit(p_round,p_user,p_track,p_attempt,p_answers,p_session,false)
$$;
create function public.unibix_cbt_builder_submit(p_round uuid,p_user uuid,p_track uuid,p_attempt uuid,p_answers jsonb,p_session text default null)
returns jsonb language sql security invoker set search_path='' as $$
 select public.unibix_cbt_builder_save_or_submit(p_round,p_user,p_track,p_attempt,p_answers,p_session,true)
$$;
create function public.unibix_cbt_builder_signal(p_round uuid,p_user uuid,p_track uuid,p_attempt uuid,p_kind text,p_session text default null)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare tr public.unibix_cbt_builder_tracks%rowtype; a public.unibix_cbt_builder_attempts%rowtype;
begin
 perform 1 from public.unibix_cbt_rounds where id=p_round and builder_version=1 and state<>'draft' for share;
 if not found then raise exception 'round_not_open';end if;
 tr:=public.unibix_cbt_builder_pick(p_round,p_track);
 select * into a from public.unibix_cbt_builder_attempts where id=p_attempt and track_id=tr.id and user_id=p_user for update;
 if not found then raise exception 'attempt_not_found';end if;
 if p_kind not in('background','foreground','copy') or p_kind is null then raise exception 'invalid_signal';end if;
 perform public.unibix_cbt_builder_session(a.id,p_session,p_kind);return jsonb_build_object('recorded',true);
end $$;

create function public.unibix_cbt_builder_status(p_round uuid,p_user uuid,p_track uuid default null) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare r public.unibix_cbt_rounds%rowtype; tr public.unibix_cbt_builder_tracks%rowtype; a public.unibix_cbt_builder_attempts%rowtype; idd uuid; released boolean; choices jsonb; n timestamptz:=clock_timestamp();
begin
 if p_user is null then raise exception 'identity_required';end if;
 select * into r from public.unibix_cbt_rounds where id=p_round and builder_version=1 for share;
 if not found or r.state='draft' then raise exception 'round_not_open';end if;
 tr:=public.unibix_cbt_builder_pick(p_round,p_track);
 for idd in select x.id from public.unibix_cbt_builder_attempts x join public.unibix_cbt_builder_tracks t on t.id=x.track_id
 where t.round_id=p_round and x.user_id=p_user and x.submitted_at is null and x.deadline<=n order by x.id
 loop perform public.unibix_cbt_builder_seal(idd,n);end loop;
 released:=r.state='closed' and r.closes_at<=n and exists(select 1 from public.unibix_cbt_leaderboard_releases where round_id=p_round and released_at<=n);
 select * into a from public.unibix_cbt_builder_attempts where track_id=tr.id and user_id=p_user;
 select jsonb_agg(jsonb_build_object('id',t.id,'title',t.title,'kind',t.kind,'prizeEligible',t.prize_eligible,'questionCount',t.question_count,'duration_seconds',t.duration_seconds,
 'attempt',case when x.id is not null then jsonb_build_object('deadline',x.deadline,'submitted_at',x.submitted_at) end,
 'result',case when released and x.submitted_at is not null then jsonb_build_object('score',x.score,'total',t.question_count) end)
 order by t.kind,t.title,t.id) into choices
 from public.unibix_cbt_builder_tracks t left join public.unibix_cbt_builder_attempts x on x.track_id=t.id and x.user_id=p_user where t.round_id=p_round;
 return jsonb_build_object('round',jsonb_build_object('id',r.id,'title',r.title,'state',r.state,'opens_at',r.opens_at,'closes_at',r.closes_at,'duration_seconds',tr.duration_seconds,'questionCount',tr.question_count),
 'trackId',tr.id,'tracks',choices,'attempt',case when a.id is not null then jsonb_build_object('deadline',a.deadline,'submitted_at',a.submitted_at) end,
 'leaderboardReleased',released,'result',case when released and a.submitted_at is not null then jsonb_build_object('score',a.score,'total',tr.question_count) end,'serverNow',n);
end $$;
create function public.unibix_cbt_builder_leaderboard(p_round uuid,p_track uuid default null) returns jsonb
language plpgsql stable security invoker set search_path='' as $$
declare tr public.unibix_cbt_builder_tracks%rowtype; standings jsonb;
begin
 if not exists(select 1 from public.unibix_cbt_rounds r join public.unibix_cbt_leaderboard_releases l on l.round_id=r.id where r.id=p_round and r.builder_version=1 and r.state='closed' and r.closes_at<=now() and l.released_at<=now()) then return null;end if;
 tr:=public.unibix_cbt_builder_pick(p_round,p_track);
 select coalesce(jsonb_agg(jsonb_build_object('place',placement,'score',score,'label',label) order by placement,label),'[]'::jsonb) into standings from (
   select * from (select dense_rank() over(order by score desc) placement,score,'Student '||substr(replace(id::text,'-',''),1,10) label
   from public.unibix_cbt_builder_attempts where track_id=tr.id and submitted_at is not null) ranked where placement<=10 order by placement,label limit 100
 ) top_scores;
 return standings;
end $$;
create function public.unibix_cbt_builder_review(p_round uuid) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare a uuid;n timestamptz:=clock_timestamp();
begin
 perform 1 from public.unibix_cbt_rounds where id=p_round and builder_version=1 for share;
 if not found then return null;end if;
 for a in select x.id from public.unibix_cbt_builder_attempts x join public.unibix_cbt_builder_tracks t on t.id=x.track_id where t.round_id=p_round and x.submitted_at is null and x.deadline<=n order by x.id
 loop perform public.unibix_cbt_builder_seal(a,n);end loop;
 return jsonb_build_object('submissions',(select count(*) from public.unibix_cbt_builder_attempts x join public.unibix_cbt_builder_tracks t on t.id=x.track_id where t.round_id=p_round and t.prize_eligible and x.submitted_at is not null),
 'signals',(select coalesce(jsonb_agg(to_jsonb(z)),'[]'::jsonb) from (select x.id "attemptId",t.id "trackId",s.kind,s.count from public.unibix_cbt_builder_signals s join public.unibix_cbt_builder_attempts x on x.id=s.attempt_id join public.unibix_cbt_builder_tracks t on t.id=x.track_id where t.round_id=p_round order by x.id,s.kind limit 300) z));
end $$;

-- Builder drafts never accept legacy fixed bank edits; legacy round attempts never enter new lanes.
create function public.unibix_cbt_builder_legacy_guard() returns trigger language plpgsql security invoker set search_path='' as $$
declare k uuid;
begin
 if tg_op='DELETE' then k:=old.round_id;else k:=new.round_id;end if;
 if exists(select 1 from public.unibix_cbt_rounds where id=k and builder_version=1) then raise exception 'builder_requires_builder_api';end if;
 if tg_op='DELETE' then return old;end if;return new;
end $$;
create trigger unibix_builder_legacy_questions_guard before insert or update or delete on public.unibix_cbt_round_questions for each row execute function public.unibix_cbt_builder_legacy_guard();
create trigger unibix_builder_legacy_attempt_guard before insert or update or delete on public.unibix_cbt_round_attempts for each row execute function public.unibix_cbt_builder_legacy_guard();

-- Immutable pool/question snapshots: service role only receives INSERT/SELECT and UPDATE/DELETE revocation.
revoke update,delete on public.unibix_cbt_builder_pool,public.unibix_cbt_builder_questions from service_role;
do $$
declare f record;
begin
 for f in select p.oid::regprocedure signature from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname like 'unibix_cbt_builder_%'
 loop execute format('revoke all on function %s from public,anon,authenticated',f.signature);
 execute format('grant execute on function %s to service_role',f.signature);end loop;
end $$;

-- Prevent even accidental service-role appends to issued snapshots.
create function public.unibix_cbt_builder_guard_pool_insert() returns trigger
language plpgsql security invoker set search_path='' as $$
declare st text;
begin
 select r.state into st from public.unibix_cbt_rounds r join public.unibix_cbt_builder_tracks t on t.round_id=r.id where t.id=new.track_id for update of r;
 if st is distinct from 'draft' then raise exception 'builder_pool_locked';end if;
 return new;
end $$;
create trigger unibix_builder_pool_insert_guard before insert on public.unibix_cbt_builder_pool for each row execute function public.unibix_cbt_builder_guard_pool_insert();
create function public.unibix_cbt_builder_guard_question_insert() returns trigger
language plpgsql security invoker set search_path='' as $$
declare n integer; finished timestamptz;
begin
 select t.question_count,a.submitted_at into n,finished from public.unibix_cbt_builder_attempts a join public.unibix_cbt_builder_tracks t on t.id=a.track_id where a.id=new.attempt_id for update of a;
 if n is null or finished is not null or new.position>n or
 (select count(*) from public.unibix_cbt_builder_questions where attempt_id=new.attempt_id)>=n
 then raise exception 'builder_attempt_snapshot_locked';end if;
 return new;
end $$;
create trigger unibix_builder_question_insert_guard before insert on public.unibix_cbt_builder_questions for each row execute function public.unibix_cbt_builder_guard_question_insert();
revoke all on function public.unibix_cbt_builder_guard_pool_insert(),public.unibix_cbt_builder_guard_question_insert() from public,anon,authenticated;
grant execute on function public.unibix_cbt_builder_guard_pool_insert(),public.unibix_cbt_builder_guard_question_insert() to service_role;
