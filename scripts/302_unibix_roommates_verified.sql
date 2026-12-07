-- Draft only. This does not migrate, expose, or repurpose legacy local-session Roommates.
-- The verified UniBix server passes the auth user ID; no anonymous/authenticated role can call the function or see these tables.
begin;

create table if not exists public.unibix_roommate_profiles (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  candidate_id uuid not null unique default gen_random_uuid(),
  display_name text not null check (char_length(display_name) between 1 and 35),
  area text not null check (area in ('any','oye','ikole')),
  sleep text not null check (sleep in ('flexible','early','late')),
  study text not null check (study in ('either','quiet','lively')),
  budget int not null check (budget between 10000 and 3000000),
  active boolean not null default false,
  updated_at timestamptz not null default now()
);
create index if not exists unibix_roommate_profile_search on public.unibix_roommate_profiles(area,updated_at desc) where active;

create table if not exists public.unibix_roommate_matches (
  id uuid primary key default gen_random_uuid(),
  requester uuid not null references public.unibix_roommate_profiles(owner_id) on delete cascade,
  recipient uuid not null references public.unibix_roommate_profiles(owner_id) on delete cascade,
  state text not null default 'pending' check (state in ('pending','accepted','declined','closed')),
  created_at timestamptz not null default now(),
  changed_at timestamptz not null default now(),
  check (requester <> recipient)
);
create index if not exists unibix_roommate_match_requester on public.unibix_roommate_matches(requester,created_at desc);
create index if not exists unibix_roommate_match_recipient on public.unibix_roommate_matches(recipient,created_at desc);

create table if not exists public.unibix_roommate_blocks (
  blocker uuid references public.unibix_roommate_profiles(owner_id) on delete cascade,
  blocked uuid references public.unibix_roommate_profiles(owner_id) on delete cascade,
  primary key (blocker,blocked),
  check (blocker <> blocked)
);

create table if not exists public.unibix_roommate_messages (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.unibix_roommate_matches(id) on delete cascade,
  sender uuid not null references auth.users(id) on delete cascade,
  client_id uuid not null,
  body text not null check (char_length(body) between 1 and 1000),
  sent_at timestamptz not null default now(),
  unique (match_id,sender,client_id)
);
create index if not exists unibix_roommate_message_match_time on public.unibix_roommate_messages(match_id,sent_at desc,id desc);

alter table public.unibix_roommate_profiles enable row level security;
alter table public.unibix_roommate_matches enable row level security;
alter table public.unibix_roommate_blocks enable row level security;
alter table public.unibix_roommate_messages enable row level security;
revoke all on public.unibix_roommate_profiles,public.unibix_roommate_matches,public.unibix_roommate_blocks,public.unibix_roommate_messages from public,anon,authenticated;
grant select,insert,update,delete on public.unibix_roommate_profiles,public.unibix_roommate_matches,public.unibix_roommate_blocks,public.unibix_roommate_messages to service_role;

create or replace function public.unibix_roommate_op(p_actor uuid,p_op text,p_input jsonb)
returns jsonb
language plpgsql security invoker
set search_path = ''
as $roommates$
declare
  me public.unibix_roommate_profiles%rowtype;
  other public.unibix_roommate_profiles%rowtype;
  pair public.unibix_roommate_matches%rowtype;
  listings jsonb := '[]'::jsonb;
  messages jsonb := '[]'::jsonb;
  match_view jsonb := null;
  normalized_body text;
  match_key uuid;
  client_key uuid;
  nominated uuid;
  changed_room uuid;
  ts timestamptz := statement_timestamp();
begin
  if p_actor is null or p_input is null or jsonb_typeof(p_input) <> 'object'
    or p_op is null or p_op not in ('home','save','pause','invite','decide','disconnect','send','chat') then
    return '{"code":"bad"}'::jsonb;
  end if;

  -- Transitions are serialized, short SQL transactions. If two users invite at once,
  -- neither can make a second active pair nor enroll an already matched participant.
  if p_op in ('save','pause','invite','decide','disconnect') then
    perform pg_advisory_xact_lock(984711209,'312'::int);
  end if;

  select * into me from public.unibix_roommate_profiles where owner_id=p_actor;

  if p_op='save' then
    if coalesce(char_length(p_input->>'name'),0) not between 1 and 35
      or coalesce(p_input->>'area','') not in ('any','oye','ikole')
      or coalesce(p_input->>'sleep','') not in ('flexible','early','late')
      or coalesce(p_input->>'study','') not in ('either','quiet','lively')
      or coalesce(p_input->>'budget','') !~ '^[0-9]{5,7}$' then return '{"code":"bad"}'::jsonb; end if;
    if (p_input->>'budget')::int not between 10000 and 3000000 then return '{"code":"bad"}'::jsonb; end if;
    insert into public.unibix_roommate_profiles(owner_id,display_name,area,sleep,study,budget,active,updated_at)
    values (p_actor,p_input->>'name',p_input->>'area',p_input->>'sleep',p_input->>'study',(p_input->>'budget')::int,true,ts)
    on conflict(owner_id) do update set display_name=excluded.display_name,area=excluded.area,sleep=excluded.sleep,
      study=excluded.study,budget=excluded.budget,active=true,updated_at=excluded.updated_at
    returning * into me;
    p_op:='home';
  end if;

  if p_op='pause' then
    update public.unibix_roommate_profiles set active=false,updated_at=ts,candidate_id=gen_random_uuid() where owner_id=p_actor;
    update public.unibix_roommate_matches set state='closed',changed_at=ts
      where p_actor in (requester,recipient) and state in ('pending','accepted');
    return '{"ok":true}'::jsonb;
  end if;

  if p_op='home' then
    if me.owner_id is null then return '{"profile":null,"matches":null,"candidates":[]}'::jsonb; end if;
    select * into pair from public.unibix_roommate_matches
      where p_actor in (requester,recipient) and (state='accepted' or (state='pending' and created_at>ts-interval '7 days'))
      order by changed_at desc,id desc limit 1;
    if pair.id is not null then
      select * into other from public.unibix_roommate_profiles where owner_id = case when pair.requester=p_actor then pair.recipient else pair.requester end;
      if other.active and me.active then
        match_view:=jsonb_build_object('id',pair.id,'name',other.display_name,'state',pair.state,'outgoing',pair.requester=p_actor);
      end if;
    end if;
    if me.active and me.updated_at>ts-interval '30 days' and match_view is null then
      select coalesce(jsonb_agg(jsonb_build_object(
        'id',c.candidate_id,'name',c.display_name,'area',c.area,'sleep',c.sleep,'study',c.study,'budget',c.budget
      ) order by c.rank,c.updated_at desc,c.candidate_id),'[]'::jsonb) into listings
      from (
        select v.*, (case when v.area=me.area then 0 else 2 end + case when v.sleep=me.sleep then 0 else 1 end +
                     case when v.study=me.study then 0 else 1 end) as rank
        from public.unibix_roommate_profiles v
        where v.active and v.owner_id<>p_actor and v.updated_at>ts-interval '30 days'
          and (v.area=me.area or v.area='any' or me.area='any')
          and not exists(select 1 from public.unibix_roommate_blocks b
            where (b.blocker=p_actor and b.blocked=v.owner_id) or (b.blocker=v.owner_id and b.blocked=p_actor))
          and not exists(select 1 from public.unibix_roommate_matches x
            where v.owner_id in (x.requester,x.recipient) and (x.state='accepted' or (x.state='pending' and x.created_at>ts-interval '7 days')))
        order by rank,v.updated_at desc,v.candidate_id limit 24
      ) c;
    end if;
    return jsonb_build_object('profile',jsonb_build_object('area',me.area,'sleep',me.sleep,'study',me.study,'budget',me.budget,
      'active',me.active,'listed',me.active and me.updated_at>ts-interval '30 days'),'matches',match_view,'candidates',listings);
  end if;

  if me.owner_id is null or not me.active then return '{"code":"inactive"}'::jsonb; end if;

  if p_op='invite' then
    if coalesce(p_input->>'candidate','') !~* '^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$' then return '{"code":"bad"}'::jsonb; end if;
    nominated:=(p_input->>'candidate')::uuid;
    if me.updated_at<=ts-interval '30 days' then return '{"code":"inactive"}'::jsonb; end if;
    select * into other from public.unibix_roommate_profiles where candidate_id=nominated and owner_id<>p_actor
      and active and updated_at>ts-interval '30 days' and (area=me.area or area='any' or me.area='any');
    if other.owner_id is null or exists(select 1 from public.unibix_roommate_blocks b
      where (b.blocker=p_actor and b.blocked=other.owner_id) or (b.blocker=other.owner_id and b.blocked=p_actor))
    then return '{"code":"not_found"}'::jsonb; end if;
    if exists(select 1 from public.unibix_roommate_matches x
      where ((x.requester=p_actor and x.recipient=other.owner_id) or (x.recipient=p_actor and x.requester=other.owner_id))
        and x.state in ('declined','closed') and x.changed_at>ts-interval '7 days')
    then return '{"code":"not_found"}'::jsonb; end if;
    if exists(select 1 from public.unibix_roommate_matches x
      where (x.requester in (p_actor,other.owner_id) or x.recipient in (p_actor,other.owner_id))
        and (x.state='accepted' or (x.state='pending' and x.created_at>ts-interval '7 days')))
    then return '{"code":"conflict"}'::jsonb; end if;
    if (select count(*) from public.unibix_roommate_matches where requester=p_actor and created_at>ts-interval '1 day')>=4
    then return '{"code":"rate"}'::jsonb; end if;
    insert into public.unibix_roommate_matches(requester,recipient) values(p_actor,other.owner_id);
    return '{"ok":true}'::jsonb;
  end if;

  if coalesce(p_input->>'match','') !~* '^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$' then return '{"code":"bad"}'::jsonb; end if;
  match_key:=(p_input->>'match')::uuid;
  -- Only the two participants can even learn that the specified match exists.
  select * into pair from public.unibix_roommate_matches where id=match_key and p_actor in (requester,recipient)
    and (state='accepted' or (state='pending' and created_at>ts-interval '7 days')) for update;
  if pair.id is null then return '{"code":"not_found"}'::jsonb; end if;
  select * into other from public.unibix_roommate_profiles where owner_id=case when pair.requester=p_actor then pair.recipient else pair.requester end;
  if not coalesce(other.active,false) then return '{"code":"not_found"}'::jsonb; end if;

  if p_op='decide' then
    if pair.recipient<>p_actor or pair.state<>'pending' then return '{"code":"not_found"}'::jsonb; end if;
    if coalesce(p_input->>'decision','') not in ('accept','decline') then return '{"code":"bad"}'::jsonb; end if;
    update public.unibix_roommate_matches set state=case when p_input->>'decision'='accept' then 'accepted' else 'declined' end,
      changed_at=ts where id=pair.id;
    return '{"ok":true}'::jsonb;
  end if;
  if p_op='disconnect' then
    if jsonb_typeof(p_input->'block') is distinct from 'boolean' then return '{"code":"bad"}'::jsonb; end if;
    if p_input->'block' = 'true'::jsonb then
      insert into public.unibix_roommate_blocks(blocker,blocked) values(p_actor,other.owner_id) on conflict do nothing;
    end if;
    update public.unibix_roommate_matches set state='closed',changed_at=ts where id=pair.id;
    return '{"ok":true}'::jsonb;
  end if;
  if pair.state<>'accepted' then return '{"code":"not_found"}'::jsonb; end if;

  if p_op='send' then
    if coalesce(p_input->>'clientId','') !~* '^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$' then return '{"code":"bad"}'::jsonb; end if;
    client_key:=(p_input->>'clientId')::uuid;
    normalized_body:=btrim(coalesce(p_input->>'body',''));
    if char_length(normalized_body) not between 1 and 1000 then return '{"code":"bad"}'::jsonb; end if;
    select id into changed_room from public.unibix_roommate_messages where match_id=pair.id and sender=p_actor and client_id=client_key;
    if changed_room is not null then return '{"ok":true}'::jsonb; end if;
    if (select count(*) from public.unibix_roommate_messages where match_id=pair.id and sender=p_actor
      and sent_at>ts-interval '1 minute')>=12 then return '{"code":"rate"}'::jsonb; end if;
    insert into public.unibix_roommate_messages(match_id,sender,client_id,body)
      values(pair.id,p_actor,client_key,normalized_body);
    return '{"ok":true}'::jsonb;
  end if;

  select coalesce(jsonb_agg(jsonb_build_object('id',x.id,'mine',x.sender=p_actor,'body',x.body,'sentAt',x.sent_at)
    order by x.sent_at,x.id),'[]'::jsonb) into messages
    from (select id,sender,body,sent_at from public.unibix_roommate_messages
      where match_id=pair.id order by sent_at desc,id desc limit 50) x;
  return jsonb_build_object('messages',messages);
end
$roommates$;
revoke all on function public.unibix_roommate_op(uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.unibix_roommate_op(uuid,text,jsonb) to service_role;

commit;
