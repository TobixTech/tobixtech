begin;
-- Keep the original switches, active round and intake settings.
alter table public.unibix_launch_controls drop constraint unibix_launch_controls_feature_check;
alter table public.unibix_launch_controls add constraint unibix_launch_controls_feature_check
 check(feature in ('anonymousTalk','marketplace','accommodations','weeklyCbt','studyPartners'));
insert into public.unibix_launch_controls(feature,enabled) values ('studyPartners',false);

create table public.study_people (
  id uuid primary key default gen_random_uuid(),
  owner uuid unique not null references auth.users on delete cascade,
  alias text not null, department text not null, level int not null check(level between 100 and 600 and level%100=0),
  courses text[] not null check(cardinality(courses) between 1 and 6),
  period text not null check(period in ('Morning','Afternoon','Evening')),
  goal text not null check(goal in ('CBT practice','Read together','Revision')),
  style text not null check(style in ('Online','On campus','Either')),
  strength text not null default '', focus text not null default '',
  active boolean not null default true, suspended boolean not null default false
);
create index study_match_courses on public.study_people using gin(courses) where active and not suspended;
create table public.study_pairs (
  id uuid primary key default gen_random_uuid(),
  sender uuid not null references public.study_people on delete cascade,
  recipient uuid not null references public.study_people on delete cascade,
  course text not null, state text not null default 'pending' check(state in ('pending','accepted','closed')),
  changed timestamptz not null default now(), check(sender<>recipient)
);
create unique index study_one_pair on public.study_pairs (least(sender,recipient),greatest(sender,recipient)) where state<>'closed';
create index study_outgoing on public.study_pairs(sender,changed desc);
create index study_incoming on public.study_pairs(recipient,changed desc);
create table public.study_blocks (
  actor uuid references public.study_people on delete cascade, target uuid references public.study_people on delete cascade,
  primary key(actor,target), check(actor<>target)
);
create table public.study_slots (
  id uuid primary key default gen_random_uuid(), pair uuid not null references public.study_pairs on delete cascade,
  proposer uuid not null references public.study_people on delete cascade, starts timestamptz not null,
  confirmed boolean not null default false, done uuid[] not null default '{}', closed boolean not null default false
);
create unique index study_next_slot on public.study_slots(pair) where not closed;
create table public.study_reports (
  id uuid primary key default gen_random_uuid(), reporter uuid references public.study_people on delete set null,
  target uuid references public.study_people on delete cascade, reason text not null,
  created timestamptz not null default now(), resolved_at timestamptz
);
create index study_open_reports on public.study_reports(created) where resolved_at is null;
create table public.study_battles (
 id uuid primary key default gen_random_uuid(), pair uuid not null references public.study_pairs on delete cascade,
 questions jsonb not null, expires timestamptz not null default now()+interval '1 day',
 first_score int, second_score int, created timestamptz not null default now()
);
create index study_battle_pairs on public.study_battles(pair,created desc);
create table public.study_circles(
 id uuid primary key default gen_random_uuid(), host uuid not null references public.study_people on delete cascade,
 course text not null, target int not null check(target between 1 and 10), created timestamptz not null default now()
);
create table public.study_members(
 circle uuid references public.study_circles on delete cascade, person uuid references public.study_people on delete cascade,
 joined boolean not null default false, finished int not null default 0, primary key(circle,person)
);
create index study_groups_person on public.study_members(person);
create table public.study_messages(
 id uuid primary key default gen_random_uuid(), pair uuid not null references public.study_pairs on delete cascade,
 author uuid references public.study_people on delete cascade, body text not null check(length(body) between 1 and 400),
 created timestamptz not null default now()
);
create index study_chat_pair on public.study_messages(pair,created desc);
create function public.study_separate() returns trigger language plpgsql security invoker set search_path=public,pg_temp as $$
begin
 if new.state='closed' then
  delete from study_messages where pair=new.id;
  update study_slots set closed=true where pair=new.id and not closed;
  delete from study_members x using study_circles g where x.circle=g.id and
   ((g.host=new.sender and x.person=new.recipient) or (g.host=new.recipient and x.person=new.sender));
 end if;
 return new;
end $$;
create trigger study_pair_closes after update of state on public.study_pairs for each row execute function public.study_separate();
revoke all on function public.study_separate() from public,anon,authenticated;
do $$
declare t text;
begin
 foreach t in array array['study_people','study_pairs','study_blocks','study_slots','study_reports','study_battles','study_circles','study_members','study_messages'] loop
   execute format('alter table public.%I enable row level security',t);
   execute format('revoke all on public.%I from public,anon,authenticated',t);
   execute format('grant select,insert,update,delete on public.%I to service_role',t);
 end loop;
end $$;

-- Only the authenticated server resolves p_owner. Public profiles have separate opaque IDs.
create function public.study_partners(p_owner uuid,p_action text,p_input jsonb)
returns jsonb language plpgsql security invoker set search_path = public,pg_temp as $$
declare
 me study_people; peer study_people; link study_pairs; slot study_slots;
 who uuid; peer_id uuid; chosen text; session_start timestamptz;
 battle study_battles; pool jsonb; marks int; grp study_circles; circles jsonb; matches jsonb; connections jsonb; blocked jsonb;
begin
 if not exists(select 1 from unibix_launch_controls where feature='studyPartners' and enabled)
 then return '{"error":"paused"}'; end if;
 select * into me from study_people where owner=p_owner;
 if me.suspended then return '{"error":"suspended"}'; end if;
 if p_action='inbox' then
   if me.id is null or not me.active then return '{"invites":0,"groups":0,"plans":0}'; end if;
   return jsonb_build_object(
     'invites',(select count(*) from study_pairs where recipient=me.id and state='pending'),
     'groups',(select count(*) from study_members where person=me.id and not joined),
     'plans',(select count(*) from study_slots s join study_pairs l on s.pair=l.id
         where l.state='accepted' and me.id in(l.sender,l.recipient) and not s.closed and
           ((not s.confirmed and s.proposer<>me.id and s.starts>now()) or
            (s.confirmed and s.starts between now()-interval '25 minutes' and now()+interval '1 day' and not(me.id=any(s.done)))))
   );
 end if;
 -- Stable lock ordering serialises reciprocal invitations, blocking and session actions.
 if p_action in ('circle','join','exit','step') then
   select * into me from study_people where owner=p_owner for update;
   if me.id is null or not me.active or me.suspended then return '{"error":"conflict"}'; end if;
   if p_action='circle' then
    chosen:=p_input->>'course';
    if not chosen=any(me.courses) or (select count(*) from study_circles where host=me.id)>=3 then return '{"error":"limit"}'; end if;
    insert into study_circles(host,course,target) values(me.id,chosen,(p_input->>'target')::int) returning * into grp;
    insert into study_members(circle,person,joined) values(grp.id,me.id,true);
   else
    select g.* into grp from study_circles g join study_members x on x.circle=g.id
      where g.id=(p_input->>'group')::uuid and x.person=me.id for update of g;
    if grp.id is null then return '{"error":"conflict"}'; end if;
    if p_action='exit' then
     if grp.host=me.id then delete from study_circles where id=grp.id;
     else delete from study_members where circle=grp.id and person=me.id; end if;
    elsif p_action='join' then
     update study_members set joined=true where circle=grp.id and person=me.id;
    else
     update study_members set finished=finished+1 where circle=grp.id and person=me.id and joined
      and finished=(p_input->>'previous')::int and finished<grp.target;
     if not found then return '{"error":"conflict"}'; end if;
    end if;
   end if;
 elsif p_action not in ('status','save','leave') then
   peer_id := (p_input->>'person')::uuid;
   if me.id is null or not me.active or peer_id is null or peer_id=me.id then return '{"error":"conflict"}'; end if;
   perform id from study_people where id in (me.id,peer_id) order by id for update;
   select * into me from study_people where owner=p_owner;
   select * into peer from study_people where id=peer_id;
   if not me.active or me.suspended or peer.id is null then return '{"error":"conflict"}'; end if;
   select * into link from study_pairs where state<>'closed' and
     ((sender=me.id and recipient=peer_id) or (recipient=me.id and sender=peer_id)) for update;
 end if;

 if p_action in ('circle','join','exit','step') then null;
 elsif p_action='save' then
   insert into study_people as old (owner,alias,department,level,courses,period,goal,style,strength,focus)
   values(p_owner,p_input->>'alias',p_input->>'department',(p_input->>'level')::int,
     array(select jsonb_array_elements_text(p_input->'courses')),p_input->>'period',p_input->>'goal',p_input->>'style',
     coalesce(p_input->>'strength',''),coalesce(p_input->>'focus',''))
   on conflict(owner) do update set alias=excluded.alias,department=excluded.department,level=excluded.level,
     courses=excluded.courses,period=excluded.period,goal=excluded.goal,style=excluded.style,
     strength=excluded.strength,focus=excluded.focus,active=true where not old.suspended returning * into me;
   if me.id is null then return '{"error":"suspended"}'; end if;
   delete from study_circles where host=me.id and not(course=any(me.courses));
   update study_pairs set state='closed',changed=now() where me.id in (sender,recipient)
     and state<>'closed' and not(course=any(me.courses));
 elsif p_action='leave' then
   delete from study_circles where host=me.id; delete from study_members where person=me.id;
   update study_people set active=false,alias='Former student',department='',courses=array['Inactive'],
     level=100,style='Either',period='Morning',goal='Revision',strength='',focus='' where id=me.id;
   update study_pairs set state='closed',changed=now() where me.id in (sender,recipient) and state<>'closed';
   return '{"me":null,"matches":[],"connections":[],"blocked":[]}';
 elsif p_action='unblock' then
   delete from study_blocks where actor=me.id and target=peer_id;
 elsif p_action<>'status' then
   if not peer.active or peer.suspended or exists(select 1 from study_blocks where
     (actor=me.id and target=peer_id) or (actor=peer_id and target=me.id)) then return '{"error":"conflict"}'; end if;
   if p_action in ('report','block') then
     if link.id is null and not me.courses && peer.courses then return '{"error":"conflict"}'; end if;
     if p_action='report' then
       if (select count(*) from study_reports where reporter=me.id and created>now()-interval '24 hours')>=12 then return '{"error":"limit"}'; end if;
       insert into study_reports(reporter,target,reason) values(me.id,peer_id,p_input->>'reason');
     end if;
     delete from study_members m where m.person=me.id and m.circle in(select circle from study_members where person=peer_id)
       and m.circle not in(select id from study_circles where host=me.id);
     insert into study_blocks values(me.id,peer_id) on conflict do nothing;
     update study_pairs set state='closed',changed=now() where id=link.id;
   elsif p_action='invite' then
     chosen:=p_input->>'course';
     if link.id is not null or chosen is null or not(chosen=any(me.courses) and chosen=any(peer.courses))
       or exists(select 1 from study_pairs where me.id in (sender,recipient) and peer_id in (sender,recipient)
         and changed>now()-interval '24 hours') then return '{"error":"conflict"}'; end if;
     if (select count(*) from study_pairs where sender=me.id and changed>now()-interval '24 hours')>=10
       or (select count(*) from study_pairs where recipient=peer_id and state='pending')>=20
       then return '{"error":"limit"}'; end if;
     insert into study_pairs(sender,recipient,course) values(me.id,peer_id,chosen);
   elsif link.id is null or link.id is distinct from (p_input->>'pair')::uuid then return '{"error":"conflict"}';
   elsif p_action='close' then
     update study_pairs set state='closed',changed=now() where id=link.id;
   elsif p_action='accept' and link.recipient=me.id and link.state='pending' then
     update study_pairs set state='accepted',changed=now() where id=link.id;
   elsif link.state='accepted' then
     select * into slot from study_slots where pair=link.id and not closed for update;
     if p_action='add' then
       select * into grp from study_circles where host=me.id and course=link.course and id=(p_input->>'group')::uuid for update;
       if grp.id is null or (select count(*) from study_members where circle=grp.id)>=10 or
         exists(select 1 from study_members m join study_blocks b on
           (b.actor=m.person and b.target=peer_id) or (b.target=m.person and b.actor=peer_id) where m.circle=grp.id)
         then return '{"error":"conflict"}'; end if;
       insert into study_members(circle,person) values(grp.id,peer_id) on conflict do nothing;
     elsif p_action='message' then
       if (select count(*) from study_messages where pair=link.id and author=me.id and created>now()-interval '1 minute')>=8 then return '{"error":"limit"}'; end if;
       insert into study_messages(pair,author,body) values(link.id,me.id,p_input->>'text');
       delete from study_messages where id in (select id from study_messages where pair=link.id order by created desc offset 30);
     elsif p_action='battle' then
       select * into battle from study_battles where pair=link.id order by created desc limit 1;
       if battle.id is not null and battle.expires>now() and (battle.first_score is null or battle.second_score is null)
        then return '{"error":"conflict"}'; end if;
       select jsonb_agg(q) into pool from (
        select q from unibix_offline_practice_packs pack cross join lateral jsonb_array_elements(pack.questions) q
        where is_published and provenance='independently-authored-offline-practice'
         and upper(regexp_replace(course_code,'[ -]','','g'))=link.course and jsonb_array_length(q->'choices')=4
         and q->>'answer' in ('0','1','2','3') order by random() limit 5
       ) questions;
       if coalesce(jsonb_array_length(pool),0)<5 then return '{"error":"no-pack"}'; end if;
       delete from study_battles where pair=link.id;
       insert into study_battles(pair,questions) values(link.id,pool);
     elsif p_action='submit' then
       select * into battle from study_battles where pair=link.id and id=(p_input->>'battle')::uuid for update;
       if battle.id is null or battle.expires<=now() or
         (case when me.id=link.sender then battle.first_score else battle.second_score end) is not null
         then return '{"error":"conflict"}'; end if;
       select count(*) into marks from jsonb_array_elements(battle.questions) with ordinality as a(q,i)
         where q->>'answer'=(p_input->'answers')->>(i::int-1);
       if me.id=link.sender then update study_battles set first_score=marks where id=battle.id;
       else update study_battles set second_score=marks where id=battle.id;end if;
     elsif p_action='plan' then
       session_start := (p_input->>'starts')::timestamptz;
       if slot.id is not null or session_start is null or session_start<=now() or session_start>now()+interval '30 days'
         then return '{"error":"time"}'; end if;
       insert into study_slots(pair,proposer,starts) values(link.id,me.id,session_start);
     elsif slot.id is null or slot.id is distinct from (p_input->>'slot')::uuid then return '{"error":"conflict"}';
     elsif p_action='confirm' and slot.proposer<>me.id and not slot.confirmed and slot.starts>now() then
       update study_slots set confirmed=true where id=slot.id;
     elsif p_action='cancel' then update study_slots set closed=true where id=slot.id;
     elsif p_action='done' and slot.confirmed and slot.starts<=now() and not(me.id=any(slot.done)) then
       update study_slots set done=array_append(done,me.id) where id=slot.id;
     else return '{"error":"conflict"}'; end if;
   else return '{"error":"conflict"}'; end if;
 end if;
 if me.id is null or not me.active then return '{"me":null,"matches":[],"connections":[],"blocked":[]}'; end if;
 select coalesce(jsonb_agg(to_jsonb(m) order by m.score desc,m.id),'[]') into matches from (
   select p.id,p.alias,p.department,p.level,p.period,p.goal,p.style,shared.courses,
     30 + 15*(lower(me.department)=lower(p.department))::int + 15*(me.level=p.level)::int +
     15*(me.period=p.period)::int + 10*(me.goal=p.goal)::int +
     10*((me.focus<>'' and lower(me.focus)=lower(p.strength)) or (me.strength<>'' and lower(me.strength)=lower(p.focus)))::int +
     5*(me.style=p.style or me.style='Either' or p.style='Either')::int score
   from study_people p cross join lateral (select array(select unnest(me.courses) intersect select unnest(p.courses) order by 1) courses) shared
   where p.id<>me.id and p.active and not p.suspended and p.courses && me.courses
   and not exists(select 1 from study_blocks where (actor=me.id and target=p.id) or (actor=p.id and target=me.id))
   and not exists(select 1 from study_pairs where me.id in (sender,recipient) and p.id in (sender,recipient)
       and (state<>'closed' or changed>now()-interval '24 hours'))
   order by score desc,p.id limit 20
 ) m;
 select coalesce(jsonb_agg(to_jsonb(c)),'[]') into connections from (
   select p.id,p.alias,p.department,p.level,p.period,p.goal,p.style,l.id pair,l.course,
     (select coalesce(jsonb_agg(jsonb_build_object('mine',author=me.id,'text',body) order by created),'[]')
       from study_messages where pair=l.id) messages,
     (select jsonb_build_object('id',b.id,'expires',b.expires,
       'submitted',case when me.id=l.sender then first_score is not null else second_score is not null end,
       'scores',case when first_score is not null and second_score is not null then
        case when l.sender=me.id then jsonb_build_array(first_score,second_score) else jsonb_build_array(second_score,first_score) end end,
       'questions',(select jsonb_agg(jsonb_build_object('prompt',q->'prompt','choices',q->'choices') order by i)
           from jsonb_array_elements(b.questions) with ordinality a(q,i)))
       from study_battles b where b.pair=l.id and b.expires>now() order by created desc limit 1) battle,
     case when l.state='accepted' then 'accepted' when l.sender=me.id then 'outgoing' else 'incoming' end state,
     case when s.id is not null then jsonb_build_object('id',s.id,'starts',s.starts,'mine',s.proposer=me.id,
       'confirmed',s.confirmed,'done',me.id=any(s.done),'partnerDone',p.id=any(s.done)) end slot
   from study_pairs l join study_people p on p.id=case when l.sender=me.id then l.recipient else l.sender end
   left join study_slots s on s.pair=l.id and not s.closed
   where me.id in(l.sender,l.recipient) and l.state<>'closed' and p.active and not p.suspended
   order by l.changed desc
 ) c;
 select coalesce(jsonb_agg(jsonb_build_object('id',p.id,'alias',p.alias)),'[]') into blocked
   from study_blocks b join study_people p on p.id=b.target where b.actor=me.id;
 select coalesce(jsonb_agg(jsonb_build_object('id',g.id,'host',g.host=me.id,'name',h.alias,
   'course',g.course,'target',g.target,'joined',x.joined,'finished',x.finished,
   'members',case when x.joined then (select jsonb_agg(jsonb_build_object('alias',p.alias,'finished',z.finished) order by p.alias)
    from study_members z join study_people p on p.id=z.person where z.circle=g.id and z.joined and p.active and not p.suspended) else '[]'::jsonb end)
   order by g.created),'[]') into circles from study_circles g join study_members x on x.circle=g.id
    join study_people h on h.id=g.host where x.person=me.id and h.active and not h.suspended;
 return jsonb_build_object('circles',circles,'me',to_jsonb(me)-'owner'-'id'-'suspended'-'active',
   'matches',matches,'connections',connections,'blocked',blocked);
end $$;
revoke all on function public.study_partners(uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.study_partners(uuid,text,jsonb) to service_role;
create function public.study_resolve(p_id uuid,p_suspend boolean) returns boolean
 language plpgsql security invoker set search_path=public,pg_temp as $$
 declare subject uuid;
 begin
  update study_reports set resolved_at=now() where id=p_id and resolved_at is null returning target into subject;
  if subject is null then return false;end if;
  if p_suspend then
   update study_people set suspended=true where id=subject;
   update study_pairs set state='closed',changed=now() where subject in(sender,recipient) and state<>'closed';
   delete from study_circles where host=subject;
   delete from study_members where person=subject;
  end if;
  return true;
 end $$;
revoke all on function public.study_resolve(uuid,boolean) from public,anon,authenticated;
grant execute on function public.study_resolve(uuid,boolean) to service_role;
commit;
