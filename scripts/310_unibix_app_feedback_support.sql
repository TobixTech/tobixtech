-- Draft only: private verified UniBix app reviews and support inbox.
-- No backfill, email, push, student-feedback publication, or other outbound action.
begin;
create table if not exists public.unibix_app_support (
  id uuid primary key default gen_random_uuid(),
  owner_uid uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('review','ticket')),
  category text,
  rating smallint,
  subject text,
  message text not null,
  student_reply text,
  status text not null default 'received' check (status in ('received','in_review','resolved')),
  revision integer not null default 1 check (revision between 1 and 1000000),
  resolved_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (student_reply is null or char_length(btrim(student_reply)) between 1 and 1200),
  check (
    (kind='review' and category is null and subject is null and rating is not null and rating between 1 and 5
      and char_length(message) <= 1000 and student_reply is null)
    or
    (kind='ticket' and rating is null and category is not null and category in ('account','cbt','accommodation','technical','other')
      and subject is not null and char_length(btrim(subject)) between 3 and 90 and char_length(btrim(message)) between 12 and 1600)
  )
);
create index if not exists unibix_app_support_owner_created_idx on public.unibix_app_support(owner_uid,created_at desc,id desc);
create index if not exists unibix_app_support_status_created_idx on public.unibix_app_support(status,created_at desc,id desc);
alter table public.unibix_app_support enable row level security;
revoke all on table public.unibix_app_support from public, anon, authenticated;
grant select,insert,update,delete on table public.unibix_app_support to service_role;

-- Lock per owner + kind to make rate limits and duplicate retries atomic across instances.
create or replace function public.unibix_app_support_submit(
  p_owner uuid, p_kind text, p_category text, p_rating smallint, p_subject text, p_message text
) returns jsonb language plpgsql security invoker set search_path = pg_catalog, public as $$
declare
  v_message text := btrim(coalesce(p_message,''));
  v_subject text := nullif(btrim(coalesce(p_subject,'')),'');
  v_row public.unibix_app_support%rowtype;
begin
  if p_owner is null or p_kind is null or p_kind not in ('review','ticket')
     or (p_kind='review' and (p_rating is null or p_rating not between 1 and 5 or p_category is not null
          or v_subject is not null or char_length(v_message)>1000))
     or (p_kind='ticket' and (p_rating is not null or p_category is null
          or p_category not in ('account','cbt','accommodation','technical','other')
          or v_subject is null or char_length(v_subject) not between 3 and 90
          or char_length(v_message) not between 12 and 1600)) then
    return jsonb_build_object('result','invalid');
  end if;
  perform pg_advisory_xact_lock(hashtextextended('unibix-app-support:' || p_kind || ':' || p_owner::text,0));
  select * into v_row from public.unibix_app_support
    where owner_uid=p_owner and kind=p_kind
      and category is not distinct from p_category and rating is not distinct from p_rating
      and subject is not distinct from v_subject and message=v_message
      and created_at > now()-interval '10 minutes'
    order by created_at desc limit 1;
  if found then return jsonb_build_object('result','existing','id',v_row.id); end if;
  if (p_kind='review' and (select count(*) from public.unibix_app_support where owner_uid=p_owner and kind='review'
      and created_at > now()-interval '1 day')>=2)
    or (p_kind='ticket' and (select count(*) from public.unibix_app_support where owner_uid=p_owner and kind='ticket'
      and created_at > now()-interval '1 hour')>=4)
    or (p_kind='ticket' and (select count(*) from public.unibix_app_support where owner_uid=p_owner and kind='ticket'
      and created_at > now()-interval '1 day')>=10) then
    return jsonb_build_object('result','limited');
  end if;
  insert into public.unibix_app_support(owner_uid,kind,category,rating,subject,message)
    values(p_owner,p_kind,p_category,p_rating,v_subject,v_message) returning * into v_row;
  return jsonb_build_object('result','recorded','id',v_row.id);
end;
$$;
revoke all on function public.unibix_app_support_submit(uuid,text,text,smallint,text,text) from public, anon, authenticated;
grant execute on function public.unibix_app_support_submit(uuid,text,text,smallint,text,text) to service_role;
commit;
