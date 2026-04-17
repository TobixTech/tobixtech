-- Adds notice_seen_at so we can show a one-time "you were unmatched" banner.
-- NULL or older-than-unmatched_at means the user has NOT acknowledged the notice yet.
alter table public.roommate_seekers
  add column if not exists notice_seen_at timestamptz;

comment on column public.roommate_seekers.notice_seen_at is
  'Last time the seeker acknowledged an admin-unmatch notice. If NULL or older than unmatched_at, the unmatch banner will be shown on their accommodation page.';
