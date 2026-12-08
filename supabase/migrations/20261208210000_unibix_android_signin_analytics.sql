-- Counts distinct verified Android sign-ins without storing emails, raw IDs, sessions or devices.
begin;
create table public.unibix_android_signin_accounts(
  account_key bytea primary key check (octet_length(account_key)=32),
  last_day date not null
);
create index unibix_android_signin_accounts_last_day on public.unibix_android_signin_accounts(last_day);
alter table public.unibix_android_signin_accounts enable row level security;
revoke all on public.unibix_android_signin_accounts from public, anon, authenticated, service_role;

create function public.unibix_record_android_signin(p_uid uuid,p_session uuid)
returns boolean language plpgsql security definer set search_path='' as $$
declare
 d date;
begin
  select (s.created_at at time zone 'Africa/Lagos')::date into d
  from auth.sessions s
  join auth.users u on u.id=s.user_id
  where s.id=p_session and s.user_id=p_uid
    and u.email_confirmed_at is not null and not coalesce(u.is_anonymous,false)
    and (u.banned_until is null or u.banned_until<=statement_timestamp())
    and s.created_at between statement_timestamp()-interval '20 minutes' and statement_timestamp();
  if not found then return false; end if;
  insert into public.unibix_android_signin_accounts as a(account_key,last_day)
  values(sha256(convert_to(p_uid::text,'UTF8')),d)
  on conflict(account_key) do update set last_day=greatest(a.last_day,excluded.last_day)
    where a.last_day<excluded.last_day;
  return true;
end;
$$;
revoke all on function public.unibix_record_android_signin(uuid,uuid) from public, anon, authenticated, service_role;
grant execute on function public.unibix_record_android_signin(uuid,uuid) to service_role;

create function public.unibix_android_signin_count()
returns bigint language sql security definer set search_path='' as $$
  select count(*) from public.unibix_android_signin_accounts
   where last_day between (statement_timestamp() at time zone 'Africa/Lagos')::date-29
                      and (statement_timestamp() at time zone 'Africa/Lagos')::date;
$$;
revoke all on function public.unibix_android_signin_count() from public, anon, authenticated, service_role;
grant execute on function public.unibix_android_signin_count() to service_role;

-- Schedule this separately on the database if enabled. It never touches Auth or app account data.
create function public.unibix_android_signin_prune()
returns void language sql security invoker set search_path='' as $$
  delete from public.unibix_android_signin_accounts
  where last_day<(statement_timestamp() at time zone 'Africa/Lagos')::date-29;
$$;
revoke all on function public.unibix_android_signin_prune() from public, anon, authenticated, service_role;
commit;
