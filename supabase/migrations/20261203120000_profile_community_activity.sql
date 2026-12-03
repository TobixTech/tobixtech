-- Only verified server-side social actions enter admin activity history.
create table public.profile_community_activity (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid not null references auth.users(id) on delete cascade,
  action text not null check (action in ('post_like', 'post_unlike', 'comment_like', 'comment_unlike', 'comment_posted')),
  created_at timestamptz not null default now()
);
create index profile_community_activity_actor_time_idx
  on public.profile_community_activity (auth_user_id, created_at desc);
alter table public.profile_community_activity enable row level security;
revoke all on table public.profile_community_activity from public, anon, authenticated;
grant select, insert on table public.profile_community_activity to service_role;
