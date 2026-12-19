begin;

-- Keep one small counter row per verified account; never store chat text.
create table if not exists public.unibix_ai_usage (
  owner_uid uuid primary key references auth.users(id) on delete cascade,
  bucket_minute timestamptz not null,
  minute_count smallint not null check (minute_count between 1 and 5),
  bucket_day date not null,
  day_count smallint not null check (day_count between 1 and 40)
);
alter table public.unibix_ai_usage enable row level security;
revoke all on table public.unibix_ai_usage from public, anon, authenticated;
grant select, insert, update on table public.unibix_ai_usage to service_role;

-- Serialize by owner across deployments and compare BOTH counters atomically.
-- The timestamp is sampled after acquiring the lock across minute boundaries.
create or replace function public.unibix_ai_take(p_owner uuid) returns boolean
language plpgsql security invoker set search_path = ''
as $$
declare
  current_at timestamptz;
  current_minute timestamptz;
  current_day date;
  accepted boolean;
begin
  if p_owner is null then return false; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_owner::text, 304112));
  current_at := pg_catalog.clock_timestamp();
  current_minute := pg_catalog.date_trunc('minute', current_at, 'UTC');
  current_day := (current_at at time zone 'UTC')::date;

  insert into public.unibix_ai_usage as u (owner_uid, bucket_minute, minute_count, bucket_day, day_count)
  values (p_owner, current_minute, 1, current_day, 1)
  on conflict (owner_uid) do update
  set bucket_minute = excluded.bucket_minute,
      minute_count = case when u.bucket_minute = excluded.bucket_minute then u.minute_count + 1 else 1 end,
      bucket_day = excluded.bucket_day,
      day_count = case when u.bucket_day = excluded.bucket_day then u.day_count + 1 else 1 end
  where (u.bucket_minute <> excluded.bucket_minute or u.minute_count < 5)
    and (u.bucket_day <> excluded.bucket_day or u.day_count < 40)
  returning true into accepted;
  return coalesce(accepted, false);
end;
$$;
revoke all on function public.unibix_ai_take(uuid) from public, anon, authenticated;
grant execute on function public.unibix_ai_take(uuid) to service_role;
commit;

