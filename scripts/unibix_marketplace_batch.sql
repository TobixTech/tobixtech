-- Additive, launch-gated FUOYE campus marketplace. Apply only after the batch QA decision.
begin;
create table public.unibix_marketplace_listings (
  id uuid primary key,
  seller_id uuid not null references auth.users(id) on delete cascade,
  category text not null check (category in ('textbooks','room-essentials','electronics','other')),
  campus text not null check (campus in ('oye','ikole')),
  title text not null check (char_length(title) between 5 and 80),
  description text not null check (char_length(description) between 10 and 600),
  condition text not null check (condition in ('like-new','good','fair')),
  price_naira integer not null check (price_naira between 1 and 1000000),
  state text not null default 'draft' check (state in ('draft','pending','published','rejected','sold','withdrawn','hidden')),
  revision integer not null default 1 check (revision >= 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz,
  moderated_by uuid references auth.users(id) on delete set null,
  moderation_note text check (char_length(moderation_note) <= 300)
);
create index unibix_marketplace_listings_seller on public.unibix_marketplace_listings (seller_id, updated_at desc, id desc);
create index unibix_marketplace_listings_browse on public.unibix_marketplace_listings (published_at desc,id desc) where state='published';
create index unibix_marketplace_listings_review on public.unibix_marketplace_listings (updated_at asc,id asc) where state='pending';

create table public.unibix_marketplace_reports (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.unibix_marketplace_listings(id) on delete cascade,
  reporter_id uuid not null references auth.users(id) on delete cascade,
  reason text not null check (reason in ('scam','prohibited','contact-info','misleading','other')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid references auth.users(id) on delete set null,
  unique (listing_id,reporter_id)
);
create index unibix_marketplace_open_reports on public.unibix_marketplace_reports (created_at,id) where resolved_at is null;

create table public.unibix_marketplace_inquiries (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.unibix_marketplace_listings(id) on delete cascade,
  buyer_id uuid not null references auth.users(id) on delete cascade,
  initial_message text not null check (char_length(initial_message) between 5 and 240),
  seller_reply text check (char_length(seller_reply) between 5 and 240),
  created_at timestamptz not null default now(),
  replied_at timestamptz,
  unique (listing_id,buyer_id)
);
create index unibix_marketplace_inquiries_buyer on public.unibix_marketplace_inquiries (buyer_id,created_at desc,id desc);

alter table public.unibix_marketplace_listings enable row level security;
alter table public.unibix_marketplace_reports enable row level security;
alter table public.unibix_marketplace_inquiries enable row level security;
revoke all on public.unibix_marketplace_listings,public.unibix_marketplace_reports,public.unibix_marketplace_inquiries from public,anon,authenticated;
grant select,insert,update on public.unibix_marketplace_listings,public.unibix_marketplace_reports,public.unibix_marketplace_inquiries to service_role;

create function public.unibix_marketplace_file_report(p_listing uuid,p_reporter uuid,p_reason text)
returns boolean language plpgsql security invoker set search_path = '' as $$
begin
  perform 1 from public.unibix_marketplace_listings where id=p_listing and state in ('published','sold') and seller_id<>p_reporter for share;
  if not found then return false; end if;
  insert into public.unibix_marketplace_reports(listing_id,reporter_id,reason) values(p_listing,p_reporter,p_reason)
  on conflict(listing_id,reporter_id) do nothing;
  return true;
end $$;
create function public.unibix_marketplace_inquire(p_listing uuid,p_buyer uuid,p_message text)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare out_id uuid;
begin
  perform 1 from public.unibix_marketplace_listings where id=p_listing and state='published' and seller_id<>p_buyer for share;
  if not found then return null; end if;
  insert into public.unibix_marketplace_inquiries(listing_id,buyer_id,initial_message) values(p_listing,p_buyer,p_message)
  on conflict(listing_id,buyer_id) do nothing returning id into out_id;
  if out_id is null then
    select id into out_id from public.unibix_marketplace_inquiries where listing_id=p_listing and buyer_id=p_buyer;
  end if;
  return out_id;
end $$;
create function public.unibix_marketplace_reply(p_inquiry uuid,p_seller uuid,p_message text)
returns boolean language plpgsql security invoker set search_path = '' as $$
begin
  perform 1 from public.unibix_marketplace_listings l
  join public.unibix_marketplace_inquiries i on i.listing_id=l.id
  where i.id=p_inquiry and l.seller_id=p_seller and l.state in ('published','sold') for share of l;
  if not found then return false; end if;
  update public.unibix_marketplace_inquiries set seller_reply=p_message,replied_at=now()
  where id=p_inquiry and seller_reply is null;
  return found;
end $$;
revoke all on function public.unibix_marketplace_file_report(uuid,uuid,text),
 public.unibix_marketplace_inquire(uuid,uuid,text),public.unibix_marketplace_reply(uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.unibix_marketplace_file_report(uuid,uuid,text),
 public.unibix_marketplace_inquire(uuid,uuid,text),public.unibix_marketplace_reply(uuid,uuid,text) to service_role;
commit;
