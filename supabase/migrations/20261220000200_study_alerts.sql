begin;
-- One private wake-up channel per account. The broadcast contains no chat or student data.
create policy unibix_study_receive on realtime.messages for select to authenticated
using (extension='broadcast' and (select realtime.topic())='study:'||(select auth.uid())::text);
create function public.study_wake(person_id uuid) returns void language plpgsql security definer set search_path='' as $$
declare topic text;
begin
 select 'study:'||owner::text into topic from public.study_people where id=person_id and active and not suspended;
 if topic is not null then
  perform realtime.send('{}'::jsonb,'refresh',topic,true);
 end if;
exception when others then
 -- The normal inbox refresh is the fallback when Realtime is unavailable.
 raise warning 'Study wake-up unavailable (%)',sqlstate;
end $$;
revoke all on function public.study_wake(uuid) from public,anon,authenticated;
grant execute on function public.study_wake(uuid) to service_role;

alter table public.study_members add column read_at timestamptz not null default now();
alter table public.study_pairs add column sender_read timestamptz not null default now(),
 add column recipient_read timestamptz not null default now();
alter function public.study_partners(uuid,text,jsonb) rename to study_room_actions;
create function public.study_partners(p_owner uuid,p_action text,p_input jsonb) returns jsonb
language plpgsql security invoker set search_path=public,pg_temp as $$
declare outbox jsonb; who uuid; other_person uuid; alerts jsonb; gid uuid; pid uuid; seen_at timestamptz;
begin
 outbox:=study_room_actions(p_owner,p_action,p_input);
 if outbox ? 'error' then return outbox; end if;
 select id into who from study_people where owner=p_owner and active and not suspended;
 if who is null then return outbox; end if;
 gid:=(p_input->>'group')::uuid;
 pid:=(p_input->>'pair')::uuid;
 if p_action='pulse' then
  select max(created) into seen_at from study_messages where pair=pid and author<>who;
  if seen_at is not null then
   update study_pairs set sender_read=case when sender=who then seen_at else sender_read end,
    recipient_read=case when recipient=who then seen_at else recipient_read end
    where id=pid and (case when sender=who then sender_read else recipient_read end)<seen_at;
  end if;
 elsif p_action in ('message','plan','confirm','cancel','invite','accept','battle','submit','add') then
  perform study_wake((p_input->>'person')::uuid);
 elsif p_action in ('post','schedule','publish','unschedule') then
  for other_person in select person from study_members where circle=gid and joined and person<>who loop
   perform study_wake(other_person);
  end loop;
 end if;
 if p_action in ('post','room') and (p_action='post' or p_input->>'reading'='true') then
  select max(created) into seen_at from study_room_posts where circle=gid and author<>who;
  update study_members set read_at=seen_at where circle=gid and person=who and read_at<seen_at;
 end if;
 if p_action<>'inbox' then return outbox; end if;
 select coalesce(jsonb_agg(row_data order by priority,at desc),'[]') into alerts from (
  select 'pair' as kind,l.id,p.alias as title,'chat' as pane,count(*) as n,max(m.created) as at,2 as priority
   from study_pairs l join study_messages m on m.pair=l.id join study_people p on p.id=m.author
   where l.state='accepted' and who in (l.sender,l.recipient) and m.author<>who and p.active and not p.suspended
   and m.created>case when l.sender=who then l.sender_read else l.recipient_read end group by l.id,p.alias
  union all
  select 'pair',l.id,p.alias,'plan',1,s.starts,1 from study_slots s join study_pairs l on l.id=s.pair
   join study_people p on p.id=case when l.sender=who then l.recipient else l.sender end
   where who in (l.sender,l.recipient) and l.state='accepted' and not s.closed
    and ((not s.confirmed and s.proposer<>who and s.starts>now()) or
    (s.confirmed and s.starts between now()-interval '25 minutes' and now()+interval '1 day' and not(who=any(s.done))))
  union all
  select 'group',c.id,coalesce(c.title,c.course),x.pane,x.n,x.at,x.priority
   from study_members m join study_circles c on c.id=m.circle join study_people h on h.id=c.host
   cross join lateral (
    select 'chat' as pane,count(*) as n,max(created) as at,2 as priority from study_room_posts r
      where r.circle=c.id and r.author<>who and r.created>m.read_at having count(*)>0
    union all select 'quiz',1,c.posted,3 where c.quiz_id is not null and m.score is null and c.host<>who
    union all select 'plan',1,c.starts,1 where c.starts>now()-interval '25 minutes' and
     ((m.attending and c.starts<=now()+interval '1 day') or (not m.attending and c.starts>now()))
   ) x where m.person=who and m.joined and h.active and not h.suspended
 ) row_data;
 return outbox||jsonb_build_object('alerts',alerts,'channel','study:'||p_owner::text);
end $$;
revoke all on function public.study_partners(uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.study_partners(uuid,text,jsonb) to service_role;
commit;
