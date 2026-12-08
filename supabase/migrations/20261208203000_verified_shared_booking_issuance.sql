-- Service-only issuance after staff independently verify both captured identities.
begin;

create table public.verified_shared_booking_issuances (
  match_id uuid not null,
  accommodation_id uuid not null,
  group_id uuid not null unique references public.booking_groups(id) on delete restrict,
  requester_agreement uuid not null unique references public.agreement_codes(id) on delete restrict,
  recipient_agreement uuid not null unique references public.agreement_codes(id) on delete restrict,
  requester_case text not null unique,
  recipient_case text not null unique,
  reviewed_by uuid not null references auth.users(id) on delete restrict,
  issued_at timestamptz not null default statement_timestamp(),
  primary key (match_id,accommodation_id),
  foreign key (match_id,accommodation_id)
    references public.verified_roommate_booking_consents(match_id,accommodation_id) on delete restrict,
  check (requester_case<>recipient_case),
  check (requester_agreement<>recipient_agreement)
);
alter table public.verified_shared_booking_issuances enable row level security;
revoke all on public.verified_shared_booking_issuances from public,anon,authenticated;
grant select,insert on public.verified_shared_booking_issuances to service_role;

create function public.issue_verified_shared_booking(
  p_staff uuid,p_match uuid,p_listing uuid,p_rent integer,p_code text,
  p_requester_photo uuid,p_recipient_photo uuid,p_requester_case text,p_recipient_case text
) returns jsonb
language plpgsql security invoker set search_path='' as $issue$
declare
  pair public.unibix_roommate_matches%rowtype;
  listing public.accommodations%rowtype;
  digest public.verified_shared_booking_issuances%rowtype;
  v_group uuid;
  v_active integer;
  student record;
  v_slot integer;
  v_agreement uuid;
  requester_agreement_id uuid;
  recipient_agreement_id uuid;
begin
  if p_staff is null or p_match is null or p_listing is null or coalesce(p_rent,0)<2
     or p_code is null or p_code !~ '^TBX-[A-Z0-9]{4,6}$'
     or p_requester_photo is null or p_recipient_photo is null or p_requester_photo=p_recipient_photo
     or p_requester_case is null or p_recipient_case is null or p_requester_case=p_recipient_case
     or p_requester_case !~ '^TBX-VERIFY-[A-Z0-9]{8,40}$' or p_recipient_case !~ '^TBX-VERIFY-[A-Z0-9]{8,40}$' then
    return '{"state":"invalid"}'::jsonb;
  end if;
  -- Serializes with UniBix match changes and listing-consent review.
  perform pg_advisory_xact_lock(984711209,312);
  select * into digest from public.verified_shared_booking_issuances where match_id=p_match and accommodation_id=p_listing;
  if found then return '{"state":"already-issued"}'::jsonb; end if;
  if exists(select 1 from public.verified_shared_booking_issuances
    where requester_case in (p_requester_case,p_recipient_case) or recipient_case in (p_requester_case,p_recipient_case)) then
    return '{"state":"verification-case-already-used"}'::jsonb;
  end if;
  select * into pair from public.unibix_roommate_matches where id=p_match and state='accepted' for share;
  if not found or exists(select 1 from public.unibix_roommate_blocks b
    where (b.blocker=pair.requester and b.blocked=pair.recipient)
       or (b.blocker=pair.recipient and b.blocked=pair.requester)) then
    return '{"state":"match-unavailable"}'::jsonb;
  end if;
  select * into listing from public.accommodations where id=p_listing for update;
  if not found or listing.is_available is distinct from true or coalesce(listing.rooms_available,0)<1
     or coalesce(listing.occupancy_mode,'both') not in ('shared','both') or coalesce(listing.max_roommates,1)<2 then
    return '{"state":"unavailable"}'::jsonb;
  end if;
  if listing.max_price is distinct from p_rent then return '{"state":"repriced"}'::jsonb; end if;
  -- Grants no remote access to the private photo; this only checks it has not changed since review.
  if not exists (
    select 1 from public.verified_roommate_booking_consents c
    where c.match_id=p_match and c.accommodation_id=p_listing and c.rent_amount=p_rent
      and c.requester_agreed and c.recipient_agreed
  ) then return '{"state":"consent-required"}'::jsonb; end if;
  select count(*) into v_active from public.booking_groups
    where accommodation_id=p_listing and status in ('forming','complete')
      and (expires_at is null or expires_at>statement_timestamp());
  if v_active>=listing.rooms_available then return '{"state":"unavailable"}'::jsonb; end if;
  if exists (select 1 from public.agreement_codes
    where accommodation_id=p_listing and auth_user_id in (pair.requester,pair.recipient)
      and status='active' and payment_status in ('unpaid','paid')) then
    return '{"state":"existing-booking"}'::jsonb;
  end if;

  -- Lock both intake sessions plus media metadata for this all-or-nothing issuance.
  -- Any stale photo or missing verified name invalidates both slots.
  for v_slot in 1..2 loop
    select i.owner_auth_user_id as owner_id,h.id as chat_id,h.session_id,
      left(trim(profile.name),120) as name,h.pending_verification_image_url as photo
      into student
    from public.verified_shared_booking_intake i
    join public.chat_histories h on h.id=i.chat_id and h.auth_user_id=i.owner_auth_user_id
      and h.accommodation_id=p_listing and h.booking_flow='manual' and h.agreement_code is null
    join public.media_assets m on m.id=i.photo_asset_id and m.uploader_id=i.owner_auth_user_id
      and m.status='ready' and m.visibility='private' and m.purpose='verification' and m.r2_ready
      and m.object_key ~ ('^private-booking-photos/'||m.id::text||'[.](jpg|png|webp)$')
    join lateral (
      select u.name from public.user_profiles u where u.auth_user_id=i.owner_auth_user_id
        and length(trim(u.name))>0 order by u.last_seen_at desc nulls last,u.id limit 1
    ) profile on true
    where i.match_id=p_match and i.accommodation_id=p_listing and i.annual_rent=p_rent
      and i.owner_auth_user_id=case when v_slot=1 then pair.requester else pair.recipient end
      and i.photo_asset_id=case when v_slot=1 then p_requester_photo else p_recipient_photo end
      and h.pending_verification_image_url like ('%/api/media/'||m.id::text)
    for update of h for share of i,m;
    -- Raising rolls back the group and slot 1 if the second identity fails.
    if not found then raise exception 'shared-intake-changed' using errcode='P0001'; end if;
    if v_slot=1 then
      insert into public.booking_groups(group_code,accommodation_id,accommodation_name,total_price,max_occupants,current_occupants,status,merge_locked)
        values(p_code,p_listing,listing.name,p_rent,2,2,'complete',true) returning id into v_group;
    end if;
    insert into public.agreement_codes(
      code,session_id,accommodation_id,accommodation_name,negotiated_price,agreed_price,status,verified_by_name,
      group_id,slot_number,share_amount,payment_status,occupant_name,is_verified,auth_user_id,verification_image_url
    ) values (
      p_code||'-'||v_slot::text,student.session_id,p_listing,listing.name,p_rent,p_rent,'active',student.name,
      v_group,v_slot,p_rent/2+case when v_slot=1 then p_rent%2 else 0 end,'unpaid',
      student.name,true,student.owner_id,student.photo
    ) returning id into v_agreement;
    update public.chat_histories set agreement_code=p_code||'-'||v_slot::text,agreed_price=p_rent,
      pending_verification_image_url=null,updated_at=statement_timestamp()
      where id=student.chat_id and auth_user_id=student.owner_id;
    if v_slot=1 then requester_agreement_id:=v_agreement; else recipient_agreement_id:=v_agreement; end if;
  end loop;
  insert into public.verified_shared_booking_issuances(
    match_id,accommodation_id,group_id,requester_agreement,recipient_agreement,requester_case,recipient_case,reviewed_by
  ) values(p_match,p_listing,v_group,requester_agreement_id,recipient_agreement_id,p_requester_case,p_recipient_case,p_staff);
  return '{"state":"issued"}'::jsonb;
end;
$issue$;

revoke all on function public.issue_verified_shared_booking(uuid,uuid,uuid,integer,text,uuid,uuid,text,text)
  from public,anon,authenticated;
grant execute on function public.issue_verified_shared_booking(uuid,uuid,uuid,integer,text,uuid,uuid,text,text) to service_role;
commit;
