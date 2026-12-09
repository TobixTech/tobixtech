-- UniBix weekly CBT pilot: isolated from ordinary CBT, with no public grants.
-- A future authenticated server route must supply the canonical, verified FUOYE user ID.
create table public.unibix_cbt_rounds (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  state text not null default 'draft' check (state in ('draft','open','closed')),
  opens_at timestamptz not null,
  closes_at timestamptz not null,
  duration_seconds integer not null check (duration_seconds between 60 and 3600),
  check (closes_at >= opens_at + make_interval(secs => duration_seconds))
);
create table public.unibix_cbt_round_questions (
  round_id uuid not null references public.unibix_cbt_rounds(id),
  position integer not null check (position between 1 and 30),
  prompt text not null check (btrim(prompt) <> ''),
  options text[] not null check (array_ndims(options) = 1 and array_lower(options,1) = 1 and cardinality(options) = 4 and array_position(options, null) is null),
  correct_option integer not null check (correct_option between 1 and 4),
  primary key (round_id,position)
);
create table public.unibix_cbt_round_attempts (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null references public.unibix_cbt_rounds(id),
  user_id uuid not null,
  started_at timestamptz not null,
  deadline timestamptz not null check (deadline > started_at),
  submitted_at timestamptz,
  score integer check (score between 0 and 30),
  unique (round_id,user_id),
  check ((submitted_at is null) = (score is null)),
  check (submitted_at is null or submitted_at between started_at and deadline)
);
alter table public.unibix_cbt_rounds enable row level security;
alter table public.unibix_cbt_round_questions enable row level security;
alter table public.unibix_cbt_round_attempts enable row level security;
revoke all on public.unibix_cbt_rounds, public.unibix_cbt_round_questions, public.unibix_cbt_round_attempts from public, anon, authenticated;
grant select, insert, update on public.unibix_cbt_rounds, public.unibix_cbt_round_questions, public.unibix_cbt_round_attempts to service_role;

-- Lock question changes against starting the contest, including moving a question to another round.
create function public.unibix_cbt_guard_bank() returns trigger
language plpgsql security invoker set search_path = '' as $$
declare
  k uuid;
  s text;
begin
  if tg_op = 'UPDATE' and old.round_id <> new.round_id then
    raise exception 'round_change_not_allowed';
  end if;
  if tg_op = 'DELETE' then k := old.round_id; else k := new.round_id; end if;
  select state into s from public.unibix_cbt_rounds where id = k for update;
  if s is distinct from 'draft' then raise exception 'bank_locked'; end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;
create trigger unibix_cbt_guard_bank before insert or update or delete
on public.unibix_cbt_round_questions for each row execute function public.unibix_cbt_guard_bank();

create function public.unibix_cbt_guard_round() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if old.state = 'closed' then raise exception 'round_closed'; end if;
  if old.state = 'open' and (new.state <> 'closed' or
     (new.id,new.slug,new.title,new.opens_at,new.closes_at,new.duration_seconds)
     is distinct from (old.id,old.slug,old.title,old.opens_at,old.closes_at,old.duration_seconds)) then
    raise exception 'round_locked';
  end if;
  if old.state = 'draft' then
    if new.state = 'closed' then raise exception 'invalid_round_transition'; end if;
    if new.state = 'open' and (select count(*) from public.unibix_cbt_round_questions q where q.round_id = old.id) < 15 then
      raise exception 'round_question_bank_incomplete';
    end if;
  end if;
  return new;
end;
$$;
create trigger unibix_cbt_guard_round before update
on public.unibix_cbt_rounds for each row execute function public.unibix_cbt_guard_round();

create function public.unibix_cbt_start(p_round uuid, p_user uuid) returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare
  r public.unibix_cbt_rounds%rowtype;
  a public.unibix_cbt_round_attempts%rowtype;
  t timestamptz;
  questions jsonb;
begin
  if p_user is null then raise exception 'identity_required'; end if;
  select * into r from public.unibix_cbt_rounds where id = p_round for share;
  t := clock_timestamp();
  if r.state is distinct from 'open' or t < r.opens_at or t >= r.closes_at then
    raise exception 'round_not_open';
  end if;
  if t + make_interval(secs => r.duration_seconds) <= r.closes_at then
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

create function public.unibix_cbt_submit(p_round uuid,p_user uuid,p_attempt uuid,p_answers jsonb) returns jsonb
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
  t := clock_timestamp();
  if r.state <> 'open' or t > a.deadline or t > r.closes_at then raise exception 'attempt_closed'; end if;
  if p_answers is null or jsonb_typeof(p_answers) <> 'object' then raise exception 'invalid_answers'; end if;
  if exists (
    select 1 from jsonb_each(p_answers) e(key,value)
    left join public.unibix_cbt_round_questions q on q.round_id = p_round and q.position::text = e.key
    where q.position is null or e.value not in ('1'::jsonb,'2'::jsonb,'3'::jsonb,'4'::jsonb)
  ) then raise exception 'invalid_answers'; end if;
  select count(*)::integer into n from public.unibix_cbt_round_questions q
  where q.round_id = p_round and p_answers -> (q.position::text) = to_jsonb(q.correct_option);
  update public.unibix_cbt_round_attempts set score = n, submitted_at = t where id = a.id;
  return jsonb_build_object('submittedAt',t);
end;
$$;

revoke all on function public.unibix_cbt_guard_bank(), public.unibix_cbt_guard_round(), public.unibix_cbt_start(uuid,uuid), public.unibix_cbt_submit(uuid,uuid,uuid,jsonb) from public, anon, authenticated;
grant execute on function public.unibix_cbt_guard_bank(), public.unibix_cbt_guard_round(), public.unibix_cbt_start(uuid,uuid), public.unibix_cbt_submit(uuid,uuid,uuid,jsonb) to service_role;
