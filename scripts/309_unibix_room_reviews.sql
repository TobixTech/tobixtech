-- Draft deployment: reports are separate. No host identities or booking data are public.
begin;

create table if not exists public.unibix_room_reviews (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.accommodations(id) on delete cascade,
  owner_uid uuid not null references auth.users(id) on delete cascade,
  agreement_id uuid not null references public.agreement_codes(id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  body text not null check (body = btrim(body) and char_length(body) between 10 and 500),
  state text not null default 'pending' check (state in ('pending','approved','rejected','hidden')),
  created_at timestamptz not null default now(),
  moderated_at timestamptz,
  moderated_by uuid references auth.users(id) on delete set null,
  approved_at timestamptz,
  unique(owner_uid, listing_id),
  check ((state = 'pending' and moderated_at is null and approved_at is null)
      or (state = 'rejected' and moderated_at is not null and approved_at is null)
      or (state in ('approved','hidden') and moderated_at is not null and approved_at is not null))
);

alter table public.unibix_room_reviews enable row level security;
revoke all on public.unibix_room_reviews from public, anon, authenticated;
grant select, insert, update on public.unibix_room_reviews to service_role;
create index if not exists unibix_room_reviews_published
  on public.unibix_room_reviews(listing_id, approved_at desc, id desc) where state = 'approved';
create index if not exists unibix_room_reviews_queue
  on public.unibix_room_reviews(state, created_at desc, id desc);

-- Use the same reconciliation fields as accommodation checkout. A paid-looking
-- code alone, an unverified agreement or a refunded booking never qualifies.
create or replace function public.unibix_verified_review_booking(p_owner uuid, p_listing uuid, p_agreement uuid)
returns uuid language sql stable security invoker set search_path = ''
as $$
  select a.id
    from public.agreement_codes a
   where a.auth_user_id = p_owner and a.accommodation_id = p_listing
     and (p_agreement is null or a.id = p_agreement)
     and a.is_verified is true and a.payment_status = 'paid'
     and exists (
       select from public.booking_payments b
        where b.agreement_code_id = a.id and b.currency = 'NGN' and b.amount > 0
          and b.status in ('paid','success','successful','completed','released')
          and (b.verified_at is not null or b.paid_at is not null)
     )
   order by a.id
   limit 1;
$$;
revoke all on function public.unibix_verified_review_booking(uuid, uuid, uuid) from public, anon, authenticated;
grant execute on function public.unibix_verified_review_booking(uuid, uuid, uuid) to service_role;

create or replace function public.unibix_room_reviews_list(p_owner uuid, p_listing uuid, p_offset integer)
returns jsonb language sql stable security invoker set search_path = ''
as $$
  with listing as (
    select id from public.accommodations where id = p_listing and is_available is true
  ), eligible as (
    select public.unibix_verified_review_booking(p_owner, p_listing, null) as booking
  ), public_reviews as (
    select r.id, r.rating, r.body, r.approved_at
      from public.unibix_room_reviews r join listing l on l.id = r.listing_id
     where r.state = 'approved'
       and public.unibix_verified_review_booking(r.owner_uid, r.listing_id, r.agreement_id) = r.agreement_id
  ), summary as (
    select count(*)::integer as count, coalesce(round(avg(rating), 1), 0) as average from public_reviews
  ), page as (
    select * from public_reviews order by approved_at desc, id desc offset greatest(0, least(p_offset, 500)) limit 10
  ), mine as (
    select jsonb_build_object('state', r.state, 'rating', r.rating, 'body', r.body) as data
      from public.unibix_room_reviews r where r.owner_uid = p_owner and r.listing_id = p_listing
  )
  select case when p_owner is null or not exists(select from listing) then null else jsonb_build_object(
    'items', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'rating', rating, 'body', body, 'publishedAt', approved_at)
               order by approved_at desc, id desc) from page), '[]'::jsonb),
    'summary', (select jsonb_build_object('count', count, 'average', average) from summary),
    'mine', (select data from mine),
    'eligible', (select booking is not null from eligible) and not exists(select from mine),
    'nextOffset', (select case when p_offset + 10 < count and p_offset < 500 then p_offset + 10 else null end from summary)
  ) end;
$$;
revoke all on function public.unibix_room_reviews_list(uuid, uuid, integer) from public, anon, authenticated;
grant execute on function public.unibix_room_reviews_list(uuid, uuid, integer) to service_role;

create or replace function public.unibix_submit_room_review(p_owner uuid, p_listing uuid, p_rating smallint, p_body text)
returns text language plpgsql security invoker set search_path = ''
as $$
declare booking uuid;
begin
  if p_owner is null or p_listing is null or p_rating is null or p_rating not between 1 and 5
     or p_body is null or char_length(btrim(p_body)) not between 10 and 500 then return 'invalid'; end if;
  if not exists(select from public.accommodations where id=p_listing and is_available is true) then return 'missing'; end if;
  booking := public.unibix_verified_review_booking(p_owner, p_listing, null);
  if booking is null then return 'ineligible'; end if;
  insert into public.unibix_room_reviews(owner_uid, listing_id, agreement_id, rating, body)
    values (p_owner, p_listing, booking, p_rating, btrim(p_body))
    on conflict(owner_uid, listing_id) do nothing;
  if not found then return 'already-submitted'; end if;
  return 'pending';
end;
$$;
revoke all on function public.unibix_submit_room_review(uuid, uuid, smallint, text) from public, anon, authenticated;
grant execute on function public.unibix_submit_room_review(uuid, uuid, smallint, text) to service_role;

create or replace function public.unibix_moderate_room_review(p_review uuid, p_admin uuid, p_decision text)
returns text language plpgsql security invoker set search_path = ''
as $$
declare r public.unibix_room_reviews%rowtype;
begin
  if p_review is null or p_admin is null or p_decision is null
     or p_decision not in ('approve','reject','hide') then return 'invalid'; end if;
  select * into r from public.unibix_room_reviews where id = p_review for update;
  if not found then return 'missing'; end if;
  if p_decision = 'hide' then
    if r.state <> 'approved' then return 'stale'; end if;
    update public.unibix_room_reviews set state='hidden', moderated_at=now(), moderated_by=p_admin where id=p_review;
    return 'hidden';
  end if;
  if r.state <> 'pending' then return 'stale'; end if;
  if p_decision = 'approve' then
    if not exists(select from public.accommodations where id=r.listing_id and is_available is true)
       or public.unibix_verified_review_booking(r.owner_uid, r.listing_id, r.agreement_id) is distinct from r.agreement_id
      then return 'ineligible'; end if;
    update public.unibix_room_reviews set state='approved', moderated_at=now(), moderated_by=p_admin, approved_at=now()
      where id=p_review;
    return 'approved';
  end if;
  update public.unibix_room_reviews set state='rejected', moderated_at=now(), moderated_by=p_admin where id=p_review;
  return 'rejected';
end;
$$;
revoke all on function public.unibix_moderate_room_review(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.unibix_moderate_room_review(uuid, uuid, text) to service_role;
commit;
