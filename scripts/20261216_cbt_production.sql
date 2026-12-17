begin;
create table public.cbt_jobs (
 id uuid primary key default gen_random_uuid(),
 day date not null, lane text not null check(lane in ('0900','0920')),
 slot int not null, course uuid not null references public.academic_course_catalog,
 scope text not null unique, code text not null, department text not null,
 brief jsonb not null, parts jsonb not null default '[]', chapters int generated always as (jsonb_array_length(parts)) stored,
 status text not null default 'queued' check(status in ('queued','working','blocked','review','paused','approved','staged','live')),
 lease uuid, due timestamptz not null default now(), failures int not null default 0,
 issue text, reviewer uuid, receipt jsonb, exam uuid default gen_random_uuid(), resource uuid default gen_random_uuid(),
 unique(day,lane,slot),unique(course),unique(exam),unique(resource),
 check(slot between 1 and case lane when '0900' then 10 else 50 end)
);
create table public.cbt_budget (day date primary key, used int not null default 0);
alter table public.cbt_jobs enable row level security;
alter table public.cbt_budget enable row level security;
revoke all on public.cbt_jobs,public.cbt_budget from public,anon,authenticated;
grant select,insert,update on public.cbt_jobs,public.cbt_budget to service_role;

-- One claim covers one chapter. Reserve calls before inference, even on failure.
create function public.cbt_take(cap int) returns setof public.cbt_jobs language plpgsql security invoker set search_path=public,pg_temp as $$
declare j public.cbt_jobs; today date := (now() at time zone 'UTC')::date;
begin
 if cap is null or cap not between 1 and 1000 then return; end if;
 select * into j from public.cbt_jobs where status in ('queued','working') and due<=now()
 order by due,day,lane,slot for update skip locked limit 1;
 if not found then return; end if;
 insert into public.cbt_budget(day) values(today) on conflict do nothing;
 update public.cbt_budget set used=used+1 where day=today and used<cap;
 if not found then return; end if;
 return query update public.cbt_jobs set status='working',lease=gen_random_uuid(),due=now()+interval '5 minutes'
 where id=j.id returning *;
end $$;
revoke all on function public.cbt_take(int) from public,anon,authenticated;
grant execute on function public.cbt_take(int) to service_role;
-- Review occurs in the protected operator workspace. Bind approval to the reviewed bytes.
create function public.cbt_stage(job_id uuid, reviewed_digest text, operator_id uuid, frozen boolean)
returns jsonb language plpgsql security invoker set search_path=public,pg_temp as $$
<<stage_data>>
declare j public.cbt_jobs; c public.academic_course_catalog; slug text; route text; reader jsonb; pack jsonb;
begin
 select * into strict j from public.cbt_jobs where id=job_id for update;
 if operator_id is null or frozen is null or j.status <> 'review' or md5(j.parts::text) is distinct from reviewed_digest
 or jsonb_array_length(j.parts)<>10 then raise exception 'Review required'; end if;
 select * into strict c from public.academic_course_catalog where id=j.course and verification_status='verified'
 and course_code=j.code and department=j.department and lower(trim(concat_ws('|',course_code,course_title,level,semester)))=j.scope for share;
 perform pg_advisory_xact_lock(hashtext('cbt-private-stage'));
 if exists(select from public.academic_practice_links where catalog_course_id=c.id)
 or exists(select from public.practice_exams where lower(trim(course_code))=lower(trim(j.code)))
 then raise exception 'Resolve shared coverage first';end if;
 if exists(select from jsonb_array_elements(j.parts) with ordinality s(v,i)
 where jsonb_array_length(v->'online') is distinct from 10 or jsonb_array_length(v->'offline') is distinct from 2
 or v->>'topic' is distinct from j.brief->'topics'->(i::int-1)->>'name'
 or v->'detail'->>0 is distinct from j.brief->'topics'->(i::int-1)->>'url'
 or coalesce(length(v->>'lesson'),0)<800 or coalesce(length(v->>'example'),0)<150)
 then raise exception 'Invalid chapter';end if;
 if (with items as (select x,regexp_replace(lower(x->>'prompt'),'[^[:alnum:]]','','g') k
 from jsonb_array_elements(j.parts) s cross join lateral jsonb_array_elements((s->'online')||(s->'offline')) x),
 old as (select regexp_replace(lower(question_text),'[^[:alnum:]]','','g') k from public.practice_questions
 union all select regexp_replace(lower(q->>'prompt'),'[^[:alnum:]]','','g') from public.unibix_offline_practice_packs cross join lateral jsonb_array_elements(questions) q)
 select count(distinct items.k) from items left join old using(k) where old.k is null and length(items.k)>10
 and x->>'answer' ~ '^[0-3]$' and length(x->>'explanation')>=40 and jsonb_array_length(x->'choices')=4
 and (select count(distinct lower(trim(z))) from jsonb_array_elements_text(x->'choices') z where trim(z)<>'')=4)<>120
 then raise exception 'Invalid or duplicate items';end if;
 slug:=lower(replace(j.code,' ','-'))||'-'||j.id;
 route:='/study-resources/guides/'||slug;
 select jsonb_build_object('code',j.code,'title',c.course_title,'slug',slug,'url',route,
 'references',(select jsonb_agg(jsonb_build_object('title',t->>'name','url',t->>'url')) from jsonb_array_elements(j.brief->'topics') t),
 'sections',jsonb_agg(jsonb_build_object('topic',s->>'topic','detail',s->'detail','lesson',s->>'lesson','example',s->>'example') order by i))
 into reader from jsonb_array_elements(j.parts) with ordinality a(s,i);
 select jsonb_agg(x||jsonb_build_object('id','q'||((i-1)*2+n)) order by i,n) into pack
 from jsonb_array_elements(j.parts) with ordinality a(s,i) cross join lateral jsonb_array_elements(s->'offline') with ordinality b(x,n);
 insert into public.practice_exams(id,school,department,course_code,subject,title,level,semester,duration_minutes,total_questions,published,is_frozen)
 values(j.exam,c.school,c.department,j.code,c.course_title,j.code||' · '||c.course_title,c.level::text,c.semester,60,100,false,frozen);
 insert into public.practice_questions(exam_id,question_text,option_a,option_b,option_c,option_d,correct_option,explanation,topic,difficulty)
 select j.exam,x->>'prompt',x->'choices'->>0,x->'choices'->>1,x->'choices'->>2,x->'choices'->>3,
 substr('abcd',(x->>'answer')::int+1,1),x->>'explanation',s->>'topic','medium'
 from jsonb_array_elements(j.parts) s cross join lateral jsonb_array_elements(s->'online') x;
 insert into public.academic_practice_links(exam_id,catalog_course_id,match_method) values(j.exam,c.id,'exact_code_title_level_semester') on conflict do nothing;
 insert into public.student_resources(id,school,department,course_code,level,title,category,file_type,resource_url,is_published)
 values(j.resource,c.school,c.department,j.code,c.level::text,j.code||' · '||c.course_title,'Study guide','study_guide','https://tobixfuoye.com.ng'||route,false);
 insert into public.learning_publication_pairs(exam_id,resource_id,slug,reader) values(j.exam,j.resource,slug,reader);
 insert into public.unibix_offline_practice_packs(id,version,course_code,title,summary,provenance,question_count,questions,is_published)
 values('practice-'||j.id,1,j.code,c.course_title,j.code||' independent practice','independently-authored-offline-practice',20,pack,false);
 if (select count(*) from public.practice_questions where exam_id=j.exam)<>100 or exists(
 select x->>'prompt',x->'choices',substr('abcd',(x->>'answer')::int+1,1),x->>'explanation',s->>'topic'
 from jsonb_array_elements(j.parts) s cross join lateral jsonb_array_elements(s->'online') x
 except select question_text,jsonb_build_array(option_a,option_b,option_c,option_d),correct_option,explanation,topic from public.practice_questions where exam_id=j.exam)
 or not exists(select from public.learning_publication_pairs p join public.practice_exams e on e.id=p.exam_id join public.student_resources r on r.id=p.resource_id
 where e.id=j.exam and r.id=j.resource and not e.published and not r.is_published and e.is_frozen=frozen and p.reader=stage_data.reader)
 or not exists(select from public.unibix_offline_practice_packs where id='practice-'||j.id and questions=pack and not is_published)
 then raise exception 'Readback failed';end if;
 update public.cbt_jobs set status='staged',reviewer=operator_id where id=j.id;
 update public.cbt_jobs set receipt=jsonb_build_object('day',j.day,'lane',j.lane,'course',c.id,'code',j.code,'source',c.source_url,'level',c.level,'semester',c.semester,'frozen',frozen,
 'exam',j.exam,'resource',j.resource,'route',route,'questions',100,'digest',reviewed_digest,'reader_md5',md5(reader::text),
 'pack','practice-'||j.id,'version',1,'offline_count',20,'status','private','pack_md5',md5(pack::text)) where id=j.id returning receipt into j.receipt;
 return j.receipt;
end $$;
revoke all on function public.cbt_stage(uuid,text,uuid,boolean) from public,anon,authenticated;
grant execute on function public.cbt_stage(uuid,text,uuid,boolean) to service_role;

-- Called only by the release controller with the pinned private receipts.
create function public.cbt_release(release_day date, release_lane text, receipts jsonb)
returns jsonb language plpgsql security invoker set search_path=public,pg_temp as $$
declare local_now timestamp:=clock_timestamp() at time zone 'Africa/Lagos';
 start_at timestamp; j public.cbt_jobs; ids uuid[]:='{}'; expected int; result jsonb;
begin
 if release_lane is null or release_lane not in ('0900','0920') or release_day is distinct from local_now::date
 then raise exception 'Wrong date or lane';end if;
 start_at:=release_day+case release_lane when '0900' then time '09:00' else time '09:20' end;
 if local_now<start_at or local_now>=start_at+interval '20 minutes' then raise exception 'Outside window';end if;
 expected:=jsonb_array_length(receipts);
 if expected is null or expected not between 1 and (case release_lane when '0900' then 10 else 50 end)
 then raise exception 'Invalid batch';end if;
 for j in select * from public.cbt_jobs b where b.day=release_day and b.lane=release_lane and b.status='staged'
 and b.receipt in (select value from jsonb_array_elements(receipts)) order by b.slot for update
 loop
  perform 1 from public.practice_exams e join public.learning_publication_pairs p on e.id=p.exam_id
  join public.student_resources r on r.id=p.resource_id join public.academic_practice_links l on l.exam_id=e.id
  join public.academic_course_catalog c on c.id=l.catalog_course_id
  where e.id=j.exam and r.id=j.resource and c.id=j.course and c.verification_status='verified'
  and c.course_code=j.code and c.course_title=e.subject and e.course_code=j.code and e.department=c.department
  and c.level::text=e.level and c.semester=e.semester and not e.published and not r.is_published
  and md5(p.reader::text)=j.receipt->>'reader_md5' and e.is_frozen=(j.receipt->>'frozen')::boolean
  and r.resource_url='https://tobixfuoye.com.ng'||(j.receipt->>'route') for update;
  if not found or j.reviewer is null or md5(j.parts::text) is distinct from j.receipt->>'digest'
  then raise exception 'Approval or pair changed';end if;
  perform 1 from public.practice_questions where exam_id=j.exam for update;
  if (select count(*) from public.practice_questions where exam_id=j.exam)<>100 or exists(
    select x->>'prompt',x->'choices',substr('abcd',(x->>'answer')::int+1,1),x->>'explanation',s->>'topic'
    from jsonb_array_elements(j.parts) s cross join lateral jsonb_array_elements(s->'online') x
    except select question_text,jsonb_build_array(option_a,option_b,option_c,option_d),correct_option,explanation,topic from public.practice_questions where exam_id=j.exam)
  then raise exception 'Bank changed';end if;
  ids:=array_append(ids,j.exam);
 end loop;
 if cardinality(ids)<>expected then raise exception 'Receipt mismatch';end if;
 select jsonb_agg(to_jsonb(p)) into result from public.publish_learning_pairs('exam',ids) p;
 if jsonb_array_length(result) is distinct from expected or exists(select from jsonb_array_elements(result) item where item->>'published' is distinct from 'true')
 then raise exception 'Pair release rejected';end if;
 if (select count(*) from public.cbt_jobs b join public.practice_exams e on e.id=b.exam join public.student_resources r on r.id=b.resource
 where b.exam=any(ids) and e.published and r.is_published)<>expected then raise exception 'Publication readback failed';end if;
 update public.cbt_jobs set status='approved',issue='Awaiting live link verification' where exam=any(ids);
 return result;
end $$;
revoke all on function public.cbt_release(date,text,jsonb) from public,anon,authenticated;
grant execute on function public.cbt_release(date,text,jsonb) to service_role;
commit;
