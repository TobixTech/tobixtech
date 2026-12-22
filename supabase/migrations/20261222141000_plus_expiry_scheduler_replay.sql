-- Dedicated replay protection: no existing AI scheduler records or secrets are changed.
create table if not exists public.plus_expiry_runs (
 nonce uuid primary key,
 expires_at timestamptz not null
);
alter table public.plus_expiry_runs enable row level security;
revoke all on public.plus_expiry_runs from public, anon, authenticated, service_role;
create index if not exists plus_expiry_runs_expires_idx on public.plus_expiry_runs(expires_at);

create or replace function public.plus_consume_expiry_run(p_nonce uuid)
returns boolean language plpgsql security definer set search_path='' as $$
declare accepted uuid;
begin
 if p_nonce is null then return false; end if;
 delete from public.plus_expiry_runs where expires_at<clock_timestamp();
 insert into public.plus_expiry_runs(nonce,expires_at)
 values(p_nonce,clock_timestamp()+interval '3 minutes')
 on conflict(nonce) do nothing returning nonce into accepted;
 return accepted is not null;
end;
$$;
revoke all on function public.plus_consume_expiry_run(uuid) from public, anon, authenticated;
grant execute on function public.plus_consume_expiry_run(uuid) to service_role;
