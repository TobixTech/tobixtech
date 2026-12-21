-- Operational totals, with no customer identifiers. Rolling checkout cohort.
create function public.plus_operations() returns jsonb language sql stable security invoker set search_path='' as $$
with cohort as (
 select count(*) as opened,count(*) filter(where status='paid') as settled,
 count(*) filter(where status='refunded') as refunded,
 count(*) filter(where status='pending' and created_at<now()-interval '30 minutes') as overdue,
 coalesce(sum(amount) filter(where status='paid'),0) as collected
 from public.plus_ledger where kind in ('standard','founding') and created_at>=now()-interval '30 days'
), passes as (
 select count(distinct owner_id) filter(where kind in ('standard','founding')) as paying,
 count(distinct owner_id) filter(where kind='sponsored') as sponsored,
 count(distinct owner_id) filter(where kind='grant') as grants
 from public.plus_ledger where status='paid' and starts<=now() and expires>now()
), queue as (
 select count(*) filter(where status='checking') as checking,
 count(*) filter(where status='inspection') as inspections,
 count(*) filter(where status='approved') as awaiting_hold,
 count(*) filter(where status='held' and hold_until<=now()) as expired
 from public.plus_visits
)
select to_jsonb(cohort)||to_jsonb(passes)||to_jsonb(queue)||jsonb_build_object(
 'requests',(select count(*) from public.unibix_owned_booking_requests where state='pending'),
 'expiring',(select count(*) from (select owner_id from public.plus_ledger where status='paid' group by owner_id having max(expires)>now() and max(expires)<=now()+interval '7 days') x))
from cohort,passes,queue
$$;
revoke all on function public.plus_operations() from public,anon,authenticated;
grant execute on function public.plus_operations() to service_role;
