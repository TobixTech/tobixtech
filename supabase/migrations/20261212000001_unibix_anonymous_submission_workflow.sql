alter table public.unibix_anonymous_talk_posts
  add column if not exists client_request_id uuid,
  add column if not exists withdrawn_at timestamptz;

create unique index if not exists unibix_anon_request_once
  on public.unibix_anonymous_talk_posts(author_uid, client_request_id)
  where client_request_id is not null;

grant update (withdrawn_at) on public.unibix_anonymous_talk_posts to service_role;

create or replace function public.unibix_anonymous_talk_submit_once(
  p_actor uuid, p_parent uuid, p_body text, p_request uuid
) returns text language plpgsql security invoker set search_path = '' as $$
declare prior public.unibix_anonymous_talk_posts%rowtype;
begin
  if p_actor is null or p_request is null or p_body is null or char_length(btrim(p_body)) not between 8 and 800
    then return 'invalid'; end if;
  perform pg_advisory_xact_lock(hashtextextended('anonymous-talk:' || p_actor::text, 0));
  select * into prior from public.unibix_anonymous_talk_posts
    where author_uid=p_actor and client_request_id=p_request;
  if found then
    if prior.parent_id is distinct from p_parent or prior.body <> btrim(p_body) then return 'conflict'; end if;
    return case when prior.withdrawn_at is not null then 'withdrawn' else prior.state end;
  end if;
  if (select count(*) from public.unibix_anonymous_talk_posts
    where author_uid=p_actor and created_at>=now()-interval '24 hours') >= 6 then return 'limited'; end if;
  if p_parent is not null then
    perform 1 from public.unibix_anonymous_talk_posts where id=p_parent and state='approved' and parent_id is null for share;
    if not found then return 'not_found'; end if;
  end if;
  insert into public.unibix_anonymous_talk_posts(author_uid,parent_id,body,client_request_id)
  values(p_actor,p_parent,btrim(p_body),p_request);
  return 'pending';
end;
$$;

create or replace function public.unibix_anonymous_talk_withdraw(p_actor uuid,p_post uuid)
returns boolean language plpgsql security invoker set search_path = '' as $$
begin
  update public.unibix_anonymous_talk_posts set state='removed', reviewed_at=now(),
    withdrawn_at=now(), moderator_uid=p_actor
  where id=p_post and author_uid=p_actor and state='pending';
  return found or exists(select from public.unibix_anonymous_talk_posts
                     where id=p_post and author_uid=p_actor and withdrawn_at is not null);
end;
$$;

revoke all on function public.unibix_anonymous_talk_submit_once(uuid,uuid,text,uuid),
  public.unibix_anonymous_talk_withdraw(uuid,uuid) from public,anon,authenticated;
grant execute on function public.unibix_anonymous_talk_submit_once(uuid,uuid,text,uuid),
  public.unibix_anonymous_talk_withdraw(uuid,uuid) to service_role;
