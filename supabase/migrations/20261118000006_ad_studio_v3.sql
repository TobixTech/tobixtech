-- TobixFuoye advertising studio v3. Additive and reversible.
-- Run on staging first. Existing ads and their active state remain unchanged.
alter table public.ads
  add column if not exists advertiser_kind text not null default 'house'
    check (advertiser_kind in ('house','direct')),
  add column if not exists advertiser_name text,
  add column if not exists slot_key text
    check(slot_key is null or slot_key ~ '^[a-z][a-z0-9_]{2,63}
    check(booked_amount_ngn is null or booked_amount_ngn >= 0);

create table if not exists public.ad_placements (
  slot_key text primary key check (slot_key ~ '^[a-z][a-z0-9_]{2,63}$'),
  label text not null,
  page_target text not null,
  variant text not null,
  active boolean not null default true,
  delivery_mode text not null default 'internal_first'
    check(delivery_mode in ('internal_first','network_first','alternate')),
  network_enabled boolean not null default false,
  network_slot_id text,
  sort_order int not null default 100,
  updated_at timestamptz not null default now(),
  check(network_slot_id is null or network_slot_id ~ '^[0-9]{5,30}$')
);
insert into public.ad_placements
 (slot_key,label,page_target,variant,active,sort_order)
values
 ('interstitial_global','Welcome promotion','all','interstitial',true,1),
 ('home_floating','Home corner promo','home','floating',true,10),
 ('home_inline','Home content placement','home','banner',true,15),
 ('home_feature_large','Home featured promotion','home','large',false,17),
 ('accommodation_results','Accommodation results','accommodation','card',true,20),
 ('exam_catalog','Practice exam catalog','study','card',true,25),
 ('study_resources_inline','Study resources','study','banner',true,30),
 ('talk_feed','Student community feed','talk','short',true,40),
 ('talk_post','Community article','talk_post','card',true,45),
 ('courses_header','Course overview','courses','banner',true,50),
 ('admission_guide','Admission guide','admission','card',true,60),
 ('jamb_corner','JAMB guide corner','jamb','floating',true,70)
on conflict (slot_key) do nothing;

create table if not exists public.ad_network_settings (
  provider text primary key check(provider in ('adsense')),
  publisher_id text,
  enabled boolean not null default false,
  updated_at timestamptz not null default now(),
  check(publisher_id is null or publisher_id ~ '^ca-pub-[0-9]{16}$')
);
insert into public.ad_network_settings(provider,enabled) values ('adsense',false)
on conflict (provider) do nothing;

create table if not exists public.ad_events (
  id bigint generated always as identity primary key,
  ad_id uuid not null references public.ads(id) on delete cascade,
  slot_key text not null,
  event_type text not null check(event_type in ('impression','click','dismiss')),
  visitor_hash text not null check(length(visitor_hash)=64),
  time_bucket bigint not null,
  created_at timestamptz not null default now(),
  unique(ad_id,slot_key,event_type,visitor_hash,time_bucket)
);
create index if not exists ad_events_created_idx on public.ad_events(created_at desc);

create table if not exists public.ad_analytics_daily (
  day date not null,
  ad_id uuid not null references public.ads(id) on delete cascade,
  slot_key text not null,
  event_type text not null check(event_type in ('impression','click','dismiss')),
  total bigint not null default 0,
  primary key(day,ad_id,slot_key,event_type)
);
create or replace function public.ad_event_rollup_increment()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
 insert into public.ad_analytics_daily(day,ad_id,slot_key,event_type,total)
 values((new.created_at at time zone 'UTC')::date,new.ad_id,new.slot_key,new.event_type,1)
 on conflict(day,ad_id,slot_key,event_type)
 do update set total=public.ad_analytics_daily.total+1;
 return new;
end $$;
drop trigger if exists ad_events_rollup on public.ad_events;
create trigger ad_events_rollup after insert on public.ad_events
for each row execute function public.ad_event_rollup_increment();

alter table public.ad_placements enable row level security;
alter table public.ad_network_settings enable row level security;
alter table public.ad_events enable row level security;
alter table public.ad_analytics_daily enable row level security;
revoke all on public.ad_placements, public.ad_network_settings,
 public.ad_events, public.ad_analytics_daily from anon,authenticated;
revoke execute on function public.ad_event_rollup_increment() from public,anon,authenticated;
grant select,insert,update,delete on public.ad_placements to service_role;
grant select,insert,update,delete on public.ad_network_settings to service_role;
grant select,insert on public.ad_events to service_role;
grant select,insert,update on public.ad_analytics_daily to service_role;
grant usage,select on sequence public.ad_events_id_seq to service_role;
),
  add column if not exists booked_amount_ngn numeric(12,2)
    check(booked_amount_ngn is null or booked_amount_ngn >= 0);

create table if not exists public.ad_placements (
  slot_key text primary key check (slot_key ~ '^[a-z][a-z0-9_]{2,63}$'),
  label text not null,
  page_target text not null,
  variant text not null,
  active boolean not null default true,
  delivery_mode text not null default 'internal_first'
    check(delivery_mode in ('internal_first','network_first','alternate')),
  network_enabled boolean not null default false,
  network_slot_id text,
  sort_order int not null default 100,
  updated_at timestamptz not null default now(),
  check(network_slot_id is null or network_slot_id ~ '^[0-9]{5,30}$')
);
insert into public.ad_placements
 (slot_key,label,page_target,variant,active,sort_order)
values
 ('interstitial_global','Welcome promotion','all','interstitial',true,1),
 ('home_floating','Home corner promo','home','floating',true,10),
 ('home_inline','Home content placement','home','banner',true,15),
 ('accommodation_results','Accommodation results','accommodation','card',true,20),
 ('exam_catalog','Practice exam catalog','study','card',true,25),
 ('study_resources_inline','Study resources','study','banner',true,30),
 ('talk_feed','Student community feed','talk','short',true,40),
 ('talk_post','Community article','talk_post','card',true,45),
 ('courses_header','Course overview','courses','banner',true,50),
 ('admission_guide','Admission guide','admission','card',true,60),
 ('jamb_corner','JAMB guide corner','jamb','floating',true,70)
on conflict (slot_key) do nothing;

create table if not exists public.ad_network_settings (
  provider text primary key check(provider in ('adsense')),
  publisher_id text,
  enabled boolean not null default false,
  updated_at timestamptz not null default now(),
  check(publisher_id is null or publisher_id ~ '^ca-pub-[0-9]{16}$')
);
insert into public.ad_network_settings(provider,enabled) values ('adsense',false)
on conflict (provider) do nothing;

create table if not exists public.ad_events (
  id bigint generated always as identity primary key,
  ad_id uuid not null references public.ads(id) on delete cascade,
  slot_key text not null,
  event_type text not null check(event_type in ('impression','click','dismiss')),
  visitor_hash text not null check(length(visitor_hash)=64),
  time_bucket bigint not null,
  created_at timestamptz not null default now(),
  unique(ad_id,slot_key,event_type,visitor_hash,time_bucket)
);
create index if not exists ad_events_created_idx on public.ad_events(created_at desc);

create table if not exists public.ad_analytics_daily (
  day date not null,
  ad_id uuid not null references public.ads(id) on delete cascade,
  slot_key text not null,
  event_type text not null check(event_type in ('impression','click','dismiss')),
  total bigint not null default 0,
  primary key(day,ad_id,slot_key,event_type)
);
create or replace function public.ad_event_rollup_increment()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
 insert into public.ad_analytics_daily(day,ad_id,slot_key,event_type,total)
 values((new.created_at at time zone 'UTC')::date,new.ad_id,new.slot_key,new.event_type,1)
 on conflict(day,ad_id,slot_key,event_type)
 do update set total=public.ad_analytics_daily.total+1;
 return new;
end $$;
drop trigger if exists ad_events_rollup on public.ad_events;
create trigger ad_events_rollup after insert on public.ad_events
for each row execute function public.ad_event_rollup_increment();

alter table public.ad_placements enable row level security;
alter table public.ad_network_settings enable row level security;
alter table public.ad_events enable row level security;
alter table public.ad_analytics_daily enable row level security;
revoke all on public.ad_placements, public.ad_network_settings,
 public.ad_events, public.ad_analytics_daily from anon,authenticated;
revoke execute on function public.ad_event_rollup_increment() from public,anon,authenticated;
grant select,insert,update,delete on public.ad_placements to service_role;
grant select,insert,update,delete on public.ad_network_settings to service_role;
grant select,insert on public.ad_events to service_role;
grant select on public.ad_analytics_daily to service_role;
grant usage,select on sequence public.ad_events_id_seq to service_role;

-- Public form submissions are accepted only through a validated server endpoint.
create table if not exists public.ad_inquiries (
 id uuid primary key default gen_random_uuid(),
 business_name text not null,
 contact_name text not null,
 email text not null,
 whatsapp text,
 interested_placement text not null,
 budget_band text not null,
 message text not null,
 status text not null default 'new' check(status in ('new','contacted','approved','closed')),
 ip_hash text not null,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists ad_inquiries_created_idx on public.ad_inquiries(created_at desc);
create index if not exists ad_inquiries_ip_idx on public.ad_inquiries(ip_hash,created_at desc);
alter table public.ad_inquiries enable row level security;
revoke all on public.ad_inquiries from anon,authenticated;
grant select,insert,update on public.ad_inquiries to service_role;
