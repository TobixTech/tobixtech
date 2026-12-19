-- A UniBix roommate match is not authorization to share a particular listing.
-- Keep verified listing consent separate from old browser-ID Roommate Finder data.
begin;

create table public.verified_roommate_booking_consents (
  match_id uuid not null references public.unibix_roommate_matches(id) on delete cascade,
  accommodation_id uuid not null references public.accommodations(id) on delete cascade,
  rent_amount integer not null check (rent_amount > 0),
  requester_agreed boolean not null default false,
  recipient_agreed boolean not null default false,
  changed_at timestamptz not null default statement_timestamp(),
  primary key (match_id, accommodation_id)
);

alter table public.verified_roommate_booking_consents enable row level security;
revoke all on public.verified_roommate_booking_consents from public, anon, authenticated;
grant select, insert, update on public.verified_roommate_booking_consents to service_role;

create function public.verified_roommate_listing_consent(
  p_actor uuid, p_match uuid, p_listing uuid, p_op text, p_rent integer default null
)
returns jsonb
language plpgsql security invoker
set search_path = ''
as $consent$
declare
  pair public.unibix_roommate_matches%rowtype;
  listing public.accommodations%rowtype;
  consent public.verified_roommate_booking_consents%rowtype;
  actor_is_requester boolean;
begin
  if p_actor is null or p_match is null or p_listing is null
      or p_op is null or p_op not in ('status','agree','withdraw') then
    return '{"code":"invalid"}'::jsonb;
  end if;

  -- Same lock used by unibix_roommate_op when accepting, pausing, or blocking.
  perform pg_advisory_xact_lock(984711209,312);
  select * into pair from public.unibix_roommate_matches
    where id=p_match and p_actor in (requester,recipient)
    and state='accepted' for share;
  if not found or exists (
    select 1 from public.unibix_roommate_blocks b
    where (b.blocker=pair.requester and b.blocked=pair.recipient)
       or (b.blocker=pair.recipient and b.blocked=pair.requester)
  ) then
    return '{"code":"not_found"}'::jsonb;
  end if;
  actor_is_requester := pair.requester=p_actor;

  if p_op='withdraw' then
    update public.verified_roommate_booking_consents
      set requester_agreed=case when actor_is_requester then false else requester_agreed end,
          recipient_agreed=case when actor_is_requester then recipient_agreed else false end,
          changed_at=statement_timestamp()
      where match_id=p_match and accommodation_id=p_listing;
    return '{"withdrawn":true}'::jsonb;
  end if;

  select * into listing from public.accommodations where id=p_listing for share;
  if not found or listing.is_available is distinct from true or coalesce(listing.rooms_available,0)<1
      or listing.occupancy_mode='solo' or coalesce(listing.max_roommates,1)<2
      or listing.max_price is null or listing.max_price < 1 then
    return '{"code":"unavailable"}'::jsonb;
  end if;

  if p_op='agree' then
    if p_rent is distinct from listing.max_price then
      return '{"code":"price_changed"}'::jsonb;
    end if;
    insert into public.verified_roommate_booking_consents as previous (
      match_id,accommodation_id,rent_amount,requester_agreed,recipient_agreed,changed_at
    ) values (p_match,p_listing,p_rent,actor_is_requester,not actor_is_requester,statement_timestamp())
    on conflict (match_id,accommodation_id) do update set
      rent_amount=excluded.rent_amount,
      requester_agreed=case when actor_is_requester then true
        when previous.rent_amount<>excluded.rent_amount then false else previous.requester_agreed end,
      recipient_agreed=case when not actor_is_requester then true
        when previous.rent_amount<>excluded.rent_amount then false else previous.recipient_agreed end,
      changed_at=statement_timestamp();
  end if;

  select * into consent from public.verified_roommate_booking_consents
    where match_id=p_match and accommodation_id=p_listing and rent_amount=listing.max_price;
  return jsonb_build_object(
    'accommodationId',p_listing,
    'annualRent',listing.max_price,
    'youAgreed',coalesce(case when actor_is_requester then consent.requester_agreed else consent.recipient_agreed end,false),
    'roommateAgreed',coalesce(case when actor_is_requester then consent.recipient_agreed else consent.requester_agreed end,false)
  );
end;
$consent$;

revoke all on function public.verified_roommate_listing_consent(uuid,uuid,uuid,text,integer) from public, anon, authenticated;
grant execute on function public.verified_roommate_listing_consent(uuid,uuid,uuid,text,integer) to service_role;
commit;
