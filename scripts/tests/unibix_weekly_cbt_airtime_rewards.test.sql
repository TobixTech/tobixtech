-- Run in an isolated database with the weekly CBT, Drops and airtime migrations.
do $$
declare
  organizer uuid := gen_random_uuid();
  winner_a uuid := gen_random_uuid();
  winner_b uuid := gen_random_uuid();
  runner_up uuid := gen_random_uuid();
  round uuid := gen_random_uuid();
  gift uuid := gen_random_uuid();
  cash_gift uuid := gen_random_uuid();
  result jsonb;
begin
  insert into auth.users(id,email,email_confirmed_at,raw_app_meta_data)
  values (organizer,'reward-admin@example.test',now(),'{"role":"admin"}'),
         (winner_a,'reward-winner-a@example.test',now(),'{}'),
         (winner_b,'reward-winner-b@example.test',now(),'{}'),
         (runner_up,'reward-runner-up@example.test',now(),'{}');

  update public.drops_settings set enabled=true where id=1;
  insert into public.drops_gifts(id,title,kind,quantity) values
    (gift,'Test airtime Drop','airtime',2),(cash_gift,'Test cash Drop','cash',2);
  insert into public.unibix_cbt_rounds(id,slug,title,state,opens_at,closes_at,duration_seconds)
  values (round,'test-airtime','Test airtime','closed',now()-interval '3 hours',now()-interval '1 hour',900);
  insert into public.unibix_cbt_round_attempts(round_id,user_id,started_at,deadline,submitted_at,score)
  select round,id,now()-interval '2 hours',now()-interval '100 minutes',now()-interval '110 minutes',score
  from (values(winner_a,14),(winner_b,14),(runner_up,13)) t(id,score);
  begin
    perform public.unibix_cbt_assign_airtime(organizer,round,gift,2);
    raise exception 'Hidden standings should reject assignment';
  exception when raise_exception then
    if sqlerrm <> 'WEEKLY_REWARD_STANDINGS_HIDDEN' then raise; end if;
  end;

  insert into public.unibix_cbt_leaderboard_releases(round_id) values(round);
  begin
    perform public.unibix_cbt_assign_airtime(organizer,round,cash_gift,2);
    raise exception 'Cash gifts should be rejected';
  exception when raise_exception then
    if sqlerrm <> 'WEEKLY_REWARD_AIRTIME_REQUIRED' then raise; end if;
  end;
  begin
    perform public.unibix_cbt_assign_airtime(organizer,round,gift,1);
    raise exception 'A tie over the budget should be rejected';
  exception when raise_exception then
    if sqlerrm <> 'WEEKLY_REWARD_TIE_OVER_LIMIT' then raise; end if;
  end;
  if exists(select 1 from public.drops_awards where gift_id=gift) then raise exception 'Partial awards'; end if;

  result:=public.unibix_cbt_assign_airtime(organizer,round,gift,2);
  if result <> '{"count":2,"alreadyAssigned":false}'::jsonb then raise exception 'Wrong award receipt: %',result; end if;
  result:=public.unibix_cbt_assign_airtime(organizer,round,gift,2);
  if result <> '{"count":2,"alreadyAssigned":true}'::jsonb then raise exception 'Retry was not idempotent: %',result; end if;
  if (select count(*) from public.drops_awards where gift_id=gift and user_id in (winner_a,winner_b))<>2
    or exists(select 1 from public.drops_awards where gift_id=gift and user_id=runner_up)
    or (select awarded_count from public.drops_gifts where id=gift)<>2 then raise exception 'Incorrect winners or gift stock'; end if;
end
$$;
