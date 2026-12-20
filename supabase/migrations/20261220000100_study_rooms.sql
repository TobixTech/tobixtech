begin;
-- Existing rooms remain private. Pending invitations reserve a seat.
alter table public.study_circles add column title text check(length(title) between 3 and 48),
 add column listed boolean not null default false,
 add column starts timestamptz, add column topic text, add column quiz jsonb,
 add column quiz_id uuid, add column posted timestamptz;
create index study_directory on public.study_circles(course,created desc) where listed;
alter table public.study_members add column seen timestamptz, add column attending boolean not null default false,
 add column score smallint check(score between 0 and 5);
alter table public.study_pairs add column sender_seen timestamptz, add column recipient_seen timestamptz;
create table public.study_room_posts(
 id uuid primary key default gen_random_uuid(),circle uuid not null,author uuid not null,
 body text not null check(length(body) between 1 and 400), created timestamptz not null default now(),
 foreign key(circle,author) references public.study_members(circle,person) on delete cascade
);
create index study_room_stream on public.study_room_posts(circle,created desc);
alter table public.study_room_posts enable row level security;
revoke all on public.study_room_posts from public,anon,authenticated;
grant select,insert,delete on public.study_room_posts to service_role;

-- Hosts who block a public joiner have no pair to close.
create function public.study_room_block() returns trigger language plpgsql security invoker set search_path=public,pg_temp as $$
begin
 delete from study_members m using study_circles g where g.id=m.circle and g.host=new.actor and m.person=new.target;
 return new;
end $$;
revoke all on function public.study_room_block() from public,anon,authenticated;
create trigger study_room_blocked after insert on public.study_blocks for each row execute function public.study_room_block();

alter function public.study_partners(uuid,text,jsonb) rename to study_partners_base;
create function public.study_partners(p_owner uuid,p_action text,p_input jsonb) returns jsonb
language plpgsql security invoker set search_path=public,pg_temp as $$
declare
 me study_people; g study_circles; link study_pairs; result jsonb; directory jsonb; stream jsonb;
 pool jsonb; begin_at timestamptz; marks int; viewing boolean; latest uuid; previous_ids uuid[];
begin
 if not exists(select 1 from unibix_launch_controls where feature='studyPartners' and enabled) then return '{"error":"paused"}'; end if;
 if p_action='inbox' then return study_partners_base(p_owner,p_action,p_input); end if;
 select * into me from study_people where owner=p_owner;
 if me.suspended then return '{"error":"suspended"}'; end if;
 if p_action in ('room','post','schedule','unschedule','rsvp','publish','grade','enrol','pulse') then
  if me.id is null or not me.active then return '{"error":"conflict"}'; end if;
  if p_action='pulse' then
   select * into link from study_pairs where id=(p_input->>'pair')::uuid and state='accepted'
    and me.id in(sender,recipient) for update;
   if not found then return '{"error":"conflict"}'; end if;
   viewing:=me.id=link.sender;
   if coalesce(case when viewing then link.sender_seen else link.recipient_seen end,'-infinity')<now()-interval '20 seconds' then
    update study_pairs set sender_seen=case when viewing then now() else sender_seen end,
      recipient_seen=case when not viewing then now() else recipient_seen end where id=link.id;
   end if;
   return jsonb_build_object('online',coalesce((case when viewing then link.recipient_seen else link.sender_seen end)>now()-interval '55 seconds',false),
    'messages',(select coalesce(jsonb_agg(jsonb_build_object('mine',author=me.id,'text',body,'at',created) order by created),'[]')
     from study_messages where pair=link.id));
  end if;
  if p_action='enrol' then
   select * into me from study_people where owner=p_owner and active and not suspended for update;
   if not found then return '{"error":"conflict"}'; end if;
  end if;
  select * into g from study_circles where id=(p_input->>'group')::uuid for update;
  if g.id is null or not exists(select 1 from study_people where id=g.host and active and not suspended)
   or exists(select 1 from study_members m join study_blocks b on (b.actor=me.id and b.target=m.person)
     or (b.target=me.id and b.actor=m.person) where m.circle=g.id) then return '{"error":"conflict"}'; end if;
  if p_action='enrol' then
   if not g.listed or not(g.course=any(me.courses)) or exists(select 1 from study_members where circle=g.id and person=me.id)
    or (select count(*) from study_members where circle=g.id)>=10 then return '{"error":"conflict"}'; end if;
   if (select count(*) from study_members where person=me.id)>=20 then return '{"error":"limit"}'; end if;
   insert into study_members(circle,person,joined) values(g.id,me.id,true);
   result:=study_partners_base(p_owner,'status','{}');
  else
   if not exists(select 1 from study_members where circle=g.id and person=me.id and joined) then return '{"error":"conflict"}'; end if;
   if p_action in ('schedule','unschedule','publish') and g.host<>me.id then return '{"error":"conflict"}'; end if;
   if p_action='post' then
    if (select count(*) from study_room_posts where circle=g.id and author=me.id and created>now()-interval '1 minute')>=8 then return '{"error":"limit"}'; end if;
    insert into study_room_posts(circle,author,body) values(g.id,me.id,p_input->>'text');
    delete from study_room_posts where id in(select id from study_room_posts where circle=g.id order by created desc offset 40);
   elsif p_action in ('schedule','unschedule') then
    if p_action='schedule' then
     begin_at:=(p_input->>'starts')::timestamptz;
     if begin_at is null or begin_at<=now() or begin_at>now()+interval '30 days' then return '{"error":"time"}'; end if;
    end if;
    update study_circles set starts=begin_at,topic=p_input->>'topic' where id=g.id returning * into g;
    update study_members set attending=(person=me.id and begin_at is not null) where circle=g.id;
   elsif p_action='rsvp' then
    if g.starts is null or g.starts<> (p_input->>'starts')::timestamptz or g.starts+interval '25 minutes'<=now() then return '{"error":"conflict"}'; end if;
    update study_members set attending=(p_input->>'attending')::boolean where circle=g.id and person=me.id;
   elsif p_action='publish' then
    if g.posted>now()-interval '5 minutes' then return '{"error":"limit"}'; end if;
    if p_input ? 'questions' then
     pool:=p_input->'questions';
    else
    select jsonb_agg(q) into pool from (
      select q from unibix_offline_practice_packs pack cross join lateral jsonb_array_elements(pack.questions) q
      where is_published and provenance='independently-authored-offline-practice'
       and upper(regexp_replace(course_code,'[ -]','','g'))=g.course and jsonb_array_length(q->'choices')=4
       and q->>'answer' in ('0','1','2','3') and length(q->>'prompt')>0 order by random() limit 5
    ) sample;
    end if;
    if coalesce(jsonb_array_length(pool),0)<>5 then return '{"error":"questions"}'; end if;
    update study_circles set quiz=pool,quiz_id=gen_random_uuid(),posted=now() where id=g.id returning * into g;
    update study_members set score=null where circle=g.id;
   elsif p_action='grade' then
    if g.quiz_id is null or g.quiz_id is distinct from (p_input->>'quiz')::uuid or jsonb_array_length(p_input->'answers')<>5 then return '{"error":"conflict"}'; end if;
    select count(*) into marks from jsonb_array_elements(g.quiz) with ordinality t(q,i) where q->>'answer'=p_input->'answers'->>(i::int-1);
    update study_members set score=marks where circle=g.id and person=me.id and score is null;
    if not found then return '{"error":"conflict"}'; end if;
   end if;
   update study_members set seen=now() where circle=g.id and person=me.id and (seen is null or seen<now()-interval '20 seconds');
   select score into marks from study_members where circle=g.id and person=me.id;
   select coalesce(jsonb_agg(jsonb_build_object('mine',author=me.id,'text',body,'alias',p.alias,'at',created) order by created),'[]')
     into stream from study_room_posts r join study_people p on p.id=r.author where r.circle=g.id and p.active and not p.suspended;
   return jsonb_build_object('messages',stream,'title',g.title,'starts',g.starts,'topic',g.topic,'listed',g.listed,
    'members',(select jsonb_agg(jsonb_build_object('alias',p.alias,'id',p.id,'mine',m.person=me.id,'host',m.person=g.host,
     'online',coalesce(m.seen>now()-interval '55 seconds',false),'attending',m.attending,'finished',m.finished) order by (p.id=g.host) desc,p.alias)
      from study_members m join study_people p on m.person=p.id where m.circle=g.id and m.joined and p.active and not p.suspended),
    'score',marks,'attempts',(select count(score) from study_members where circle=g.id),'quiz',g.quiz_id,
    'questions',(select jsonb_agg(jsonb_build_object('prompt',q->'prompt','choices',q->'choices',
       'correct',case when marks is not null then (q->>'answer')::int end) order by i)
       from jsonb_array_elements(g.quiz) with ordinality t(q,i)));
  end if;
 else
  if p_action='circle' then
   perform id from study_people where id=me.id for update;
   previous_ids:=array(select id from study_circles where host=me.id);
  end if;
  if p_action='save' and me.id is not null then
   perform id from study_people where id=me.id for update;
   delete from study_members m using study_circles c where m.person=me.id and m.circle=c.id
    and c.host<>me.id and c.listed and not ((p_input->'courses') ? c.course);
  end if;
  result:=study_partners_base(p_owner,p_action,p_input);
  if result ? 'error' or result->>'me' is null then return result; end if;
  select * into me from study_people where owner=p_owner;
  if p_action='circle' then
   update study_circles set title=p_input->>'title',listed=coalesce((p_input->>'listed')::boolean,false)
    where host=me.id and not(id=any(previous_ids)) returning id into latest;
   result:=result||jsonb_build_object('createdRoom',latest);
  end if;
 end if;
 select coalesce(jsonb_agg(row_data),'[]') into directory from (
   select c.id,c.course,c.title,c.target,h.alias as name,(select count(*) from study_members where circle=c.id) as seats
   from study_circles c join study_people h on h.id=c.host
   where c.listed and h.active and not h.suspended and c.course=any(me.courses)
   and not exists(select 1 from study_members where circle=c.id and person=me.id)
   and not exists(select 1 from study_members m join study_blocks b on (b.actor=me.id and b.target=m.person)
    or (b.target=me.id and b.actor=m.person) where m.circle=c.id)
   order by c.created desc limit 60
 ) row_data;
 return result||jsonb_build_object('directory',directory,'titles',(select jsonb_object_agg(c.id,coalesce(c.title,c.course||' study group'))
   from study_circles c join study_members m on m.circle=c.id where m.person=me.id));
end $$;
revoke all on function public.study_partners(uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.study_partners(uuid,text,jsonb) to service_role;
commit;
