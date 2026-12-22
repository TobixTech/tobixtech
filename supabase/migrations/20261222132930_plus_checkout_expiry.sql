-- Expire abandoned, provider-verified unpaid checkouts without losing late settlement.
begin;
alter table public.plus_ledger
  drop constraint plus_ledger_status_check,
  add constraint plus_ledger_status_check check(status in ('pending','paid','refunded','failed','cancelled')),
  add column cancelled_at timestamptz,
  add column expiry_next_check_at timestamptz,
  add column expiry_lease uuid;

-- Only original payment attempts enter this queue. Keep history and transaction references.
create index plus_expiry_due on public.plus_ledger
  ((coalesce(expiry_next_check_at,created_at)),created_at)
  where status='pending' and kind in ('standard','founding') and paid_at is null and transaction_id is null;

create function public.plus_claim_checkout_expiry(p_limit integer default 4)
returns table(ref text,amount integer,has_checkout boolean,lease uuid)
language plpgsql security invoker set search_path='' as $$
begin
  return query
  with due as (
    select l.ref from public.plus_ledger l
      where l.kind in ('standard','founding') and l.status='pending'
        and l.created_at<=clock_timestamp()-interval '12 hours'
        and l.paid_at is null and l.transaction_id is null
        and coalesce(l.expiry_next_check_at,l.created_at)<=clock_timestamp()
      order by coalesce(l.expiry_next_check_at,l.created_at),l.created_at
      limit greatest(1,least(coalesce(p_limit,4),4))
      for update skip locked
  )
  update public.plus_ledger l
    set expiry_next_check_at=clock_timestamp()+interval '30 minutes', expiry_lease=gen_random_uuid()
    from due where l.ref=due.ref
    returning l.ref,l.amount,l.url is not null,l.expiry_lease;
end $$;

-- Server-only: invoke immediately after Kora confirms the exact charge is unpaid.
-- If settlement won the race, this update does nothing. A late success can still settle.
create function public.plus_cancel_unpaid_checkout(p_ref text,p_lease uuid,p_amount integer,p_missing boolean default false)
returns boolean language plpgsql security invoker set search_path='' as $$
begin
  update public.plus_ledger l set status='cancelled',cancelled_at=clock_timestamp(),expiry_lease=null,expiry_next_check_at=null
    where l.ref=p_ref and l.expiry_lease=p_lease and l.expiry_next_check_at>clock_timestamp()
      and l.amount=p_amount and l.kind in ('standard','founding') and l.status='pending'
      and l.created_at<=clock_timestamp()-interval '12 hours'
      and l.paid_at is null and l.transaction_id is null
      and (not p_missing or l.url is null);
  return found;
end $$;

-- Same function signature, lock, and paid-row idempotency as the previous release.
-- Cancellation is local and informational, not a refusal of valid late funds.
create or replace function public.plus_settle(p_ref text,p_amount bigint,p_tx text,p_fee int)
returns boolean language plpgsql security invoker set search_path='' as $$
declare item public.plus_ledger; base timestamptz; begin
 select * into strict item from public.plus_ledger where ref=p_ref for update;
 if p_amount is null or p_amount<>item.amount::bigint*100 or p_tx is null
   or item.kind not in ('standard','founding') or p_fee is null or p_fee<0 or p_fee>p_amount then return false; end if;
 if item.status='paid' then return item.transaction_id=p_tx; end if;
 if item.status not in ('pending','cancelled') or item.paid_at is not null or item.transaction_id is not null then return false; end if;
 if item.status='cancelled' and item.cancelled_at is null then return false; end if;
 perform pg_advisory_xact_lock(hashtextextended(item.owner_id::text,31));
 select greatest(now(),max(expires)) into base from public.plus_ledger where owner_id=item.owner_id and status='paid';
 update public.plus_ledger set transaction_id=p_tx,status='paid',paid_at=now(),starts=base,
   expires=base+make_interval(months=>item.months),fee=p_fee,expiry_lease=null,expiry_next_check_at=null where ref=p_ref;
 return true;
end $$;

revoke all on function public.plus_claim_checkout_expiry(integer),public.plus_cancel_unpaid_checkout(text,uuid,integer,boolean),public.plus_settle(text,bigint,text,integer) from public,anon,authenticated;
grant execute on function public.plus_claim_checkout_expiry(integer),public.plus_cancel_unpaid_checkout(text,uuid,integer,boolean),public.plus_settle(text,bigint,text,integer) to service_role;
commit;
