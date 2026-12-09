-- Companion to unibix_weekly_cbt_pilot.sql. Keeps the existing score record private.
create table public.unibix_cbt_leaderboard_releases (
  round_id uuid primary key references public.unibix_cbt_rounds(id),
  released_at timestamptz not null default now()
);
alter table public.unibix_cbt_leaderboard_releases enable row level security;
revoke all on public.unibix_cbt_leaderboard_releases from public, anon, authenticated;
grant select, insert, delete on public.unibix_cbt_leaderboard_releases to service_role;

create function public.unibix_cbt_leaderboard(p_round uuid) returns jsonb
language sql stable security invoker set search_path = '' as $$
  select case when exists (
    select 1 from public.unibix_cbt_rounds r
    join public.unibix_cbt_leaderboard_releases l on l.round_id = r.id
    where r.id = p_round and r.state = 'closed' and r.closes_at <= now() and l.released_at <= now()
  ) then coalesce((
    with ranked as (
      select dense_rank() over(order by a.score desc) as placement, a.score,
        ('Student ' || substr(replace(a.id::text, '-', ''),1,10)) as label
      from public.unibix_cbt_round_attempts a where a.round_id = p_round and a.submitted_at is not null
    )
    select jsonb_agg(jsonb_build_object('place',placement,'score',score,'label',label) order by placement,label)
    from (select * from ranked where placement <= 10 order by placement,label limit 100) top_scores
  ), '[]'::jsonb) else null end;
$$;
revoke all on function public.unibix_cbt_leaderboard(uuid) from public, anon, authenticated;
grant execute on function public.unibix_cbt_leaderboard(uuid) to service_role;
