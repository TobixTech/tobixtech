-- Staff-confirmed UniBix bank transfers settle the payment, agreement and room together.
create function public.unibix_reconcile_solo_bank_payment(p_payment uuid, p_staff uuid, p_note text)
returns text language plpgsql security invoker set search_path = '' as $$
declare
  payment public.booking_payments%rowtype;
  agreement public.agreement_codes%rowtype;
  booking public.booking_groups%rowtype;
  remaining integer;
  inspection boolean;
  hours integer;
  settled_at timestamptz := statement_timestamp();
begin
  if p_payment is null or p_staff is null then return 'invalid'; end if;
  select * into payment from public.booking_payments where id=p_payment
    and provider='bank_transfer' and payment_method='bank_transfer' and metadata->>'source'='unibix';
  if not found then return 'not-found'; end if;

  select * into agreement from public.agreement_codes where id=payment.agreement_code_id for update;
  if not found or agreement.auth_user_id is null or not exists (
    select 1 from public.unibix_owned_booking_requests r where r.state='issued'
      and r.agreement_id=agreement.id and r.owner_uid=agreement.auth_user_id
      and r.listing_id=agreement.accommodation_id
  ) then return 'not-found'; end if;
  select * into payment from public.booking_payments where id=p_payment and agreement_code_id=agreement.id
    and provider='bank_transfer' and payment_method='bank_transfer' and metadata->>'source'='unibix' for update;
  if not found or payment.group_id is distinct from agreement.group_id or payment.person_code is distinct from agreement.code then
    return 'not-found';
  end if;
  if payment.status='success' and payment.receipt_status='approved' and payment.verified_at is not null
    and agreement.payment_status='paid' and agreement.total_paid=payment.amount then return 'already'; end if;
  if payment.status is distinct from 'awaiting_receipt' or payment.receipt_status is distinct from 'pending'
    or nullif(btrim(payment.receipt_url),'') is null or payment.currency is distinct from 'NGN'
    or coalesce(payment.amount,0)<=0 or agreement.status is distinct from 'active'
    or agreement.payment_status is distinct from 'unpaid' or agreement.is_verified is distinct from true
    or exists (select 1 from public.booking_payments p where p.agreement_code_id=agreement.id
      and p.id<>payment.id and p.status in ('paid','success','successful','completed','released')) then
    return 'conflict';
  end if;

  select * into booking from public.booking_groups where id=agreement.group_id for update;
  if not found or booking.status is distinct from 'complete' or booking.max_occupants is distinct from 1
    or booking.accommodation_id is distinct from agreement.accommodation_id then return 'conflict'; end if;
  select rooms_available into remaining from public.accommodations where id=booking.accommodation_id for update;
  if not found or coalesce(remaining,0)<1 then return 'no-room'; end if;
  select coalesce((select value='true' from public.site_settings where key='inspection_enabled' limit 1),true),
    coalesce(booking.inspection_hours,(select case when value ~ '^[0-9]{1,4}$' then value::integer end
      from public.site_settings where key='inspection_hours_default' limit 1),72)
    into inspection,hours;

  update public.booking_payments set status='success',receipt_status='approved',receipt_note=left(coalesce(p_note,''),1000),
    verified_at=settled_at,verified_by=p_staff,paid_at=settled_at where id=payment.id;
  update public.agreement_codes set payment_status='paid',total_paid=payment.amount,paid_at=settled_at where id=agreement.id;
  update public.booking_groups set status='paid',updated_at=settled_at,
    inspection_status=case when inspection then 'pending' else 'auto_released' end,
    inspection_deadline=case when inspection then settled_at+make_interval(hours=>least(720,greatest(1,hours))) end,
    funds_released_at=case when not inspection then settled_at end where id=booking.id;
  update public.accommodations set rooms_available=remaining-1,
    is_available=case when remaining=1 then false else is_available end where id=booking.accommodation_id;
  delete from public.booking_room_paid_transitions where group_id=booking.id;
  return 'paid';
end;
$$;
revoke all on function public.unibix_reconcile_solo_bank_payment(uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.unibix_reconcile_solo_bank_payment(uuid,uuid,text) to service_role;
grant delete on public.booking_room_paid_transitions to service_role;
