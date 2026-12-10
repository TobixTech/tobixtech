-- Apply after Drops, the weekly CBT pilot and leaderboard release schemas.
begin;

create table public.unibix_cbt_airtime_rewards (
  round_id uuid primary key references public.unibix_cbt_rounds(id),
  gift_id uuid not null references public.drops_gifts(id),
  awarded_count integer not null check (awarded_count between 1 and 30),
  awarded_at timestamptz not null default now()
);

alter table public.unibix_cbt_airtime_rewards enable row level security;
revoke all on public.unibix_cbt_airtime_rewards from public, anon, authenticated, service_role;
grant select on public.unibix_cbt_airtime_rewards to service_role;

create function drops_internal.assign_weekly_cbt_airtime(
  p_actor uuid, p_round uuid, p_gift uuid, p_winner_limit integer
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  existing public.unibix_cbt_airtime_rewards%rowtype;
  winners uuid[];
  winner uuid;
  winner_email text;
begin
  if not drops_internal.is_admin(p_actor) then raise exception 'DROP_ADMIN_REQUIRED'; end if;
  if p_winner_limit is null or p_winner_limit not between 1 and 30 then
    raise exception 'WEEKLY_REWARD_INVALID_LIMIT';
  end if;

  -- Serialize awards per round. The closed-round standings are read from scored attempts.
  perform 1 from public.unibix_cbt_rounds r
    where r.id = p_round and r.state = 'closed' and r.closes_at <= now()
    for update;
  if not found then raise exception 'WEEKLY_REWARD_ROUND_NOT_CLOSED'; end if;

  select * into existing from public.unibix_cbt_airtime_rewards r where r.round_id = p_round;
  if found then
    if existing.gift_id <> p_gift or p_gift is null then raise exception 'WEEKLY_REWARD_ALREADY_ASSIGNED'; end if;
    return jsonb_build_object('count',existing.awarded_count,'alreadyAssigned',true);
  end if;

  perform 1 from public.unibix_cbt_leaderboard_releases l
    where l.round_id = p_round and l.released_at <= now() for share;
  if not found then raise exception 'WEEKLY_REWARD_STANDINGS_HIDDEN'; end if;

  -- Use the same lock order as Drops assignment.
  perform 1 from public.drops_settings s where s.id = 1 for update;
  perform 1 from public.drops_gifts g where g.id = p_gift and g.kind = 'airtime' and g.is_active for update;
  if not found then raise exception 'WEEKLY_REWARD_AIRTIME_REQUIRED'; end if;

  select array_agg(a.user_id order by a.user_id) into winners
  from public.unibix_cbt_round_attempts a
  where a.round_id = p_round and a.submitted_at is not null
    and a.score = (select max(score) from public.unibix_cbt_round_attempts
      where round_id = p_round and submitted_at is not null);
  if winners is null then raise exception 'WEEKLY_REWARD_NO_WINNERS'; end if;
  if cardinality(winners) > p_winner_limit then raise exception 'WEEKLY_REWARD_TIE_OVER_LIMIT'; end if;

  foreach winner in array winners loop
    select u.email into winner_email from auth.users u where u.id = winner for share;
    -- Reuse Drops recipient, quantity and account checks. An assignment failure
    -- rolls back the entire batch, including any earlier grants in it.
    perform drops_internal.assign_award(p_actor,p_gift,'manual',winner_email);
  end loop;

  insert into public.unibix_cbt_airtime_rewards(round_id,gift_id,awarded_count)
    values (p_round,p_gift,cardinality(winners));
  return jsonb_build_object('count',cardinality(winners),'alreadyAssigned',false);
end;
$$;

revoke all on function drops_internal.assign_weekly_cbt_airtime(uuid,uuid,uuid,integer) from public, anon, authenticated, service_role;
grant execute on function drops_internal.assign_weekly_cbt_airtime(uuid,uuid,uuid,integer) to service_role;

create function public.unibix_cbt_assign_airtime(
  p_actor uuid, p_round uuid, p_gift uuid, p_winner_limit integer
) returns jsonb
language sql security invoker set search_path = '' as $$
  select drops_internal.assign_weekly_cbt_airtime(p_actor,p_round,p_gift,p_winner_limit)
$$;

revoke all on function public.unibix_cbt_assign_airtime(uuid,uuid,uuid,integer) from public, anon, authenticated, service_role;
grant execute on function public.unibix_cbt_assign_airtime(uuid,uuid,uuid,integer) to service_role;

commit;
