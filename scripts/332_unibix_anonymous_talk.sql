-- Private release-candidate schema. Do not apply to production before integrated approval.
begin;

create table public.unibix_anonymous_talk_posts (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references public.unibix_anonymous_talk_posts(id) on delete cascade,
  author_uid uuid not null,
  body text not null check (char_length(btrim(body)) between 8 and 800),
  created_at timestamptz not null default now(),
  state text not null default 'pending' check (state in ('pending','approved','rejected','removed')),
  reviewed_at timestamptz,
  moderator_uid uuid,
  check ((state = 'pending' and reviewed_at is null and moderator_uid is null) or
         (state <> 'pending' and reviewed_at is not null and moderator_uid is not null))
);

create table public.unibix_anonymous_talk_reports (
  post_id uuid not null references public.unibix_anonymous_talk_posts(id) on delete cascade,
  reporter_uid uuid not null,
  reason text not null check (reason in ('harassment','personal-info','spam','other')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  primary key (post_id,reporter_uid)
);

create table public.unibix_anonymous_talk_audit (
  id bigint generated always as identity primary key,
  post_id uuid not null references public.unibix_anonymous_talk_posts(id) on delete cascade,
  actor_uid uuid not null,
  decision text not null check (decision in ('approve','reject','remove','keep')),
  created_at timestamptz not null default now()
);

create index on public.unibix_anonymous_talk_posts (parent_id,created_at desc,id desc) where state='approved';
create index on public.unibix_anonymous_talk_posts (author_uid,created_at desc);
create index on public.unibix_anonymous_talk_posts (created_at,id) where state='pending';
create index on public.unibix_anonymous_talk_reports (created_at,post_id) where resolved_at is null;
create index on public.unibix_anonymous_talk_reports (reporter_uid,created_at desc);
create index on public.unibix_anonymous_talk_audit (post_id,created_at desc);

alter table public.unibix_anonymous_talk_posts enable row level security;
alter table public.unibix_anonymous_talk_reports enable row level security;
alter table public.unibix_anonymous_talk_audit enable row level security;
revoke all on public.unibix_anonymous_talk_posts,public.unibix_anonymous_talk_reports,public.unibix_anonymous_talk_audit from public,anon,authenticated,service_role;
grant select,insert on public.unibix_anonymous_talk_posts,public.unibix_anonymous_talk_reports to service_role;
grant update (state,reviewed_at,moderator_uid) on public.unibix_anonymous_talk_posts to service_role;
grant update (resolved_at) on public.unibix_anonymous_talk_reports to service_role;
grant insert on public.unibix_anonymous_talk_audit to service_role;

create function public.unibix_anonymous_talk_submit(p_actor uuid,p_parent uuid,p_body text)
returns text language plpgsql security invoker set search_path='' as $$
begin
  if p_actor is null or p_body is null or char_length(btrim(p_body)) not between 8 and 800 then return 'invalid'; end if;
  perform pg_advisory_xact_lock(hashtextextended('anonymous-talk:'||p_actor::text,0));
  if (select count(*) from public.unibix_anonymous_talk_posts
      where author_uid=p_actor and created_at>=now()-interval '24 hours') >= 6 then return 'limited'; end if;
  if p_parent is not null then
    perform 1 from public.unibix_anonymous_talk_posts
    where id=p_parent and state='approved' and parent_id is null for share;
    if not found then return 'not_found'; end if;
  end if;
  insert into public.unibix_anonymous_talk_posts(author_uid,parent_id,body) values(p_actor,p_parent,btrim(p_body));
  return 'pending';
end;
$$;

create function public.unibix_anonymous_talk_report(p_actor uuid,p_post uuid,p_reason text)
returns text language plpgsql security invoker set search_path='' as $$
declare
  target public.unibix_anonymous_talk_posts%rowtype;
begin
  if p_actor is null or p_reason is null or p_reason not in ('harassment','personal-info','spam','other') then return 'invalid'; end if;
  perform pg_advisory_xact_lock(hashtextextended('anonymous-talk:'||p_actor::text,0));
  select * into target from public.unibix_anonymous_talk_posts where id=p_post and state='approved' for share;
  if not found or target.author_uid=p_actor then return 'not_found'; end if;
  if target.parent_id is not null then
    perform 1 from public.unibix_anonymous_talk_posts where id=target.parent_id and state='approved' for share;
    if not found then return 'not_found'; end if;
  end if;
  if exists(select 1 from public.unibix_anonymous_talk_reports where post_id=p_post and reporter_uid=p_actor) then return 'reported'; end if;
  if (select count(*) from public.unibix_anonymous_talk_reports
      where reporter_uid=p_actor and created_at>=now()-interval '24 hours') >= 12 then return 'limited'; end if;
  insert into public.unibix_anonymous_talk_reports(post_id,reporter_uid,reason)
  values (p_post,p_actor,p_reason) on conflict do nothing;
  return 'reported';
end;
$$;

create function public.unibix_anonymous_talk_review(p_actor uuid,p_post uuid,p_decision text)
returns text language plpgsql security invoker set search_path='' as $$
declare
  target public.unibix_anonymous_talk_posts%rowtype;
  next_state text;
begin
  if p_actor is null or p_decision is null or p_decision not in ('approve','reject','remove','keep') then return 'invalid'; end if;
  select * into target from public.unibix_anonymous_talk_posts where id=p_post for update;
  if not found then return 'not_found'; end if;
  if p_decision in ('approve','reject') and target.state='pending' then
    if p_decision='approve' and target.parent_id is not null then
      perform 1 from public.unibix_anonymous_talk_posts where id=target.parent_id and state='approved' for share;
      if not found then return 'conflict'; end if;
    end if;
    next_state:=case when p_decision='approve' then 'approved' else 'rejected' end;
  elsif p_decision='remove' and target.state='approved' then
    next_state:='removed';
  elsif p_decision='keep' and target.state='approved' and exists(
      select 1 from public.unibix_anonymous_talk_reports where post_id=p_post and resolved_at is null
    ) then
    next_state:='approved';
  else
    return 'conflict';
  end if;
  update public.unibix_anonymous_talk_posts set state=next_state,reviewed_at=now(),moderator_uid=p_actor where id=p_post;
  update public.unibix_anonymous_talk_reports set resolved_at=now() where post_id=p_post and resolved_at is null;
  insert into public.unibix_anonymous_talk_audit(post_id,actor_uid,decision) values(p_post,p_actor,p_decision);
  return next_state;
end;
$$;

revoke execute on function public.unibix_anonymous_talk_submit(uuid,uuid,text),public.unibix_anonymous_talk_report(uuid,uuid,text),public.unibix_anonymous_talk_review(uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.unibix_anonymous_talk_submit(uuid,uuid,text),public.unibix_anonymous_talk_report(uuid,uuid,text),public.unibix_anonymous_talk_review(uuid,uuid,text) to service_role;
commit;
