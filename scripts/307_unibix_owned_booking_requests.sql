-- Draft only. Requires approved staff-led private identity verification before enabling issuance.
begin;
create table if not exists public.unibix_owned_booking_requests (
  id uuid primary key default gen_random_uuid(),
  owner_uid uuid not null references auth.users(id) on delete restrict,
  listing_id uuid not null references public.accommodations(id) on delete restrict,
  student_name text not null check (length(student_name) between 2 and 80),
  listing_name text not null check (length(listing_name) between 1 and 160),
  accepted_rent integer not null check (accepted_rent>0),
  state text not null default 'pending' check (state in ('pending','issued','declined')),
  requested_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id) on delete restrict,
  verification_case text unique,
  agreement_id uuid unique references public.agreement_codes(id) on delete restrict,
  unique(owner_uid,listing_id),
  check ((state='pending' and reviewed_at is null and reviewed_by is null and verification_case is null and agreement_id is null)
    or (state='declined' and reviewed_at is not null and reviewed_by is not null and verification_case is null and agreement_id is null)
    or (state='issued' and reviewed_at is not null and reviewed_by is not null and verification_case is not null and agreement_id is not null))
);
alter table public.unibix_owned_booking_requests enable row level security;
revoke all on public.unibix_owned_booking_requests from public,anon,authenticated;
grant select,insert,update on public.unibix_owned_booking_requests to service_role;

create or replace function public.unibix_request_owned_booking(
  p_owner uuid,p_listing uuid,p_accepted_rent integer,p_accepted_name text,p_student_name text
) returns jsonb language plpgsql security invoker set search_path=public,pg_temp as $$
declare
  l public.accommodations%rowtype;
  r public.unibix_owned_booking_requests%rowtype;
begin
  if p_owner is null or p_listing is null or p_accepted_rent is null or p_accepted_rent<=0 or
    p_student_name is null or length(trim(p_student_name)) not between 2 and 80 then
    return jsonb_build_object('state','invalid');
  end if;
  perform pg_advisory_xact_lock(hashtextextended('unibix-booking-owner:'||p_owner::text,0));
  select * into r from public.unibix_owned_booking_requests where owner_uid=p_owner and listing_id=p_listing for update;
  if found and r.state<>'pending' then return jsonb_build_object('state',r.state,'id',r.id); end if;
  select * into l from public.accommodations where id=p_listing for share;
  if not found or l.is_available is distinct from true or coalesce(l.rooms_available,0)<1
    or coalesce(l.occupancy_mode,'both') not in ('solo','both') then
    return jsonb_build_object('state','unavailable');
  end if;
  if l.max_price is distinct from p_accepted_rent or trim(left(trim(l.name),160)) is distinct from p_accepted_name
    or p_accepted_name is null or length(p_accepted_name)<1 then return jsonb_build_object('state','repriced'); end if;
  if r.id is not null and r.accepted_rent=p_accepted_rent and r.listing_name=p_accepted_name then
    return jsonb_build_object('state','pending','id',r.id);
  end if;
  if r.id is null and (select count(*) from public.unibix_owned_booking_requests where owner_uid=p_owner and state='pending')>=6 then
    return jsonb_build_object('state','pending-limit');
  end if;
  insert into public.unibix_owned_booking_requests(owner_uid,listing_id,student_name,listing_name,accepted_rent)
    values(p_owner,p_listing,trim(p_student_name),p_accepted_name,p_accepted_rent)
    on conflict(owner_uid,listing_id) do update set listing_name=excluded.listing_name,
      accepted_rent=excluded.accepted_rent,requested_at=now()
    where unibix_owned_booking_requests.state='pending' returning * into r;
  return jsonb_build_object('state','pending','id',r.id);
end;
$$;
revoke all on function public.unibix_request_owned_booking(uuid,uuid,integer,text,text) from public,anon,authenticated;
grant execute on function public.unibix_request_owned_booking(uuid,uuid,integer,text,text) to service_role;

create or replace function public.unibix_review_owned_booking(
  p_request uuid,p_admin uuid,p_decision text,p_accept_rent integer,p_accept_name text,
  p_booking_code text,p_staff_verified boolean,p_verification_case text
) returns jsonb language plpgsql security invoker set search_path=public,pg_temp as $$
declare
  r public.unibix_owned_booking_requests%rowtype;
  l public.accommodations%rowtype;
  new_group uuid;
  new_agreement uuid;
  active_holds integer;
begin
  if p_admin is null or p_decision is null or p_decision not in ('issue','decline') then
    return jsonb_build_object('state','invalid');
  end if;
  select * into r from public.unibix_owned_booking_requests where id=p_request for update;
  if not found then return jsonb_build_object('state','not-found'); end if;
  if r.state<>'pending' then
    return jsonb_build_object('state',r.state,'bookingId',r.agreement_id);
  end if;
  if p_decision='decline' then
    update public.unibix_owned_booking_requests set state='declined',reviewed_at=now(),reviewed_by=p_admin where id=r.id;
    return jsonb_build_object('state','declined');
  end if;
  if p_staff_verified is distinct from true or p_verification_case is null
    or p_verification_case !~ '^TBX-VERIFY-[A-Z0-9]{8,40}$' or p_booking_code is null
    or p_booking_code !~ '^TBX-[A-Z0-9]{4,6}$' then return jsonb_build_object('state','verification-required'); end if;
  if p_accept_rent is distinct from r.accepted_rent or p_accept_name is distinct from r.listing_name then
    return jsonb_build_object('state','repriced');
  end if;

  select * into l from public.accommodations where id=r.listing_id for update;
  if not found or l.is_available is distinct from true or coalesce(l.rooms_available,0)<1
    or coalesce(l.occupancy_mode,'both') not in ('solo','both') then
    return jsonb_build_object('state','unavailable');
  end if;
  if l.max_price is distinct from r.accepted_rent or trim(left(trim(l.name),160)) is distinct from r.listing_name then
    return jsonb_build_object('state','repriced');
  end if;
  select count(*) into active_holds from public.booking_groups where accommodation_id=l.id
    and status in ('forming','complete') and expires_at>now();
  if active_holds>=l.rooms_available then return jsonb_build_object('state','unavailable'); end if;
  if exists(select 1 from public.agreement_codes where accommodation_id=l.id and auth_user_id=r.owner_uid
    and status='active' and payment_status in ('unpaid','paid')) then return jsonb_build_object('state','existing-booking'); end if;

  -- Use the same group, single-slot code, amount, lifetime and payment fields
  -- as website advertised-rent solo booking. Bind owner from verified intake.
  insert into public.booking_groups(group_code,accommodation_id,accommodation_name,total_price,max_occupants,current_occupants,status,merge_locked)
    values(p_booking_code,l.id,r.listing_name,r.accepted_rent,1,1,'complete',true) returning id into new_group;
  insert into public.agreement_codes(code,session_id,accommodation_id,accommodation_name,negotiated_price,
    agreed_price,status,verified_by_name,group_id,slot_number,share_amount,payment_status,occupant_name,is_verified,auth_user_id)
    values(p_booking_code,gen_random_uuid()::text,l.id,r.listing_name,r.accepted_rent,r.accepted_rent,'active',
      r.student_name,new_group,1,r.accepted_rent,'unpaid',r.student_name,true,r.owner_uid) returning id into new_agreement;
  update public.unibix_owned_booking_requests set state='issued',reviewed_at=now(),reviewed_by=p_admin,
    verification_case=p_verification_case,agreement_id=new_agreement where id=r.id;
  return jsonb_build_object('state','issued','bookingId',new_agreement);
end;
$$;
revoke all on function public.unibix_review_owned_booking(uuid,uuid,text,integer,text,text,boolean,text) from public,anon,authenticated;
grant execute on function public.unibix_review_owned_booking(uuid,uuid,text,integer,text,text,boolean,text) to service_role;
commit;
