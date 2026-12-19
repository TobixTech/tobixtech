-- Finalize verified shared Kora bookings using the same inventory lock as admission.
-- Existing non-verified/legacy groups remain on their existing settlement path.
create or replace function public.settle_verified_shared_room_capacity()
returns trigger language plpgsql security definer set search_path='' as $settle$
declare
  issued public.verified_shared_booking_issuances%rowtype;
  g public.booking_groups%rowtype;
  remaining integer;
  inspection_enabled boolean;
  default_hours integer;
  hours integer;
begin
  if new.payment_status is distinct from 'paid' or old.payment_status is not distinct from 'paid' then return new; end if;
  select * into issued from public.verified_shared_booking_issuances x
    where x.group_id=new.group_id and new.id in (x.requester_agreement,x.recipient_agreement);
  if not found then return new; end if;

  -- The existing trusted Kora reconcile function updates booking_payments first.
  -- Do not allow the old admin/manual endpoint or a browser to mark a slot paid
  -- before an exact recognised provider payment has been recorded.
  if new.total_paid is null or new.total_paid<1 or not exists (
    select 1 from public.booking_payments p
      where p.agreement_code_id=new.id and p.group_id=issued.group_id
        and p.provider='korapay' and p.status='paid' and p.paid_at is not null
        and p.currency='NGN' and p.amount=new.total_paid
  ) then
    raise exception using errcode='23514',message='A verified shared slot requires a reconciled provider payment';
  end if;

  select * into g from public.booking_groups k where k.id=issued.group_id for update;
  if not found or g.status='paid' or g.status<>'complete' then return new; end if;
  if 2 <> (select count(*) from public.agreement_codes a where a.group_id=g.id
      and a.id in (issued.requester_agreement,issued.recipient_agreement)
      and a.auth_user_id is not null and a.is_verified and a.payment_status='paid') then return new; end if;

  select l.rooms_available into remaining from public.accommodations l
    where l.id=issued.accommodation_id for update;
  -- Keep the captured payment and the held booking for staff reconciliation if
  -- an external inventory change leaves no room; never allocate negative stock.
  if not found or coalesce(remaining,0)<1 then return new; end if;
  select coalesce((select s.value='true' from public.site_settings s where s.key='inspection_enabled' limit 1),true)
    into inspection_enabled;
  select coalesce((select case when s.value ~ '^[0-9]{1,4}$'
    then least(720,greatest(1,s.value::integer)) else 72 end
    from public.site_settings s where s.key='inspection_hours_default' limit 1),72) into default_hours;
  hours:=least(720,greatest(1,coalesce(g.inspection_hours,default_hours)));

  update public.booking_groups set status='paid',updated_at=statement_timestamp(),
    inspection_status=case when inspection_enabled then 'pending' else 'auto_released' end,
    inspection_deadline=case when inspection_enabled then statement_timestamp()+make_interval(hours=>hours) end,
    funds_released_at=case when not inspection_enabled then statement_timestamp() end
    where id=g.id and status='complete';
  if not found then return new; end if;
  update public.accommodations set rooms_available=remaining-1,
    is_available=case when remaining<=1 then false else is_available end
    where id=issued.accommodation_id;
  delete from public.booking_room_paid_transitions where group_id=g.id;
  return new;
end;
$settle$;
revoke all on function public.settle_verified_shared_room_capacity() from public,anon,authenticated,service_role;
create trigger settle_verified_shared_room_after_provider_payment
after update of payment_status on public.agreement_codes
for each row execute function public.settle_verified_shared_room_capacity();
