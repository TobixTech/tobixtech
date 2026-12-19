-- Intake only: no inventory reservation, agreement, payment, or verification grant.
begin;

create table public.verified_shared_booking_intake (
  match_id uuid not null,
  accommodation_id uuid not null,
  owner_auth_user_id uuid not null references auth.users(id) on delete cascade,
  chat_id uuid not null references public.chat_histories(id) on delete cascade,
  photo_asset_id uuid not null references public.media_assets(id) on delete cascade,
  annual_rent integer not null check (annual_rent>0),
  submitted_at timestamptz not null default statement_timestamp(),
  primary key (match_id,accommodation_id,owner_auth_user_id),
  foreign key (match_id,accommodation_id)
    references public.verified_roommate_booking_consents(match_id,accommodation_id) on delete cascade
);
create index verified_shared_booking_intake_owner_recent on public.verified_shared_booking_intake(owner_auth_user_id,submitted_at);
alter table public.verified_shared_booking_intake enable row level security;
revoke all on public.verified_shared_booking_intake from public,anon,authenticated;
grant select,insert,update on public.verified_shared_booking_intake to service_role;

create function public.submit_verified_shared_booking_intake(
  p_actor uuid,p_match uuid,p_listing uuid,p_session uuid,p_rent integer
) returns jsonb language plpgsql security invoker set search_path='' as $intake$
declare
  pair public.unibix_roommate_matches%rowtype;
  consent public.verified_roommate_booking_consents%rowtype;
  listing public.accommodations%rowtype;
  chat public.chat_histories%rowtype;
  asset uuid;
  asset_text text;
begin
  if p_actor is null or p_match is null or p_listing is null or p_session is null or coalesce(p_rent,0)<1 then
    return '{"state":"invalid"}'::jsonb;
  end if;
  perform pg_advisory_xact_lock(984711209,312);
  select * into pair from public.unibix_roommate_matches
    where id=p_match and state='accepted' and p_actor in (requester,recipient) for share;
  if not found or exists (
    select 1 from public.unibix_roommate_blocks b
    where (b.blocker=pair.requester and b.blocked=pair.recipient)
       or (b.blocker=pair.recipient and b.blocked=pair.requester)
  ) then return '{"state":"not-found"}'::jsonb; end if;
  select * into listing from public.accommodations where id=p_listing for share;
  if not found or listing.is_available is distinct from true or coalesce(listing.rooms_available,0)<1
     or coalesce(listing.occupancy_mode,'both') not in ('both','shared')
     or coalesce(listing.max_roommates,1)<2 then
    return '{"state":"unavailable"}'::jsonb;
  end if;
  if listing.max_price is distinct from p_rent then return '{"state":"price-changed"}'::jsonb; end if;
  select * into consent from public.verified_roommate_booking_consents
    where match_id=p_match and accommodation_id=p_listing and rent_amount=p_rent
    and requester_agreed and recipient_agreed for share;
  if not found then return '{"state":"consent-required"}'::jsonb; end if;
  if exists(
    select 1 from public.agreement_codes a where a.accommodation_id=p_listing and a.auth_user_id=p_actor
    and a.status='active' and a.payment_status in ('unpaid','paid')
  ) then return '{"state":"existing-booking"}'::jsonb; end if;

  select * into chat from public.chat_histories where session_id=p_session::text
    and accommodation_id=p_listing and auth_user_id=p_actor and booking_flow='manual'
    and agreement_code is null for share;
  if not found then return '{"state":"not-found"}'::jsonb; end if;
  asset_text := substring(chat.pending_verification_image_url from '/api/media/([a-f0-9-]{36})$');
  if asset_text is null or asset_text !~ '^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$' then
    return '{"state":"photo-required"}'::jsonb;
  end if;
  select a.id into asset from public.media_assets a where a.id=asset_text::uuid
    and a.uploader_id=p_actor and a.purpose='verification' and a.visibility='private'
    and a.status='ready' and a.r2_ready and a.object_key ~ ('^private-booking-photos/'||a.id::text||'[.](jpg|png|webp)$');
  if not found then return '{"state":"photo-required"}'::jsonb; end if;

  if not exists (select 1 from public.verified_shared_booking_intake
      where match_id=p_match and accommodation_id=p_listing and owner_auth_user_id=p_actor)
    and (select count(*) from public.verified_shared_booking_intake
      where owner_auth_user_id=p_actor and submitted_at>statement_timestamp()-interval '24 hours')>=6 then
    return '{"state":"limit"}'::jsonb;
  end if;
  insert into public.verified_shared_booking_intake(
    match_id,accommodation_id,owner_auth_user_id,chat_id,photo_asset_id,annual_rent
  ) values(p_match,p_listing,p_actor,chat.id,asset,p_rent)
  on conflict (match_id,accommodation_id,owner_auth_user_id) do update set
    chat_id=excluded.chat_id,photo_asset_id=excluded.photo_asset_id,annual_rent=excluded.annual_rent,
    submitted_at=excluded.submitted_at;
  return '{"state":"submitted"}'::jsonb;
end;
$intake$;

-- Minimal staff queue; no photos, private contact fields, or shareable links leave this function.
create function public.list_verified_shared_booking_intake() returns jsonb
language sql stable security invoker set search_path='' as $queue$
  select coalesce(jsonb_agg(to_jsonb(ready)),'[]'::jsonb)
  from (
    select c.match_id, c.accommodation_id, left(l.name,160) as listing_name, c.rent_amount,
      greatest(s1.submitted_at,s2.submitted_at) as submitted_at
    from public.verified_roommate_booking_consents c
    join public.unibix_roommate_matches m on m.id=c.match_id and m.state='accepted'
    join public.accommodations l on l.id=c.accommodation_id and l.max_price=c.rent_amount
    join public.verified_shared_booking_intake s1 on s1.match_id=c.match_id
      and s1.accommodation_id=c.accommodation_id and s1.owner_auth_user_id=m.requester and s1.annual_rent=c.rent_amount
    join public.verified_shared_booking_intake s2 on s2.match_id=c.match_id
      and s2.accommodation_id=c.accommodation_id and s2.owner_auth_user_id=m.recipient and s2.annual_rent=c.rent_amount
    join public.chat_histories a on a.id=s1.chat_id and a.auth_user_id=m.requester
      and a.agreement_code is null and a.pending_verification_image_url like ('%/api/media/'||s1.photo_asset_id::text)
    join public.chat_histories b on b.id=s2.chat_id and b.auth_user_id=m.recipient
      and b.agreement_code is null and b.pending_verification_image_url like ('%/api/media/'||s2.photo_asset_id::text)
    join public.media_assets pa on pa.id=s1.photo_asset_id and pa.uploader_id=m.requester
      and pa.status='ready' and pa.visibility='private' and pa.purpose='verification' and pa.r2_ready
    join public.media_assets pb on pb.id=s2.photo_asset_id and pb.uploader_id=m.recipient
      and pb.status='ready' and pb.visibility='private' and pb.purpose='verification' and pb.r2_ready
    where c.requester_agreed and c.recipient_agreed and l.is_available and l.rooms_available>0
      and coalesce(l.occupancy_mode,'both') in ('both','shared') and coalesce(l.max_roommates,1)>=2
      and not exists (select 1 from public.unibix_roommate_blocks x
        where (x.blocker=m.requester and x.blocked=m.recipient) or (x.blocker=m.recipient and x.blocked=m.requester))
    order by greatest(s1.submitted_at,s2.submitted_at) asc
    limit 50
  ) ready;
$queue$;

revoke all on function public.submit_verified_shared_booking_intake(uuid,uuid,uuid,uuid,integer) from public,anon,authenticated;
revoke all on function public.list_verified_shared_booking_intake() from public,anon,authenticated;
grant execute on function public.submit_verified_shared_booking_intake(uuid,uuid,uuid,uuid,integer) to service_role;
grant execute on function public.list_verified_shared_booking_intake() to service_role;

commit;
