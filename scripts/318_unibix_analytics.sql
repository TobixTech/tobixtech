-- First-party aggregate counters only. No IPs, user IDs, or device identifiers.
create table public.unibix_analytics_daily (
  day date not null,
  metric text not null check (metric in ('page_view', 'apk_start', 'update_check', 'cbt_start', 'cbt_submit', 'guide_open')),
  build integer not null default 0 check (build >= 0),
  total bigint not null check (total > 0),
  primary key (day, metric, build),
  check ((metric = 'apk_start' and build > 0) or (metric <> 'apk_start' and build = 0))
);
alter table public.unibix_analytics_daily enable row level security;
revoke all on table public.unibix_analytics_daily from public, anon, authenticated, service_role;
grant select, insert, update on table public.unibix_analytics_daily to service_role;

create function public.unibix_count_metric(p_metric text, p_build integer default 0)
returns void language sql security invoker set search_path = ''
as $$
  insert into public.unibix_analytics_daily as a(day, metric, build, total)
  values ((statement_timestamp() at time zone 'Africa/Lagos')::date, p_metric, p_build, 1)
  on conflict (day, metric, build) do update set total = a.total + 1;
$$;
revoke all on function public.unibix_count_metric(text, integer) from public, anon, authenticated, service_role;
grant execute on function public.unibix_count_metric(text, integer) to service_role;
