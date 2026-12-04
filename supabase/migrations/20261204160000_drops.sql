-- TobixFuoye Drops. Installs inactive. This migration only prepares records and
-- service-only transitions; it does not send mail, order fulfilment or pay anyone.
begin;

create schema if not exists drops_internal;
revoke all on schema drops_internal from public, anon, authenticated;
grant usage on schema drops_internal to service_role;

create table public.drops_settings (
  id integer primary key default 1 check (id = 1),
  enabled boolean not null default false,
  email_enabled boolean not null default false,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);
insert into public.drops_settings (id, enabled) values (1, false);

create table public.drops_gifts (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 120),
  description text not null default '' check (char_length(description) <= 1200),
  kind text not null check (kind in ('delivery', 'cash', 'airtime', 'data', 'sponsored')),
  image_url text check (image_url is null or char_length(image_url) <= 1200),
  sponsor text check (sponsor is null or char_length(sponsor) <= 120),
  quantity integer not null check (quantity between 1 and 1000),
  awarded_count integer not null default 0 check (awarded_count >= 0 and awarded_count <= quantity),
  is_active boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.drops_awards (
  id uuid primary key default gen_random_uuid(),
  gift_id uuid not null references public.drops_gifts(id) on delete restrict,
  user_id uuid not null references auth.users(id) on delete cascade,
  recipient_email text not null check (char_length(recipient_email) between 3 and 254),
  mode text not null check (mode in ('manual', 'activity')),
  status text not null default 'assigned' check (status in ('assigned', 'claimed', 'fulfilled')),
  assigned_by uuid references auth.users(id) on delete set null,
  assigned_at timestamptz not null default now(),
  claimed_at timestamptz,
  fulfilled_at timestamptz,
  fulfilled_by uuid references auth.users(id) on delete set null,
  claim_payload text check (claim_payload is null or char_length(claim_payload) between 30 and 8192),
  constraint drops_awards_status_times check (
    (status = 'assigned' and claimed_at is null and fulfilled_at is null and claim_payload is null)
    or (status = 'claimed' and claimed_at is not null and fulfilled_at is null)
    or (status = 'fulfilled' and claimed_at is not null and fulfilled_at is not null and claim_payload is null)
  )
);
create index drops_awards_assigned_at_idx on public.drops_awards (assigned_at desc, id);
create index drops_awards_user_recent_idx on public.drops_awards (user_id, fulfilled_at desc);
create unique index drops_awards_one_open_per_user on public.drops_awards(user_id) where status <> 'fulfilled';

-- Reserve by INSERT with the award ID before a separately reviewed, explicitly
-- requested notification. A primary key blocks duplicate reservations; a pending
-- or uncertain send must never automatically be retried.
create table public.drops_notifications (
  award_id uuid primary key references public.drops_awards(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  state text not null default 'pending' check (state in ('pending', 'sent', 'failed', 'unknown')),
  provider_id text check (provider_id is null or char_length(provider_id) <= 200),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.drops_settings enable row level security;
alter table public.drops_gifts enable row level security;
alter table public.drops_awards enable row level security;
alter table public.drops_notifications enable row level security;

revoke all on public.drops_settings, public.drops_gifts, public.drops_awards, public.drops_notifications from public, anon, authenticated, service_role;
grant select, update (enabled, email_enabled, updated_by, updated_at) on public.drops_settings to service_role;
grant select, insert (title, description, kind, image_url, sponsor, quantity, created_by), update (is_active) on public.drops_gifts to service_role;
grant select on public.drops_awards to service_role;
grant select, insert (award_id, actor_id, state), update (state, provider_id, updated_at) on public.drops_notifications to service_role;

-- The Auth table is not readable by service_role through the Data API.
-- Keep narrowly scoped privileged helpers in a non-exposed schema; the exposed
-- wrappers below are SECURITY INVOKER and callable only by service_role.
create function drops_internal.is_admin(actor uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from auth.users as u
    where u.id = actor and u.deleted_at is null and not coalesce(u.is_anonymous, false)
      and (u.banned_until is null or u.banned_until <= pg_catalog.now())
      and (u.raw_app_meta_data ->> 'role' = 'admin' or u.raw_app_meta_data -> 'is_admin' = 'true'::jsonb)
  );
$$;
revoke all on function drops_internal.is_admin(uuid) from public, anon, authenticated, service_role;

create function drops_internal.assign_award(p_actor uuid, p_gift_id uuid, p_mode text, p_email text default null)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  current_enabled boolean;
  selected_gift public.drops_gifts%rowtype;
  target_id uuid;
  target_email text;
  match_count integer;
  new_award uuid;
begin
  if not drops_internal.is_admin(p_actor) then raise exception 'DROP_ADMIN_REQUIRED'; end if;
  if p_mode not in ('manual', 'activity') or p_mode is null then raise exception 'DROP_BAD_MODE'; end if;

  -- Serialise reservations (including activity selection) and coordinate with
  -- program enable/disable. No reservation is possible if the program is off.
  select s.enabled into current_enabled from public.drops_settings s where s.id = 1 for update;
  if not coalesce(current_enabled, false) then raise exception 'DROP_DISABLED'; end if;
  select g.* into selected_gift from public.drops_gifts g where g.id = p_gift_id for update;
  if not found or not selected_gift.is_active then raise exception 'DROP_GIFT_UNAVAILABLE'; end if;
  if selected_gift.awarded_count >= selected_gift.quantity then raise exception 'DROP_OUT_OF_STOCK'; end if;

  if p_mode = 'manual' then
    if p_email is null or char_length(p_email) not between 3 and 254 then raise exception 'DROP_RECIPIENT_UNAVAILABLE'; end if;
    select count(*)::integer, min(u.id::text)::uuid, min(u.email)
      into match_count, target_id, target_email
    from auth.users u
    where lower(u.email) = lower(p_email)
      and u.email_confirmed_at is not null and u.deleted_at is null and not coalesce(u.is_anonymous, false)
      and (u.banned_until is null or u.banned_until <= pg_catalog.now());
    if match_count <> 1 then raise exception 'DROP_RECIPIENT_UNAVAILABLE'; end if;
    if exists (
      select 1 from public.drops_awards a where a.user_id = target_id
        and (a.status <> 'fulfilled' or a.fulfilled_at >= pg_catalog.now() - interval '30 days')
    ) then raise exception 'DROP_ALREADY_AWARDED'; end if;
  else
    -- Weighted random draw, not a leaderboard or completion checklist. Only
    -- existing server-held study evidence can admit a user to the bounded cohort.
    -- Public guide opens are an engagement signal, not a reading-duration or
    -- completion claim. An empty views table simply gives no such signal.
    with bounds as (
      select pg_catalog.now() as current_time, pg_catalog.now() - interval '90 days' as study_cutoff,
        pg_catalog.now() - interval '30 days' as social_cutoff
    ), quiz_by_exam as (
      select coalesce(t.user_id, p.auth_user_id) as user_id, t.exam_id, max(t.submitted_at) as last_study
      from public.exam_attempts t
      join public.practice_exams e on e.id = t.exam_id
      left join public.user_profiles p on p.id = t.profile_id
      cross join bounds b
      where t.status in ('submitted', 'failed') and t.submitted_at between b.study_cutoff and b.current_time
        and t.started_at <= t.submitted_at and coalesce(t.time_used_seconds, 0) > 0
        and t.time_used_seconds <= 60 * e.duration_minutes + 10
        and t.total_questions >= 10 and e.total_questions >= 10 and e.published
        and coalesce(t.user_id, p.auth_user_id) is not null
        and (t.user_id is null or p.auth_user_id is null or t.user_id = p.auth_user_id)
        and coalesce(t.correct_answers, 0) + coalesce(t.wrong_answers, 0) >= (t.total_questions + 1) / 2
        and e.id not in ('d7676be6-faa5-4917-87aa-ea03321b760e'::uuid, 'bba1f08b-b787-456c-810b-901a777d9acf'::uuid)
        and btrim(e.title) !~* '^(test|demo|sample|dummy|fixture|placeholder)([ _:-]+([0-9]+|[IVXLCDM]+))?$'
        and btrim(e.title) !~* '^(admin|system|smoke|qa|internal|temporary|staging)[[:space:]]+(test|demo|fixture)([[:space:]_:-]|$)'
        and btrim(e.title) !~* '^(test|demo|sample|dummy|fixture|placeholder)[[:space:]]*[:–—-]'
        and (
          select count(distinct a.question_id)
          from public.exam_answers a
          join public.practice_questions q on q.id = a.question_id and q.exam_id = t.exam_id
          where a.attempt_id = t.id and a.selected_option in ('a', 'b', 'c', 'd')
        ) >= (t.total_questions + 1) / 2
      group by coalesce(t.user_id, p.auth_user_id), t.exam_id
    ), guide_by_resource as (
      select p.auth_user_id as user_id,
        regexp_replace(g.resource_url, '^https://(www[.])?tobixfuoye[.]com[.]ng', '') as guide_path,
        max(v.viewed_at) as last_study
      from public.student_resource_views v
      join public.user_profiles p on p.id = v.profile_id
      join public.student_resources g on g.id = v.resource_id
      cross join bounds b
      where p.auth_user_id is not null and v.viewed_at between b.study_cutoff and b.current_time
        and g.is_published and g.file_type = 'study_guide'
        and g.resource_url ~ '^(https://(www[.])?tobixfuoye[.]com[.]ng)?/study-resources/guides/[a-z0-9][a-z0-9-]*$'
        and btrim(g.title) !~* '^(test|demo|sample|dummy|fixture|placeholder)([ _:-]+([0-9]+|[IVXLCDM]+))?$'
        and btrim(g.title) !~* '^(admin|system|smoke|qa|internal|temporary|staging)[[:space:]]+(test|demo|fixture)([[:space:]_:-]|$)'
        and btrim(g.title) !~* '^(test|demo|sample|dummy|fixture|placeholder)[[:space:]]*[:–—-]'
      group by p.auth_user_id, regexp_replace(g.resource_url, '^https://(www[.])?tobixfuoye[.]com[.]ng', '')
    ), study_components as (
      select q.user_id, max(q.last_study) as last_study, 4 * least(count(*), 6) as weight
        from quiz_by_exam q group by q.user_id
      union all
      select g.user_id, max(g.last_study), 4 * least(count(*), 5)
        from guide_by_resource g group by g.user_id
    ), study as (
      select sc.user_id, max(sc.last_study) as last_study, sum(sc.weight) as weight
      from study_components sc group by sc.user_id
    ), eligible as (
      select u.id, u.email, st.weight as study_weight
      from study st
      join auth.users u on u.id = st.user_id
      where u.email_confirmed_at is not null and u.email is not null and u.deleted_at is null and not coalesce(u.is_anonymous, false)
        and (u.banned_until is null or u.banned_until <= pg_catalog.now())
        and not coalesce(u.raw_app_meta_data ->> 'role' = 'admin' or u.raw_app_meta_data -> 'is_admin' = 'true'::jsonb, false)
        and not exists (select 1 from public.drops_awards a where a.user_id = u.id
          and (a.status <> 'fulfilled' or a.fulfilled_at >= pg_catalog.now() - interval '30 days'))
      order by st.last_study desc, u.id
      limit 200
    )
    select candidate.id, candidate.email into target_id, target_email
    from eligible candidate
    cross join bounds b
    -- The share route associates link ownership only with its verified-owner
    -- cookie. Distinct owned links count lightly; we never read visitor hashes.
    left join lateral (
      select least(count(distinct active_link.exam_id), 2)::double precision * 0.125 as boost
      from public.exam_share_links active_link
      join public.user_profiles sender on sender.id = active_link.owner_profile_id
      join public.practice_exams shared on shared.id = active_link.exam_id
      where sender.auth_user_id = candidate.id and active_link.exam_kind = 'classic'
        and shared.published and shared.total_questions >= 10
        and shared.id not in ('d7676be6-faa5-4917-87aa-ea03321b760e'::uuid, 'bba1f08b-b787-456c-810b-901a777d9acf'::uuid)
        and btrim(shared.title) !~* '^(test|demo|sample|dummy|fixture|placeholder)([ _:-]+([0-9]+|[IVXLCDM]+))?$'
        and btrim(shared.title) !~* '^(admin|system|smoke|qa|internal|temporary|staging)[[:space:]]+(test|demo|fixture)([[:space:]_:-]|$)'
        and btrim(shared.title) !~* '^(test|demo|sample|dummy|fixture|placeholder)[[:space:]]*[:–—-]'
        and exists (
          select 1 from public.exam_share_actions event where event.link_id = active_link.id
            and event.created_at between b.social_cutoff and b.current_time
        )
    ) share_actions on true
    -- Give slightly more weight to a referral with a corroborated completion
    -- by an independently authenticated account on that same classic bank.
    left join lateral (
      select least(count(distinct invitee.auth_user_id), 2)::double precision * 0.50 as boost
      from public.exam_share_links link
      join public.user_profiles sender on sender.id = link.owner_profile_id
      join public.exam_share_referrals ref on ref.link_id = link.id
      join public.user_profiles invitee on invitee.id = ref.profile_id
      join auth.users invited on invited.id = invitee.auth_user_id
      join quiz_by_exam proof on proof.user_id = invited.id and proof.exam_id = link.exam_id and proof.last_study >= ref.created_at
      where sender.auth_user_id = candidate.id and invited.id <> candidate.id and link.exam_kind = 'classic'
        and invited.email_confirmed_at is not null and invited.deleted_at is null and not coalesce(invited.is_anonymous, false)
        and ref.created_at between b.social_cutoff and b.current_time
    ) shares on true
    -- Only protected, verified actor events are read. Raw Talk rows, identifiers,
    -- comment contents and anonymous counters are excluded. Like/unlike toggles
    -- net per day, and repeated events on the same day never multiply points.
    left join lateral (
      select least(count(*) filter (where activity.liked), 3)::double precision * 0.125
        + least(count(*) filter (where activity.commented), 2)::double precision * 0.25 as boost
      from (
        select
          count(*) filter (where event.action in ('post_like', 'comment_like'))
            > count(*) filter (where event.action in ('post_unlike', 'comment_unlike')) as liked,
          bool_or(event.action = 'comment_posted') as commented
        from public.profile_community_activity event
        where event.auth_user_id = candidate.id and event.created_at between b.social_cutoff and b.current_time
        group by (event.created_at at time zone 'Africa/Lagos')::date
      ) activity
    ) community on true
    -- An exponential race samples each candidate in proportion to their weight.
    -- Weights never leave this service-only function, nor are they shown to admins.
    order by -pg_catalog.ln(greatest(pg_catalog.random(), 1e-12))
        / (candidate.study_weight::double precision + coalesce(share_actions.boost, 0) + coalesce(shares.boost, 0) + coalesce(community.boost, 0))
    limit 1;
    if target_id is null then raise exception 'DROP_NO_ACTIVITY_RECIPIENT'; end if;
  end if;

  insert into public.drops_awards (gift_id, user_id, recipient_email, mode, assigned_by)
  values (selected_gift.id, target_id, target_email, p_mode, p_actor)
  on conflict do nothing returning id into new_award;
  if new_award is null then raise exception 'DROP_ALREADY_AWARDED'; end if;
  update public.drops_gifts g set awarded_count = g.awarded_count + 1 where g.id = selected_gift.id;
  return new_award;
end;
$$;
revoke all on function drops_internal.assign_award(uuid, uuid, text, text) from public, anon, authenticated;
grant execute on function drops_internal.assign_award(uuid, uuid, text, text) to service_role;

create function public.drops_assign(p_actor uuid, p_gift_id uuid, p_mode text, p_email text default null)
returns uuid
language sql security invoker set search_path = ''
as $$ select drops_internal.assign_award(p_actor, p_gift_id, p_mode, p_email) $$;
revoke all on function public.drops_assign(uuid, uuid, text, text) from public, anon, authenticated;
grant execute on function public.drops_assign(uuid, uuid, text, text) to service_role;

create function drops_internal.claim_award(p_user uuid, p_award_id uuid, p_kind text, p_encrypted text default null)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  current_enabled boolean;
  existing_status text;
  selected_kind text;
  selected_active boolean;
  claimed_id uuid;
begin
  if not exists (
    select 1 from auth.users u where u.id = p_user and u.deleted_at is null
      and not coalesce(u.is_anonymous, false) and u.email_confirmed_at is not null
      and (u.banned_until is null or u.banned_until <= pg_catalog.now())
  ) then raise exception 'DROP_RECIPIENT_UNAVAILABLE'; end if;
  select s.enabled into current_enabled from public.drops_settings s where s.id = 1 for update;
  if not coalesce(current_enabled, false) then raise exception 'DROP_DISABLED'; end if;
  select a.status, g.kind, g.is_active into existing_status, selected_kind, selected_active
    from public.drops_awards a join public.drops_gifts g on g.id = a.gift_id
    where a.id = p_award_id and a.user_id = p_user for update of a, g;
  if not found or not selected_active then raise exception 'DROP_AWARD_UNAVAILABLE'; end if;
  if existing_status = 'claimed' then return p_award_id; end if;
  if existing_status <> 'assigned' then raise exception 'DROP_AWARD_UNAVAILABLE'; end if;
  if selected_kind is distinct from p_kind then raise exception 'DROP_AWARD_UNAVAILABLE'; end if;
  if selected_kind = 'sponsored' then
    if p_encrypted is not null then raise exception 'DROP_BAD_PAYLOAD'; end if;
  elsif p_encrypted is null or char_length(p_encrypted) not between 30 and 8192
    or p_encrypted !~ '^v1[.][A-Za-z0-9_-]{16}[.][A-Za-z0-9_-]{22}[.][A-Za-z0-9_-]+$' then
    raise exception 'DROP_BAD_PAYLOAD';
  end if;
  update public.drops_awards a
    set status = 'claimed', claimed_at = pg_catalog.now(), claim_payload = p_encrypted
    where a.id = p_award_id and a.user_id = p_user and a.status = 'assigned'
    returning a.id into claimed_id;
  if claimed_id is null then raise exception 'DROP_AWARD_UNAVAILABLE'; end if;
  return claimed_id;
end;
$$;
revoke all on function drops_internal.claim_award(uuid, uuid, text, text) from public, anon, authenticated;
grant execute on function drops_internal.claim_award(uuid, uuid, text, text) to service_role;

create function public.drops_claim(p_user uuid, p_award_id uuid, p_kind text, p_encrypted text default null)
returns uuid
language sql security invoker set search_path = ''
as $$ select drops_internal.claim_award(p_user, p_award_id, p_kind, p_encrypted) $$;
revoke all on function public.drops_claim(uuid, uuid, text, text) from public, anon, authenticated;
grant execute on function public.drops_claim(uuid, uuid, text, text) to service_role;

create function drops_internal.fulfill_award(p_actor uuid, p_award_id uuid)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare completed uuid;
begin
  if not drops_internal.is_admin(p_actor) then raise exception 'DROP_ADMIN_REQUIRED'; end if;
  -- Record a human-confirmed manual fulfilment. Do not send or transfer
  -- anything. Erase the sensitive fulfilment payload once it is no longer needed.
  update public.drops_awards a set status = 'fulfilled',
    fulfilled_at = pg_catalog.now(), fulfilled_by = p_actor, claim_payload = null
    where a.id = p_award_id and a.status = 'claimed' returning a.id into completed;
  if completed is null then raise exception 'DROP_AWARD_NOT_CLAIMED'; end if;
  return completed;
end;
$$;
revoke all on function drops_internal.fulfill_award(uuid, uuid) from public, anon, authenticated;
grant execute on function drops_internal.fulfill_award(uuid, uuid) to service_role;

create function public.drops_fulfill(p_actor uuid, p_award_id uuid)
returns uuid
language sql security invoker set search_path = ''
as $$ select drops_internal.fulfill_award(p_actor, p_award_id) $$;
revoke all on function public.drops_fulfill(uuid, uuid) from public, anon, authenticated;
grant execute on function public.drops_fulfill(uuid, uuid) to service_role;

-- Reuse the existing study-resource view event. Never trust a browser-supplied
-- user ID or profile ID; the service-only wrapper is called by a server route
-- which supplies its verified session user, and this helper verifies the link.
-- An authenticated guide OPEN is not a claim about time spent or completion.
create function drops_internal.record_guide_open(p_user uuid, p_slug text)
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  current_enabled boolean;
  linked_profile uuid;
  guide_id uuid;
  day_start timestamptz;
begin
  if p_slug is null or p_slug !~ '^[a-z0-9][a-z0-9-]{0,199}$' then return false; end if;
  select s.enabled into current_enabled from public.drops_settings s where s.id = 1 for share;
  if not coalesce(current_enabled, false) then return false; end if;
  if not exists (
    select 1 from auth.users u
    where u.id = p_user and u.email_confirmed_at is not null and u.deleted_at is null
      and not coalesce(u.is_anonymous, false) and (u.banned_until is null or u.banned_until <= pg_catalog.now())
      and not coalesce(u.raw_app_meta_data ->> 'role' = 'admin' or u.raw_app_meta_data -> 'is_admin' = 'true'::jsonb, false)
  ) then return false; end if;
  select p.id into linked_profile from public.user_profiles p
    where p.auth_user_id = p_user order by p.id limit 1;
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
  day_start := pg_catalog.date_trunc('day', pg_catalog.now() at time zone 'Africa/Lagos') at time zone 'Africa/Lagos';
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('drops:guide:' || p_user::text || ':' || guide_id::text || ':'
      || ((day_start at time zone 'Africa/Lagos')::date)::text, 0)
  );
  if exists (
    select 1 from public.student_resource_views v
    join public.user_profiles p on p.id = v.profile_id
    where p.auth_user_id = p_user and v.resource_id = guide_id
      and v.viewed_at >= day_start and v.viewed_at < day_start + interval '24 hours'
  ) then return false; end if;
  insert into public.student_resource_views(profile_id, resource_id) values (linked_profile, guide_id);
  return true;
end;
$$;
revoke all on function drops_internal.record_guide_open(uuid, text) from public, anon, authenticated;
grant execute on function drops_internal.record_guide_open(uuid, text) to service_role;

create function public.drops_record_guide_open(p_user uuid, p_slug text)
returns boolean
language sql security invoker set search_path = ''
as $$ select drops_internal.record_guide_open(p_user, p_slug) $$;
revoke all on function public.drops_record_guide_open(uuid, text) from public, anon, authenticated;
grant execute on function public.drops_record_guide_open(uuid, text) to service_role;

commit;
