create table if not exists public.unibix_launch_controls (
  feature text primary key check (feature in ('anonymousTalk','marketplace','accommodations','weeklyCbt')),
  enabled boolean not null default false,
  active_round_id uuid references public.unibix_cbt_rounds(id),
  check (feature = 'weeklyCbt' or active_round_id is null)
);
alter table public.unibix_launch_controls enable row level security;
revoke all on public.unibix_launch_controls from public, anon, authenticated;
grant select, update on public.unibix_launch_controls to service_role;
insert into public.unibix_launch_controls(feature)
values ('anonymousTalk'), ('marketplace'), ('accommodations'), ('weeklyCbt')
on conflict (feature) do nothing;

create or replace function public.unibix_create_weekly_draft(
  p_title text, p_opens timestamptz, p_closes timestamptz, p_duration integer, p_questions jsonb
) returns uuid language plpgsql security invoker set search_path = '' as $$
declare v_id uuid;
begin
  if p_title is null or char_length(btrim(p_title)) not between 3 and 120
     or p_opens is null or p_closes is null
     or p_duration is null or p_duration not between 60 and 3600
     or p_closes < p_opens + make_interval(secs => p_duration)
     or p_questions is null or jsonb_typeof(p_questions) <> 'array'
     or jsonb_array_length(p_questions) not between 15 and 30 then
    raise exception 'invalid_weekly_draft';
  end if;
  insert into public.unibix_cbt_rounds(slug,title,opens_at,closes_at,duration_seconds)
  values ('weekly-' || gen_random_uuid()::text,btrim(p_title),p_opens,p_closes,p_duration)
  returning id into v_id;
  insert into public.unibix_cbt_round_questions(round_id,position,prompt,options,correct_option)
  select v_id, n, v->>'prompt', array(select jsonb_array_elements_text(v->'options')),
    (v->>'correctOption')::integer
  from jsonb_array_elements(p_questions) with ordinality as items(v,n);
  return v_id;
end;
$$;

create or replace function public.unibix_select_weekly_round(p_round uuid)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare v_current uuid;
begin
  select active_round_id into v_current from public.unibix_launch_controls
    where feature = 'weeklyCbt' for update;
  if not found then return false; end if;
  if v_current = p_round then return true; end if;
  if exists(select from public.unibix_cbt_rounds
    where id=v_current and state='open' and closes_at>now()) then return false; end if;
  update public.unibix_cbt_rounds set state='open' where id=p_round and state='draft'
    and opens_at>now() and closes_at>opens_at;
  if not found then return false; end if;
  update public.unibix_launch_controls set active_round_id=p_round where feature='weeklyCbt';
  return true;
end;
$$;

revoke all on function public.unibix_create_weekly_draft(text,timestamptz,timestamptz,integer,jsonb) from public, anon, authenticated;
revoke all on function public.unibix_select_weekly_round(uuid) from public, anon, authenticated;
grant execute on function public.unibix_create_weekly_draft(text,timestamptz,timestamptz,integer,jsonb) to service_role;
grant execute on function public.unibix_select_weekly_round(uuid) to service_role;
