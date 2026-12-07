-- Draft. Confirm no duplicate outstanding payment attempts before applying.
-- The index also covers attempts started by the existing website so only one
-- active payment link can be persisted and offered per personal booking slot.
begin;
create unique index if not exists unibix_booking_one_active_attempt
  on public.booking_payments(agreement_code_id)
  where agreement_code_id is not null and status in ('pending','awaiting_receipt');

create or replace function public.unibix_reserve_accommodation_payment(
  p_owner uuid, p_agreement uuid, p_amount integer, p_rent integer,
  p_platform integer, p_vat integer, p_processing integer, p_lister_commission integer,
  p_lister_payout integer, p_provider text, p_bank uuid, p_reference text,
  p_pricing jsonb, p_basis jsonb, p_email text, p_name text
) returns jsonb language plpgsql security invoker set search_path=public,pg_temp as $$
declare
  a public.agreement_codes%rowtype;
  g public.booking_groups%rowtype;
  result_id uuid;
begin
  select * into a from public.agreement_codes
    where id=p_agreement and auth_user_id=p_owner for update;
  if not found then return jsonb_build_object('state','not_found'); end if;
  if a.payment_status is distinct from 'unpaid' or a.status is distinct from 'active' or a.is_verified is distinct from true then
    return jsonb_build_object('state','not_payable');
  end if;
  if a.group_id is not null then
    select * into g from public.booking_groups where id=a.group_id for share;
    if not found or g.accommodation_id is distinct from a.accommodation_id
       or coalesce(g.status,'') not in ('forming','complete') or g.expires_at is null or g.expires_at<=now() then
      return jsonb_build_object('state','not_payable');
    end if;
  end if;
  if p_basis is distinct from jsonb_build_object(
    'accommodation',a.accommodation_id,'group',a.group_id,'share',a.share_amount,
    'agreed',a.agreed_price,'negotiated',a.negotiated_price,'slot',a.slot_number,
    'groupTotal',g.total_price,'occupants',g.max_occupants
  ) then return jsonb_build_object('state','repriced'); end if;
  if p_amount is null or p_rent is null or p_platform is null or p_vat is null or p_processing is null
     or p_lister_commission is null or p_lister_payout is null or p_rent<=0 or p_amount<=0
     or least(p_platform,p_vat,p_processing,p_lister_commission,p_lister_payout)<0
     or p_amount::bigint <> p_rent::bigint+p_platform::bigint+p_vat::bigint+p_processing::bigint
     or p_rent::bigint <> p_lister_commission::bigint+p_lister_payout::bigint
     or p_provider is null or p_provider not in ('korapay','bank_transfer') or p_email is null
     or p_pricing is null or p_pricing->>'currency' is distinct from 'NGN'
     or (p_provider='korapay' and (p_bank is not null or p_reference is null
        or p_reference !~ '^TBX-KORA-[0-9a-f-]{36}$'))
     or (p_provider='bank_transfer' and (p_reference is not null or p_bank is null
        or not exists(select 1 from public.payment_bank_accounts where id=p_bank and is_active=true))) then
    return jsonb_build_object('state','not_payable');
  end if;
  if exists(select 1 from public.booking_payments where agreement_code_id=a.id and
    status in ('pending','awaiting_receipt','paid','success','successful','completed','released')) then
    return jsonb_build_object('state','existing');
  end if;
  insert into public.booking_payments(
    agreement_code_id,group_id,person_code,amount,rent_amount,platform_fee,vat_amount,
    processing_fee,lister_commission,lister_payout,currency,payment_method,provider,
    paystack_reference,payer_email,payer_name,bank_account_id,status,receipt_status,
    pricing_snapshot,metadata
  ) values (
    a.id,a.group_id,a.code,p_amount,p_rent,p_platform,p_vat,p_processing,
    p_lister_commission,p_lister_payout,'NGN',p_provider,p_provider,p_reference,p_email,p_name,p_bank,
    case when p_provider='bank_transfer' then 'awaiting_receipt' else 'pending' end,
    case when p_provider='bank_transfer' then 'pending' else 'not_required' end,
    p_pricing,jsonb_build_object('source','unibix','bank_account_id',p_bank,'pricing_snapshot',p_pricing)
  )
  on conflict (agreement_code_id)
    where agreement_code_id is not null and status in ('pending','awaiting_receipt')
    do nothing returning id into result_id;
  if result_id is null then return jsonb_build_object('state','existing'); end if;
  return jsonb_build_object('state','reserved','id',result_id);
end;
$$;
revoke all on function public.unibix_reserve_accommodation_payment(
  uuid,uuid,integer,integer,integer,integer,integer,integer,integer,text,uuid,text,jsonb,jsonb,text,text
) from public,anon,authenticated;
grant execute on function public.unibix_reserve_accommodation_payment(
  uuid,uuid,integer,integer,integer,integer,integer,integer,integer,text,uuid,text,jsonb,jsonb,text,text
) to service_role;

-- The route verifies both the signed callback data and the provider charge query.
-- Settlement and its idempotency record commit together; a failed attempt can retry.
create or replace function public.unibix_reconcile_korapay_booking(
  p_payment uuid,p_reference text,p_amount integer,p_currency text
) returns text language plpgsql security invoker set search_path=public,pg_temp as $$
declare
  p public.booking_payments%rowtype;
  a public.agreement_codes%rowtype;
  at_time timestamptz := now();
begin
  if p_reference is null or p_reference !~ '^TBX-KORA-[0-9a-f-]{36}$' or
     p_currency is distinct from 'NGN' or p_amount is null or p_amount<=0 then return 'mismatch'; end if;
  select * into p from public.booking_payments where id=p_payment and paystack_reference=p_reference and provider='korapay';
  if not found or p.agreement_code_id is null then return 'unknown'; end if;

  -- Same order as reservation: lock agreement before altering its payment.
  select * into a from public.agreement_codes where id=p.agreement_code_id for update;
  if not found then return 'unknown'; end if;
  select * into p from public.booking_payments where id=p_payment and paystack_reference=p_reference
    and provider='korapay' and agreement_code_id=a.id for update;
  if not found then return 'unknown'; end if;
  if p.amount is distinct from p_amount or p.currency is distinct from p_currency then return 'mismatch'; end if;
  if p.status in ('paid','released') and a.payment_status='paid' and p.paid_at is not null then return 'already'; end if;
  if p.status is null or p.status not in ('pending','paid') or a.status is distinct from 'active'
     or a.payment_status is distinct from 'unpaid' then return 'conflict'; end if;
  if exists(select 1 from public.booking_payments x
    where x.agreement_code_id=a.id and x.id<>p.id
      and x.status in ('paid','success','successful','completed','released')) then return 'conflict'; end if;

  update public.booking_payments set status='paid',paid_at=coalesce(paid_at,at_time) where id=p.id;
  update public.agreement_codes set payment_status='paid',paid_at=coalesce(p.paid_at,at_time),total_paid=p_amount where id=a.id;
  insert into public.payment_webhook_events(provider,event_id,reference,payload,processed_at)
    values('korapay','charge.success:'||p_reference,p_reference,
      jsonb_build_object('event','charge.success','data',jsonb_build_object(
        'reference',p_reference,'amount',p_amount,'currency',p_currency,'status','success')),at_time)
    on conflict(provider,event_id) do nothing;
  return 'paid';
end;
$$;
revoke all on function public.unibix_reconcile_korapay_booking(uuid,text,integer,text) from public,anon,authenticated;
grant execute on function public.unibix_reconcile_korapay_booking(uuid,text,integer,text) to service_role;
commit;
