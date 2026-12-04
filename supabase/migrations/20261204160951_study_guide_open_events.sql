-- Study analytics are separate from gift eligibility and remain admin-only.
create schema if not exists study_internal;
revoke all on schema study_internal from public, anon, authenticated;
grant usage on schema study_internal to service_role;

create table public.study_guide_open_events (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.user_profiles(id) on delete cascade,
  resource_id uuid not null references public.student_resources(id) on delete cascade,
  opened_on date not null,
  viewed_at timestamptz not null default now(),
  unique (profile_id, resource_id, opened_on)
);
create index study_guide_open_events_profile_time_idx
  on public.study_guide_open_events (profile_id, viewed_at desc);
alter table public.study_guide_open_events enable row level security;
revoke all on public.study_guide_open_events from public, anon, authenticated, service_role;
grant select on public.study_guide_open_events to service_role;

-- Keep any earlier real guide opens. Do not invent historic events.
insert into public.study_guide_open_events(profile_id, resource_id, opened_on, viewed_at)
select v.profile_id, v.resource_id, (v.viewed_at at time zone 'Africa/Lagos')::date, min(v.viewed_at)
from public.student_resource_views v
join public.student_resources g on g.id=v.resource_id and g.file_type='study_guide'
where v.profile_id is not null and v.viewed_at is not null
group by 1,2,3
on conflict (profile_id,resource_id,opened_on) do nothing;

create function study_internal.record_guide_open(p_user uuid, p_slug text)
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  linked_profile uuid;
  guide_id uuid;
  did_insert boolean;
  opened_day date := (pg_catalog.now() at time zone 'Africa/Lagos')::date;
begin
  if p_slug is null or length(p_slug) > 100 or p_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' then return false; end if;
  if not exists (
    select 1 from auth.users u
    where u.id=p_user and u.email_confirmed_at is not null and u.deleted_at is null
      and not coalesce(u.is_anonymous,false) and (u.banned_until is null or u.banned_until<=pg_catalog.now())
  ) then return false; end if;
  select p.id into linked_profile from public.user_profiles p where p.auth_user_id=p_user order by p.id limit 1;
  if linked_profile is null then return false; end if;
  select g.id into guide_id from public.student_resources g
    where g.is_published and g.file_type = 'study_guide'
      and g.resource_url in (
        '/study-resources/guides/' || p_slug,
        'https://tobixfuoye.com.ng/study-resources/guides/' || p_slug,
        'https://www.tobixfuoye.com.ng/study-resources/guides/' || p_slug
      )
      and btrim(g.title) !~* '^(test|demo|sample|dummy|fixture|placeholder)([ _:-]+([0-9]+|[IVXLCDM]+))?$'
      and btrim(g.title) !~* '^(admin|system|smoke|qa|internal|temporary|staging)[[:space:]]+(test|demo|fixture)([[:space:]_:-]|$)'
      and btrim(g.title) !~* '^(test|demo|sample|dummy|fixture|placeholder)[[:space:]]*[:–—-]'
    order by g.id limit 1;
  if guide_id is null then return false; end if;
  insert into public.study_guide_open_events(profile_id,resource_id,opened_on)
  values(linked_profile,guide_id,opened_day)
  on conflict (profile_id,resource_id,opened_on) do nothing
  returning true into did_insert;
  return coalesce(did_insert,false);
end
$$;
revoke all on function study_internal.record_guide_open(uuid,text) from public, anon, authenticated, service_role;
grant execute on function study_internal.record_guide_open(uuid,text) to service_role;

create function public.study_record_guide_open(p_user uuid,p_slug text)
returns boolean language sql security invoker set search_path = ''
as $$ select study_internal.record_guide_open(p_user,p_slug) $$;
revoke all on function public.study_record_guide_open(uuid,text) from public, anon, authenticated, service_role;
grant execute on function public.study_record_guide_open(uuid,text) to service_role;
