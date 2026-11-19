-- Short links and profile referrals for published practice exams.
-- Deploy THIS migration before enabling routes. No existing exam or profile rows are changed.
create table if not exists public.exam_share_links (
  id uuid primary key default gen_random_uuid(),
  code varchar(8) not null unique check (code ~ '^[A-Za-z0-9_-]{8}$'),
  exam_id uuid not null,
  exam_kind text not null default 'classic' check (exam_kind in ('classic','cbt')),
  owner_profile_id uuid references public.user_profiles(id) on delete set null,
  share_count bigint not null default 0 check (share_count >= 0),
  unique_visits bigint not null default 0 check (unique_visits >= 0),
  new_profiles bigint not null default 0 check (new_profiles >= 0),
  created_at timestamptz not null default now()
);
create unique index if not exists exam_share_owner_unique
  on public.exam_share_links (exam_kind,exam_id,owner_profile_id) where owner_profile_id is not null;
create unique index if not exists exam_share_guest_unique
  on public.exam_share_links (exam_kind,exam_id) where owner_profile_id is null;
create index if not exists exam_share_exam_idx on public.exam_share_links(exam_id,exam_kind);
create index if not exists exam_share_profile_idx on public.exam_share_links(owner_profile_id);

create table if not exists public.exam_share_actions (
  id bigint generated always as identity primary key,
  link_id uuid not null references public.exam_share_links(id) on delete cascade,
  visitor_hash text not null check (length(visitor_hash) = 64),
  channel text not null check (channel in ('whatsapp','snapchat','facebook','telegram','x','native','copy')),
  slot bigint not null,
  created_at timestamptz not null default now(),
  unique (link_id,visitor_hash,channel,slot)
);
create table if not exists public.exam_share_visits (
  id bigint generated always as identity primary key,
  link_id uuid not null references public.exam_share_links(id) on delete cascade,
  visitor_hash text not null check(length(visitor_hash)=64),
  created_at timestamptz not null default now(),
  unique (link_id,visitor_hash)
);
create table if not exists public.exam_share_referrals (
  profile_id uuid primary key references public.user_profiles(id) on delete cascade,
  link_id uuid not null references public.exam_share_links(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists exam_share_referrals_link_idx on public.exam_share_referrals(link_id);

create or replace function public.increment_exam_share_totals()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  if TG_TABLE_NAME = 'exam_share_actions' then
    update public.exam_share_links set share_count=share_count+1 where id=new.link_id;
  elsif TG_TABLE_NAME = 'exam_share_visits' then
    update public.exam_share_links set unique_visits=unique_visits+1 where id=new.link_id;
  elsif TG_TABLE_NAME = 'exam_share_referrals' then
    update public.exam_share_links set new_profiles=new_profiles+1 where id=new.link_id;
  end if;
  return new;
end $$;
drop trigger if exists exam_share_action_increment on public.exam_share_actions;
create trigger exam_share_action_increment after insert on public.exam_share_actions
for each row execute function public.increment_exam_share_totals();
drop trigger if exists exam_share_visit_increment on public.exam_share_visits;
create trigger exam_share_visit_increment after insert on public.exam_share_visits
for each row execute function public.increment_exam_share_totals();
drop trigger if exists exam_share_referral_increment on public.exam_share_referrals;
create trigger exam_share_referral_increment after insert on public.exam_share_referrals
for each row execute function public.increment_exam_share_totals();

alter table public.exam_share_links enable row level security;
alter table public.exam_share_actions enable row level security;
alter table public.exam_share_visits enable row level security;
alter table public.exam_share_referrals enable row level security;
revoke all on public.exam_share_links,public.exam_share_actions,public.exam_share_visits,public.exam_share_referrals from anon,authenticated;
revoke execute on function public.increment_exam_share_totals() from public,anon,authenticated;
grant select,insert,update,delete on public.exam_share_links to service_role;
grant select,insert on public.exam_share_actions,public.exam_share_visits,public.exam_share_referrals to service_role;
grant usage,select on all sequences in schema public to service_role;
