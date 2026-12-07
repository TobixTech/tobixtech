-- UniBix private incident reports. Apply only as part of an authorized release.
-- Does not migrate, expose or otherwise change historical website hostel_reports.
begin;

create table if not exists public.unibix_hostel_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_uid uuid references auth.users(id) on delete set null,
  client_id uuid not null,
  listing_id uuid references public.accommodations(id) on delete set null,
  listing_name text not null check (char_length(listing_name) between 1 and 180),
  reason text not null check (reason in ('misleading','unsafe','payment','conduct','other')),
  details text not null check (char_length(details) between 12 and 800),
  status text not null default 'new' check (status in ('new','investigating','resolved','dismissed')),
  version int not null default 1 check (version > 0),
  created_at timestamptz not null default statement_timestamp(),
  updated_at timestamptz not null default statement_timestamp(),
  unique (reporter_uid,client_id)
);
create index if not exists unibix_hostel_reports_owner_idx on public.unibix_hostel_reports(reporter_uid,created_at desc);
create index if not exists unibix_hostel_reports_queue_idx on public.unibix_hostel_reports(status,created_at desc,id desc);

create table if not exists public.unibix_hostel_report_events (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.unibix_hostel_reports(id) on delete cascade,
  actor_uid uuid references auth.users(id) on delete set null,
  prior_status text not null check (prior_status in ('new','investigating','resolved','dismissed')),
  status text not null check (status in ('investigating','resolved','dismissed')),
  created_at timestamptz not null default statement_timestamp()
);
create index if not exists unibix_hostel_report_events_report_idx on public.unibix_hostel_report_events(report_id,created_at desc);

alter table public.unibix_hostel_reports enable row level security;
alter table public.unibix_hostel_report_events enable row level security;
revoke all on public.unibix_hostel_reports,public.unibix_hostel_report_events from public,anon,authenticated;
grant select,insert,update on public.unibix_hostel_reports to service_role;
grant insert on public.unibix_hostel_report_events to service_role;

create or replace function public.unibix_hostel_report_submit(p_actor uuid,p_listing uuid,p_client uuid,p_reason text,p_details text)
returns jsonb language plpgsql security invoker set search_path=''
as $report$
declare
  found_report public.unibix_hostel_reports%rowtype;
  captured_name text;
  body text := btrim(coalesce(p_details,''));
  stamp timestamptz := statement_timestamp();
  result_id uuid;
begin
  if p_actor is null or p_listing is null or p_client is null
     or coalesce(p_reason,'') not in ('misleading','unsafe','payment','conduct','other')
     or char_length(body) not between 12 and 800
  then return '{"code":"bad"}'::jsonb; end if;

  perform pg_advisory_xact_lock(hashtextextended('unibix_hostel_report:'||p_actor::text,0));
  select * into found_report from public.unibix_hostel_reports where reporter_uid=p_actor and client_id=p_client;
  if found_report.id is not null then
    if found_report.listing_id is distinct from p_listing or found_report.reason<>p_reason or found_report.details<>body
    then return '{"code":"conflict"}'::jsonb; end if;
    return jsonb_build_object('ok',true,'ticket',found_report.id);
  end if;

  select coalesce(nullif(left(btrim(name),180),''),'Accommodation') into captured_name
    from public.accommodations where id=p_listing and is_available is true;
  if not found then return '{"code":"not_found"}'::jsonb; end if;

  select * into found_report from public.unibix_hostel_reports where reporter_uid=p_actor
    and listing_id=p_listing and reason=p_reason and created_at>stamp-interval '7 days'
    and lower(regexp_replace(details,'[[:space:]]+',' ','g'))=lower(regexp_replace(body,'[[:space:]]+',' ','g'))
    order by created_at desc limit 1;
  if found_report.id is not null then return jsonb_build_object('ok',true,'ticket',found_report.id); end if;
  if (select count(*) from public.unibix_hostel_reports where reporter_uid=p_actor and created_at>stamp-interval '1 day')>=4
    or (select count(*) from public.unibix_hostel_reports where reporter_uid=p_actor and created_at>stamp-interval '1 hour')>=2
  then return '{"code":"rate"}'::jsonb; end if;

  insert into public.unibix_hostel_reports(reporter_uid,client_id,listing_id,listing_name,reason,details)
    values(p_actor,p_client,p_listing,captured_name,p_reason,body) returning id into result_id;
  return jsonb_build_object('ok',true,'ticket',result_id);
end
$report$;

create or replace function public.unibix_hostel_report_set_status(p_staff uuid,p_report uuid,p_version int,p_status text)
returns jsonb language plpgsql security invoker set search_path=''
as $moderate$
declare current_report public.unibix_hostel_reports%rowtype;
begin
  if p_staff is null or p_report is null or coalesce(p_version,0)<1
    or coalesce(p_status,'') not in ('investigating','resolved','dismissed')
  then return '{"code":"bad"}'::jsonb; end if;
  select * into current_report from public.unibix_hostel_reports where id=p_report for update;
  if current_report.id is null then return '{"code":"not_found"}'::jsonb; end if;
  if current_report.version<>p_version then return '{"code":"conflict"}'::jsonb; end if;
  if current_report.status=p_status then return jsonb_build_object('ok',true,'version',current_report.version); end if;
  if current_report.status in ('resolved','dismissed') and p_status<>'investigating'
  then return '{"code":"conflict"}'::jsonb; end if;
  update public.unibix_hostel_reports set status=p_status,version=version+1,updated_at=statement_timestamp()
    where id=p_report;
  insert into public.unibix_hostel_report_events(report_id,actor_uid,prior_status,status)
    values(p_report,p_staff,current_report.status,p_status);
  return jsonb_build_object('ok',true,'version',current_report.version+1);
end
$moderate$;

revoke all on function public.unibix_hostel_report_submit(uuid,uuid,uuid,text,text),
  public.unibix_hostel_report_set_status(uuid,uuid,integer,text) from public,anon,authenticated;
grant execute on function public.unibix_hostel_report_submit(uuid,uuid,uuid,text,text),
  public.unibix_hostel_report_set_status(uuid,uuid,integer,text) to service_role;

commit;
